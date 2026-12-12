// SPDX-License-Identifier: Apache-2.0
import { Ajv2020 } from 'ajv/dist/2020.js';
import type { ErrorObject, ValidateFunction } from 'ajv/dist/2020.js';
import type { Budget, ValidateOptions, Violation } from './api.js';
import { evaluateBudget } from './budget.js';
import budgetData from './data/budget.json' with { type: 'json' };
import resolvedSchema from './data/theme.resolved.schema.json' with { type: 'json' };
import sourceSchema from './data/theme.schema.json' with { type: 'json' };
import { isPlainObject } from './model.js';
import { strictly, toPath, violation } from './violations.js';

/** The bundled budget (data/budget.json). */
export const bundledBudget: Budget = budgetData as unknown as Budget;

const compiled: { source?: ValidateFunction; resolved?: ValidateFunction } = {};
const compile = (form: 'source' | 'resolved'): ValidateFunction => {
  compiled[form] ??= new Ajv2020({ allErrors: true, strict: true }).compile(
    (form === 'source' ? sourceSchema : resolvedSchema) as object,
  );
  return compiled[form];
};

const unescapePointer = (segment: string): string => segment.replaceAll('~1', '/').replaceAll('~0', '~');

/** JSON pointer to path segments; numeric segments are array indices. */
const segmentsOf = (pointer: string): (string | number)[] =>
  pointer === ''
    ? []
    : pointer
        .slice(1)
        .split('/')
        .map(unescapePointer)
        .map((segment) => (/^\d+$/.test(segment) ? Number(segment) : segment));

/** Schema errors as violations: `schema.<keyword>`, propertyNames collapsed, one per location and keyword. */
function schemaViolations(errors: readonly ErrorObject[]): Violation[] {
  const seen = new Map<string, Violation>();
  for (const error of errors) {
    // An error raised inside a propertyNames subschema carries `propertyName`: only the
    // `propertyNames` error itself is kept, at the offending key.
    if (error.propertyName !== undefined && error.keyword !== 'propertyNames') continue;
    const segments = segmentsOf(error.instancePath);
    if (error.keyword === 'propertyNames') {
      segments.push(String((error.params as { propertyName: string }).propertyName));
    }
    const id = `schema.${error.keyword}`;
    const path = toPath(segments);
    const key = `${id} ${path}`;
    const detail =
      error.keyword === 'required'
        ? `missing "${(error.params as { missingProperty: string }).missingProperty}"`
        : error.keyword === 'additionalProperties'
          ? `unexpected "${(error.params as { additionalProperty: string }).additionalProperty}"`
          : (error.message ?? error.keyword);
    const known = seen.get(key);
    if (!known) seen.set(key, violation(id, path, detail));
    else if (error.keyword === 'required' || error.keyword === 'additionalProperties')
      known.message += `; ${detail}`;
  }
  return [...seen.values()];
}

/** Every file path of a resolved theme, with its violation path. */
function assetPaths(theme: Record<string, unknown>): [string, string][] {
  const found: [string, string][] = [];
  for (const key of ['logo', 'logo_dark', 'favicon']) {
    const value = theme[key];
    if (typeof value === 'string') found.push([key, value]);
  }
  const fonts = theme['fonts'];
  if (isPlainObject(fonts)) {
    for (const [name, font] of Object.entries(fonts)) {
      if (!isPlainObject(font) || !Array.isArray(font['faces'])) continue;
      font['faces'].forEach((face: unknown, index: number) => {
        if (isPlainObject(face) && typeof face['src'] === 'string') {
          found.push([`fonts.${name}.faces[${index}].src`, face['src']]);
        }
      });
    }
  }
  return found;
}

/** See api.ts. */
export function validate(theme: unknown, opts: ValidateOptions = {}): Violation[] {
  const form = opts.form ?? 'resolved';
  const check = compile(form);
  const violations: Violation[] = [];

  const valid = check(theme);
  const schemaErrors = valid ? [] : schemaViolations(check.errors ?? []);
  violations.push(...schemaErrors);

  if (isPlainObject(theme)) {
    if (form === 'source') {
      if (theme['extends'] === null && theme['id'] !== 'graal') {
        violations.push(
          violation('extends.parent-null', 'extends', '"extends: null" is reserved to the graal theme'),
        );
      }
      if (typeof theme['extends'] === 'string' && theme['extends'] === theme['id']) {
        violations.push(violation('extends.cycle', 'extends', 'A theme cannot extend itself'));
      }
    } else if (opts.assetPrefix !== undefined) {
      for (const [path, value] of assetPaths(theme)) {
        if (!value.startsWith(opts.assetPrefix)) {
          violations.push(
            violation('asset.prefix', path, `"${value}" does not start with "${opts.assetPrefix}"`),
          );
        }
      }
    }
  }

  if (form === 'resolved' && opts.skipBudget !== true && schemaErrors.length === 0) {
    violations.push(...evaluateBudget(theme as never, opts.budget ?? bundledBudget));
  }
  return opts.strict ? strictly(violations) : violations;
}

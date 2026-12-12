// SPDX-License-Identifier: Apache-2.0
import type {
  FlattenResult,
  Layer,
  ResolveOptions,
  ResolveResult,
  ResolvedTheme,
  SourceTheme,
  Violation,
} from './api.js';
import { normaliseLegacy } from './legacy.js';
import { isPlainObject, PATTERNS, ROLE_ORDER } from './model.js';
import { shippedThemes } from './shipped.js';
import { validate } from './validate.js';
import { strictly, violation } from './violations.js';

type Bag = Record<string, unknown>;

const DEFAULT_MAX_DEPTH = 4;
/** Fields that never travel through a merge. */
const DROPPED = new Set(['extends', 'schema_version', '$schema']);

/** Not undefined, not null, not `""`, and for objects at least one key. */
const nonEmpty = (value: unknown): boolean => {
  if (value === undefined || value === null || value === '') return false;
  if (Array.isArray(value)) return value.length > 0;
  if (isPlainObject(value)) return Object.keys(value).length > 0;
  return true;
};

/** Merge `higher` over `lower`, field by field (docs/contract.md section 7, step 3). Pure. */
export function mergeThemes(lower: Bag, higher: Bag): Bag {
  const out: Bag = structuredClone(lower);
  for (const [key, value] of Object.entries(higher)) {
    if (DROPPED.has(key) || !nonEmpty(value)) continue;
    const current = out[key];
    if (key === 'radius' && isPlainObject(value) && isPlainObject(current)) {
      for (const [name, size] of Object.entries(value)) if (nonEmpty(size)) current[name] = size;
    } else if (key === 'fonts' && isPlainObject(value) && isPlainObject(current)) {
      for (const [name, font] of Object.entries(value))
        if (nonEmpty(font)) current[name] = structuredClone(font);
    } else if (key === 'tokens' && isPlainObject(value) && isPlainObject(current)) {
      for (const [mode, map] of Object.entries(value)) {
        if (!nonEmpty(map)) continue;
        const base = current[mode];
        if (isPlainObject(map) && isPlainObject(base)) {
          for (const [role, colour] of Object.entries(map)) if (nonEmpty(colour)) base[role] = colour;
        } else {
          current[mode] = structuredClone(map);
        }
      }
    } else {
      out[key] = structuredClone(value);
    }
  }
  return out;
}

const posixJoin = (from: string | undefined, relative: string): string => {
  const parts = [...(from === undefined ? [] : from.split('/').slice(0, -1)), ...relative.split('/')];
  const out: string[] = [];
  for (const part of parts) {
    if (part === '' || part === '.') continue;
    if (part === '..') out.pop();
    else out.push(part);
  }
  return out.join('/');
};

interface Walk {
  keys: string[];
  depth: number;
  /** Path of the file that holds the `extends` (relative to the entry file's directory), when known. */
  fromPath: string | undefined;
}

function flattenNode(
  node: unknown,
  opts: ResolveOptions,
  walk: Walk,
  violations: Violation[],
  shipped: Record<string, SourceTheme>,
): Bag {
  if (!isPlainObject(node)) {
    violations.push(violation('schema.type', 'theme', 'A theme must be a JSON object'));
    return {};
  }
  const normalised = normaliseLegacy(node as unknown as SourceTheme);
  violations.push(...normalised.violations);
  const self = normalised.theme as unknown as Bag;

  const declared = self['extends'];
  const parentSpec: unknown = declared === undefined ? (self['id'] === 'graal' ? null : 'graal') : declared;
  let parent: Bag = {};
  if (parentSpec === null) {
    if (self['id'] !== 'graal') {
      violations.push(
        violation('extends.parent-null', 'extends', '"extends: null" is reserved to the graal theme'),
      );
    }
  } else if (typeof parentSpec !== 'string') {
    violations.push(
      violation('extends.unknown', 'extends', '"extends" must be a theme id or a relative path'),
    );
  } else if (walk.depth + 1 > (opts.maxExtendsDepth ?? DEFAULT_MAX_DEPTH)) {
    violations.push(
      violation(
        'extends.depth',
        'extends',
        `The extends chain is deeper than ${opts.maxExtendsDepth ?? DEFAULT_MAX_DEPTH}`,
      ),
    );
  } else {
    let key: string | undefined;
    let loaded: SourceTheme | undefined;
    let fromPath: string | undefined;
    if (Object.hasOwn(shipped, parentSpec)) {
      key = `shipped:${parentSpec}`;
      loaded = shipped[parentSpec];
    } else if (parentSpec.startsWith('./') && !parentSpec.includes('..') && opts.loadFile) {
      fromPath = posixJoin(walk.fromPath, parentSpec);
      key = `file:${fromPath}`;
      try {
        loaded = opts.loadFile(parentSpec, walk.fromPath);
      } catch (error) {
        violations.push(
          violation(
            'extends.unknown',
            'extends',
            `"${parentSpec}" cannot be read: ${(error as Error).message}`,
          ),
        );
        key = undefined;
      }
    } else {
      violations.push(violation('extends.unknown', 'extends', `"${parentSpec}" is not a shipped theme`));
    }
    if (key !== undefined && (walk.keys.includes(key) || parentSpec === self['id'])) {
      violations.push(
        violation('extends.cycle', 'extends', `"${parentSpec}" extends itself, directly or not`),
      );
    } else if (key !== undefined) {
      parent = flattenNode(
        loaded,
        opts,
        { keys: [...walk.keys, key], depth: walk.depth + 1, fromPath: fromPath ?? walk.fromPath },
        violations,
        shipped,
      );
    }
  }
  return mergeThemes(parent, self);
}

/** See api.ts. */
export function flatten(theme: SourceTheme | ResolvedTheme, opts: ResolveOptions = {}): FlattenResult {
  const violations: Violation[] = [];
  const merged = flattenNode(
    theme,
    opts,
    { keys: [], depth: 0, fromPath: undefined },
    violations,
    opts.shipped ?? shippedThemes,
  );
  return { theme: { ...merged, schema_version: 1 } as unknown as FlattenResult['theme'], violations };
}

/** A bare file name (source form) becomes the same-origin path `/<name>`; anything else is left as is. */
const absolute = (value: unknown): unknown =>
  typeof value === 'string' && PATTERNS.sourceAsset.test(value) ? `/${value}` : value;

function absolutise(theme: Bag): void {
  for (const key of ['logo', 'logo_dark', 'favicon']) if (key in theme) theme[key] = absolute(theme[key]);
  const fonts = theme['fonts'];
  if (!isPlainObject(fonts)) return;
  for (const font of Object.values(fonts)) {
    if (!isPlainObject(font) || !Array.isArray(font['faces'])) continue;
    for (const face of font['faces']) {
      if (isPlainObject(face) && 'src' in face) face['src'] = absolute(face['src']);
    }
  }
}

const FIELD_ORDER = [
  'schema_version',
  'id',
  'product_name',
  'default_mode',
  'tokens',
  'radius',
  'fonts',
  'logo',
  'logo_dark',
  'favicon',
  'footer',
];

/** Fixed key order (roles.json order for tokens): the output is stable and readable. */
function orderTheme(theme: Bag): Bag {
  const out: Bag = {};
  for (const key of FIELD_ORDER) if (key in theme) out[key] = theme[key];
  for (const key of Object.keys(theme).sort()) if (!(key in out)) out[key] = theme[key];
  const tokens = out['tokens'];
  if (isPlainObject(tokens)) {
    for (const [mode, map] of Object.entries(tokens)) {
      if (!isPlainObject(map)) continue;
      const roles = Object.keys(map).sort(
        (a, b) =>
          (ROLE_ORDER.get(a) ?? Number.MAX_SAFE_INTEGER) - (ROLE_ORDER.get(b) ?? Number.MAX_SAFE_INTEGER) ||
          (a < b ? -1 : 1),
      );
      tokens[mode] = Object.fromEntries(roles.map((role) => [role, map[role]]));
    }
  }
  return out;
}

/** See api.ts and docs/contract.md section 7. Bare asset names become `/<name>` (see the CLI for `--asset-base`). */
export function resolve(layers: Layer[], opts: ResolveOptions = {}): ResolveResult {
  const violations: Violation[] = [];
  const shipped = opts.shipped ?? shippedThemes;
  const enabled = layers.filter((layer) => layer.enabled !== false);

  let merged: Bag = {};
  let id: string | undefined;
  let explicitId: string | undefined;
  if (enabled.length === 0) {
    merged = flattenNode(
      shipped['graal'] ?? { schema_version: 1, id: 'graal', extends: null },
      opts,
      { keys: [], depth: 0, fromPath: undefined },
      violations,
      shipped,
    );
  }
  for (const layer of enabled) {
    const flat = flattenNode(
      layer.theme,
      opts,
      { keys: [], depth: 0, fromPath: undefined },
      violations,
      shipped,
    );
    merged = mergeThemes(merged, flat);
    if (typeof flat['id'] === 'string') id = flat['id'];
    if (layer.id !== undefined) explicitId = layer.id;
  }
  const finalId = explicitId ?? id;
  const result: Bag = { ...merged, schema_version: 1 };
  if (finalId !== undefined) result['id'] = finalId;
  result['product_name'] ??= 'graal';
  result['default_mode'] ??= 'dark';
  result['tokens'] ??= {};
  const tokens = result['tokens'];
  if (isPlainObject(tokens)) {
    tokens['dark'] ??= {};
    tokens['light'] ??= {};
  }
  absolutise(result);
  const theme = orderTheme(result) as unknown as ResolvedTheme;

  const strict = opts.validate !== false && opts.validate?.strict === true;
  const head = strict ? strictly(violations) : violations;
  const tail = opts.validate === false ? [] : validate(theme, { form: 'resolved', ...opts.validate });
  return { theme, violations: [...head, ...tail] };
}

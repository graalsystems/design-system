// SPDX-License-Identifier: Apache-2.0
// Contract test (frozen): the example validates against the 2020-12 schema, unknown roles are
// rejected, and the schemas stay in sync with roles.json.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { Ajv2020 } from 'ajv/dist/2020.js';

const read = (rel: string): any => JSON.parse(readFileSync(new URL(rel, import.meta.url), 'utf8')); // eslint-disable-line @typescript-eslint/no-explicit-any

const source = read('../schema/theme.schema.json');
const resolvedSchema = read('../schema/theme.resolved.schema.json');
const example = read('../../../themes/_example/theme.json');
const roles = read('../../tokens/src/roles.json');
const budget = read('../budget.json');

const make = () => new Ajv2020({ allErrors: true, strict: true });
const validateSource = make().compile(source);
const validateResolved = make().compile(resolvedSchema);
const clone = <T>(value: T): T => JSON.parse(JSON.stringify(value)) as T;

describe('theme.schema.json', () => {
  it('accepts the example theme', () => {
    expect(validateSource(example), JSON.stringify(validateSource.errors)).toBe(true);
  });

  it('rejects an unknown role', () => {
    const theme = clone(example);
    theme.tokens.dark['not-a-role'] = '#112233';
    expect(validateSource(theme)).toBe(false);
    expect(validateSource.errors?.some((e: any) => e.keyword === 'propertyNames')).toBe(true); // eslint-disable-line @typescript-eslint/no-explicit-any
  });

  it('rejects a legacy name (graal names only)', () => {
    const theme = clone(example);
    theme.tokens.dark['accent-strong'] = '#112233';
    expect(validateSource(theme)).toBe(false);
  });

  it('rejects a non-overridable role', () => {
    const theme = clone(example);
    theme.tokens.dark['overlay'] = '#112233';
    expect(validateSource(theme)).toBe(false);
  });

  it.each([
    ['rgb()', 'rgb(1,2,3)'],
    ['an alpha hex', '#11223344'],
    ['a var()', 'var(--x)'],
    ['an oklch with alpha', 'oklch(0.5 0.1 200 / 0.5)'],
    ['a short hex', '#123'],
  ])('rejects a colour written as %s', (_label, value) => {
    const theme = clone(example);
    theme.tokens.dark.primary = value;
    expect(validateSource(theme)).toBe(false);
  });

  it.each(['#2563EB', 'oklch(0.56 0.19 281)', 'oklch(1 0 0)', 'oklch(0.5 0.1 359.5)'])(
    'accepts the colour %s',
    (value) => {
      const theme = clone(example);
      theme.tokens.dark.primary = value;
      expect(validateSource(theme), value).toBe(true);
    },
  );

  it('rejects CSS injection in a font family and a traversal in a file name', () => {
    const theme = clone(example);
    theme.fonts.title.family = '"};body{';
    expect(validateSource(theme)).toBe(false);
    const other = clone(example);
    other.logo = '../x.svg';
    expect(validateSource(other)).toBe(false);
  });

  it('rejects an unknown top-level field and a missing id', () => {
    expect(validateSource({ ...clone(example), css: 'body{}' })).toBe(false);
    const { id: _id, ...noId } = clone(example);
    expect(validateSource(noId)).toBe(false);
  });

  it('accepts extends: null, a shipped id and a relative file, and rejects the rest', () => {
    for (const value of [null, 'graal', 'graal-night', './base.json']) {
      expect(validateSource({ ...clone(example), extends: value }), String(value)).toBe(true);
    }
    for (const value of ['acme', '../x.json', '/etc/x.json', './a/../b.json']) {
      expect(validateSource({ ...clone(example), extends: value }), value).toBe(false);
    }
  });
});

describe('theme.resolved.schema.json', () => {
  const resolved = {
    id: 'acme',
    product_name: 'Acme Data',
    default_mode: 'light',
    tokens: { dark: { primary: '#2563eb' }, light: {} },
    logo: '/api/v1/theme/logo.svg',
  };

  it('accepts a flat theme with absolute same-origin assets', () => {
    expect(validateResolved(resolved), JSON.stringify(validateResolved.errors)).toBe(true);
  });

  it('requires id, product_name, default_mode and both modes', () => {
    for (const key of ['id', 'product_name', 'default_mode', 'tokens']) {
      const theme: any = clone(resolved); // eslint-disable-line @typescript-eslint/no-explicit-any
      delete theme[key];
      expect(validateResolved(theme), key).toBe(false);
    }
    expect(validateResolved({ ...resolved, tokens: { dark: {} } })).toBe(false);
  });

  it('refuses extends, relative files and ".." segments', () => {
    expect(validateResolved({ ...resolved, extends: 'graal' })).toBe(false);
    expect(validateResolved({ ...resolved, logo: 'logo.svg' })).toBe(false);
    expect(validateResolved({ ...resolved, logo: '/api/v1/../etc.svg' })).toBe(false);
  });

  it('rejects an unknown role', () => {
    expect(validateResolved({ ...resolved, tokens: { dark: { nope: '#000000' }, light: {} } })).toBe(false);
  });
});

describe('role enum', () => {
  const overridable: string[] = roles.roles.filter((r: any) => r.overridable).map((r: any) => r.name); // eslint-disable-line @typescript-eslint/no-explicit-any

  it('is exactly the 101 overridable roles of roles.json, in both schemas', () => {
    expect(overridable).toHaveLength(101);
    expect(source.$defs.Role.enum).toEqual(overridable);
    expect(resolvedSchema.$defs.Role.enum).toEqual(overridable);
  });
});

describe('budget.json', () => {
  const names = new Set<string>(roles.roles.map((r: any) => r.name)); // eslint-disable-line @typescript-eslint/no-explicit-any
  const groups: Record<string, string[]> = budget.groups;

  it('references only existing roles, groups and placeholders', () => {
    const check = (value: string, hues?: string[]) => {
      if (value.startsWith('@')) {
        expect(groups[value.slice(1)], value).toBeDefined();
        return;
      }
      if (value.includes('{hue}')) {
        for (const hue of hues ?? [])
          expect(names.has(value.replace('{hue}', hue)), value.replace('{hue}', hue)).toBe(true);
        return;
      }
      expect(names.has(value), value).toBe(true);
    };
    for (const members of Object.values(groups)) for (const m of members) expect(names.has(m), m).toBe(true);
    for (const rule of budget.rules) {
      const hues = rule.hues ? groups[rule.hues.slice(1)] : undefined;
      for (const key of ['fg', 'bg', 'roles', 'darker', 'than'] as const) {
        const v = rule[key];
        if (typeof v === 'string') check(v, hues);
        else if (Array.isArray(v)) for (const x of v) check(x, hues);
      }
      for (const over of rule.over ?? []) check(over);
    }
  });

  it('carries the D-1 and D-2 thresholds', () => {
    const rule = (id: string) => budget.rules.find((r: any) => r.id === id); // eslint-disable-line @typescript-eslint/no-explicit-any
    expect(rule('ink.max').max).toBe(18.5);
    expect(rule('hairline.border').min).toBe(1.2);
    expect(rule('placeholder.min').min).toBe(3);
    expect(new Set(budget.rules.map((r: any) => r.id)).size).toBe(budget.rules.length); // eslint-disable-line @typescript-eslint/no-explicit-any
  });
});

// SPDX-License-Identifier: Apache-2.0
import { afterEach, describe, expect, it, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import { generateValidators, VALIDATORS_FILE } from '../scripts/gen-validators.mjs';
import { hasErrors } from '../src/api.js';
import { ACME } from '../src/conformance.js';
import { PATTERNS } from '../src/model.js';
import { validate } from '../src/validate.js';
import { VERSION } from '../src/version.js';
import { clone, example, readJson, resolved } from './helpers.js';

const ids = (value: unknown, form: 'source' | 'resolved' = 'resolved'): string[] =>
  validate(value, { form }).map((item) => `${item.id} ${item.path}`);

describe('validate: the copies of the frozen files', () => {
  it.each([
    ['theme.schema.json', '../schema/theme.schema.json'],
    ['theme.resolved.schema.json', '../schema/theme.resolved.schema.json'],
    ['budget.json', '../budget.json'],
  ])(
    'src/data/%s holds the same JSON as the frozen file (run `pnpm -C packages/theme sync-data`)',
    (name, frozen) => {
      const parse = (url: URL): unknown => JSON.parse(readFileSync(url, 'utf8'));
      expect(parse(new URL(`../src/data/${name}`, import.meta.url))).toEqual(
        parse(new URL(frozen, import.meta.url)),
      );
    },
  );

  it('src/data/validators.ts is what the schemas compile to (run `pnpm -C packages/theme sync-data`)', async () => {
    expect(readFileSync(VALIDATORS_FILE, 'utf8')).toBe(await generateValidators());
  });

  it('the constant example equals themes/_example/theme.json', () => {
    expect(ACME).toEqual(example);
  });

  it('the version of the header comment is the package version (update src/version.ts after a bump)', () => {
    expect(VERSION).toBe(readJson<{ version: string }>('../package.json').version);
  });

  it('the regular expressions the second wall uses are the ones of the schemas', () => {
    expect(PATTERNS.themeId.source).toBe('^[a-z0-9][a-z0-9_-]{0,63}$');
    expect(PATTERNS.colour.test('#aabbcc')).toBe(true);
    expect(PATTERNS.colour.test('#aabbccdd')).toBe(false);
  });
});

describe('validate: source form', () => {
  it('accepts the example', () => {
    expect(validate(example, { form: 'source' })).toEqual([]);
  });

  it('requires schema_version and id', () => {
    expect(ids({}, 'source')).toEqual(['schema.required theme']);
  });

  it.each([
    ['an unknown role', { tokens: { dark: { nope: '#112233' } } }, 'schema.propertyNames tokens.dark.nope'],
    [
      'a legacy name',
      { tokens: { dark: { 'accent-soft': '#112233' } } },
      'schema.propertyNames tokens.dark.accent-soft',
    ],
    [
      'a non-overridable role',
      { tokens: { dark: { overlay: '#112233' } } },
      'schema.propertyNames tokens.dark.overlay',
    ],
    ['a bad hex', { tokens: { dark: { primary: '#12345' } } }, 'schema.pattern tokens.dark.primary'],
    ['an rgb()', { tokens: { dark: { primary: 'rgb(1,2,3)' } } }, 'schema.pattern tokens.dark.primary'],
    ['an alpha hex', { tokens: { dark: { primary: '#11223344' } } }, 'schema.pattern tokens.dark.primary'],
    ['a var()', { tokens: { light: { primary: 'var(--x)' } } }, 'schema.pattern tokens.light.primary'],
    [
      'an oklch with alpha',
      { tokens: { dark: { primary: 'oklch(0.5 0.1 100 / 0.5)' } } },
      'schema.pattern tokens.dark.primary',
    ],
    ['a radius too large', { radius: { control: 9 } }, 'schema.maximum radius.control'],
    ['a fractional radius', { radius: { surface: 1.5 } }, 'schema.type radius.surface'],
    [
      'a font injection',
      { fonts: { title: { family: '"};body{', weight: 600, faces: [] } } },
      'schema.pattern fonts.title.family',
    ],
    ['a traversal', { logo: '../x.svg' }, 'schema.pattern logo'],
    ['a long footer', { footer: { text: 'x'.repeat(201) } }, 'schema.maxLength footer.text'],
    ['an unknown field', { css: 'x' }, 'schema.additionalProperties theme'],
    ['a bad extends', { extends: '../x.json' }, 'schema.pattern extends'],
    ['a wrong mode', { default_mode: 'dusk' }, 'schema.enum default_mode'],
  ])('refuses %s', (_label, extra, expected) => {
    expect(ids({ schema_version: 1, id: 'x', ...extra }, 'source')).toContain(expected);
  });

  it('reports the index of a face in brackets', () => {
    const bad = clone(example);
    (bad.fonts?.title?.faces[0] as { src: string }).src = 'a/b.woff2';
    expect(ids(bad, 'source')).toEqual(['schema.pattern fonts.title.faces[0].src']);
  });

  it('refuses a null parent on another theme than graal, and a theme that extends itself', () => {
    expect(ids({ schema_version: 1, id: 'x', extends: null }, 'source')).toEqual([
      'extends.parent-null extends',
    ]);
    expect(ids({ schema_version: 1, id: 'graal', extends: null }, 'source')).toEqual([]);
    expect(ids({ schema_version: 1, id: 'graal', extends: 'graal' }, 'source')).toEqual([
      'extends.cycle extends',
    ]);
  });

  it('never throws on a non-object', () => {
    for (const value of [null, undefined, 3, 'x', [], true]) {
      expect(ids(value, 'source')).toEqual(['schema.type theme']);
      expect(ids(value)).toEqual(['schema.type theme']);
    }
  });

  it('does not evaluate the budget on a source theme', () => {
    const bad = { schema_version: 1, id: 'x', tokens: { dark: { foreground: '#101010' } } };
    expect(validate(bad, { form: 'source' })).toEqual([]);
  });
});

describe('validate: resolved form', () => {
  it('accepts the resolved example', () => {
    expect(validate(resolved(example))).toEqual([]);
  });

  it('requires the four fields and both modes', () => {
    expect(ids({ id: 'x' })).toEqual(['schema.required theme']);
    expect(ids({ id: 'x', product_name: 'X', default_mode: 'dark', tokens: { dark: {} } })).toEqual([
      'schema.required tokens',
    ]);
  });

  it('refuses a bare file name and a ".." segment in a served path', () => {
    const base = resolved(example);
    expect(ids({ ...base, logo: 'acme-logo.svg' })).toEqual(['schema.pattern logo']);
    expect(ids({ ...base, logo: '/api/v1/../x.svg' })).toEqual(['schema.not logo']);
  });

  it('restricts the files to assetPrefix', () => {
    const violations = validate(resolved(example), { assetPrefix: '/api/v1/' });
    expect(violations.map((item) => `${item.id} ${item.path}`)).toEqual([
      'asset.prefix logo',
      'asset.prefix logo_dark',
      'asset.prefix favicon',
      'asset.prefix fonts.title.faces[0].src',
    ]);
    const prefixed = {
      ...resolved(example),
      logo: '/api/v1/a.svg',
      logo_dark: '/api/v1/b.svg',
      favicon: '/api/v1/c.svg',
    };
    prefixed.fonts = {
      title: {
        ...(prefixed.fonts?.title as object),
        faces: [{ src: '/api/v1/f.woff2', weight: 600, style: 'normal' }],
      },
    } as never;
    expect(validate(prefixed, { assetPrefix: '/api/v1/' })).toEqual([]);
  });

  it('skips the budget with skipBudget and when the schema fails', () => {
    const dim = { ...resolved(example), tokens: { dark: { foreground: '#303030' }, light: {} } };
    expect(hasErrors(validate(dim))).toBe(true);
    expect(validate(dim, { skipBudget: true })).toEqual([]);
    const broken = { ...dim, tokens: { dark: { foreground: '#303030', primary: 'nope' }, light: {} } };
    expect(validate(broken).every((item) => item.id.startsWith('schema.'))).toBe(true);
  });

  it('uses the budget it is given', () => {
    const strict = {
      schema_version: 1 as const,
      decisions: {},
      groups: {},
      rules: [
        { id: 'never', kind: 'luminance-order' as const, what: 'x', darker: 'background', than: 'sidebar' },
      ],
    };
    expect(validate(resolved(example), { budget: strict }).map((item) => item.id)).toEqual([
      'budget.never',
      'budget.never',
    ]);
  });
});

describe('validate: under a Content-Security-Policy without unsafe-eval', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.resetModules();
  });

  // What a browser does with `script-src 'self'`: every `new Function(...)` throws.
  it('validates without compiling any code at run time', async () => {
    const refused = function (): never {
      throw new EvalError('Refused to evaluate a string as JavaScript');
    };
    vi.stubGlobal('Function', refused);
    vi.stubGlobal('eval', refused);
    vi.resetModules();
    const fresh = await import('../src/validate.js');
    expect(hasErrors(fresh.validate(resolved(ACME)))).toBe(false);
    expect(hasErrors(fresh.validate(example, { form: 'source' }))).toBe(false);
    expect(hasErrors(fresh.validate({ id: 'Not An Id' }))).toBe(true);
  });

  it('counts code points, as JSON Schema does', () => {
    const named = (product_name: string) => ({ ...resolved(ACME), product_name });
    expect(hasErrors(validate(named('\u{1F3C6}'.repeat(40))))).toBe(false);
    expect(hasErrors(validate(named('\u{1F3C6}'.repeat(41))))).toBe(true);
  });
});

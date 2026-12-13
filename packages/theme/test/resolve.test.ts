// SPDX-License-Identifier: Apache-2.0
import { describe, expect, it } from 'vitest';
import type { ResolvedTheme, SourceTheme } from '../src/api.js';
import { hasErrors } from '../src/api.js';
import { effectiveTokens } from '../src/effective.js';
import { normaliseLegacy } from '../src/legacy.js';
import { flatten, resolve } from '../src/resolve.js';
import { registerShippedThemes, shippedThemes } from '../src/shipped.js';
import { validate } from '../src/validate.js';
import { clone, example, idsOf, theme } from './helpers.js';
import defaults from '@graalsystems/tokens/defaults.json' with { type: 'json' };

const face = (src: string, weight = 400) => ({ src, weight, style: 'normal' as const });

describe('resolve: layers', () => {
  it('resolves the example into a servable theme with absolute files', () => {
    const result = resolve([{ theme: example }]);
    expect(result.violations).toEqual([]);
    expect(result.theme).toMatchObject({
      schema_version: 1,
      id: 'acme',
      product_name: 'Acme Data',
      default_mode: 'light',
      logo: '/acme-logo.svg',
      logo_dark: '/acme-logo-dark.svg',
      favicon: '/favicon.svg',
    });
    expect(result.theme.fonts?.title?.faces[0]?.src).toBe('/inter-display-600.woff2');
    expect(result.theme.tokens.dark).toEqual({ primary: '#2563eb', 'primary-text': '#9dbbff' });
  });

  it('always has both modes, and the graal defaults for the required fields', () => {
    const result = resolve([{ theme: theme({ id: 'bare' }) }]);
    expect(result.theme).toEqual({
      schema_version: 1,
      id: 'bare',
      product_name: 'graal',
      default_mode: 'dark',
      tokens: { dark: {}, light: {} },
    });
    expect(result.violations).toEqual([]);
  });

  it('merges field by field, the highest layer winning, in role order', () => {
    const low = theme({
      id: 'low',
      product_name: 'Low',
      default_mode: 'dark',
      logo: 'low.svg',
      tokens: { dark: { primary: '#2563eb', ring: '#aeb3fd' } },
    });
    const mid = theme({
      id: 'mid',
      product_name: 'Mid',
      tokens: { dark: { primary: '#1d4ed8' }, light: { primary: '#0057ff' } },
    });
    const high = theme({ id: 'high', logo: 'high.svg', tokens: { dark: { ring: '#9dbbff' } } });
    const { theme: out, violations } = resolve([{ theme: low }, { theme: mid }, { theme: high }]);
    expect(violations).toEqual([]);
    expect(out.id).toBe('high');
    expect(out.product_name).toBe('Mid');
    expect(out.default_mode).toBe('dark');
    expect(out.logo).toBe('/high.svg');
    expect(out.tokens.dark).toEqual({ ring: '#9dbbff', primary: '#1d4ed8' });
    expect(Object.keys(out.tokens.dark)).toEqual(['ring', 'primary']);
    expect(out.tokens.light).toEqual({ primary: '#0057ff' });
  });

  it('merges radius per key', () => {
    const { theme: out } = resolve([
      { theme: theme({ radius: { control: 2, surface: 4 } }) },
      { theme: theme({ radius: { surface: 6, pill: 0 } }) },
    ]);
    expect(out.radius).toEqual({ control: 2, surface: 6, pill: 0 });
  });

  it('replaces a font whole: the faces of the lower layer do not survive', () => {
    const lower = theme({
      fonts: {
        title: { family: 'Low', weight: 600, faces: [face('low-400.woff2'), face('low-600.woff2', 600)] },
        sans: { family: 'Sans', weight: 400, faces: [] },
      },
    });
    const higher = theme({
      fonts: { title: { family: 'High', weight: 700, faces: [face('high-700.woff2', 700)] } },
    });
    const { theme: out } = resolve([{ theme: lower }, { theme: higher }]);
    expect(out.fonts?.title).toEqual({
      family: 'High',
      weight: 700,
      faces: [{ src: '/high-700.woff2', weight: 700, style: 'normal' }],
    });
    expect(out.fonts?.sans?.family).toBe('Sans');
  });

  it('a zero radius is a value, not an empty field', () => {
    expect(
      resolve([{ theme: theme({ radius: { control: 4 } }) }, { theme: theme({ radius: { control: 0 } }) }])
        .theme.radius,
    ).toEqual({ control: 0 });
  });

  it('empty values never override: "", null, {} and absent', () => {
    const empty = theme({
      product_name: '',
      default_mode: null,
      radius: {},
      logo: '',
      footer: {},
      fonts: {},
      tokens: { dark: {}, light: {} },
    });
    const { theme: out } = resolve([{ theme: example }, { theme: empty }]);
    expect(out).toEqual({ ...resolve([{ theme: example }]).theme, id: 'case' });
  });

  it('skips a disabled layer, whatever it holds', () => {
    const broken = theme({
      id: 'zzz',
      tokens: { dark: { primary: 'not-a-colour', nope: '#112233' } },
      extends: 'nowhere',
    });
    const withBroken = resolve([{ theme: example }, { theme: broken, enabled: false }]);
    expect(withBroken).toEqual(resolve([{ theme: example }]));
    expect(withBroken.theme.id).toBe('acme');
  });

  it('the id is the explicit layer id of the highest layer that has one, else the highest enabled layer', () => {
    const a = { theme: theme({ id: 'a' }), id: 'explicit-a' };
    const b = { theme: theme({ id: 'b' }) };
    expect(resolve([a, b]).theme.id).toBe('explicit-a');
    expect(resolve([a, b, { theme: theme({ id: 'c' }), id: 'explicit-c' }]).theme.id).toBe('explicit-c');
    expect(resolve([b, { theme: theme({ id: 'c' }), enabled: false }]).theme.id).toBe('b');
  });

  it('no enabled layer gives the graal theme', () => {
    expect(resolve([]).theme.id).toBe('graal');
    expect(resolve([{ theme: example, enabled: false }]).theme.id).toBe('graal');
    expect(resolve([]).violations).toEqual([]);
  });

  it('does not mutate its input', () => {
    const copy = clone(example);
    resolve([{ theme: example }]);
    expect(example).toEqual(copy);
  });

  it('still returns the merged theme when it is invalid, and the caller must check', () => {
    const result = resolve([{ theme: theme({ tokens: { dark: { primary: 'oops' } } }) }]);
    expect(hasErrors(result.violations)).toBe(true);
    expect(result.theme.tokens.dark).toEqual({ primary: 'oops' });
  });

  it('lets validate be skipped or tuned', () => {
    const bad = theme({ tokens: { dark: { primary: 'oops' } } });
    expect(resolve([{ theme: bad }], { validate: false }).violations).toEqual([]);
    expect(
      resolve([{ theme: example }], { validate: { assetPrefix: '/api/v1/' } }).violations.map((v) => v.id),
    ).toContain('asset.prefix');
  });

  it('does not swallow junk: a non-object layer and a non-object field are reported', () => {
    expect(resolve([{ theme: null as never }]).violations.map((v) => v.id)).toContain('schema.type');
    expect(idsOf(theme({ tokens: 'x' }))).toEqual(['schema.type']);
  });

  it('carries unknown fields to the validation instead of dropping them silently', () => {
    expect(idsOf(theme({ css: 'body{}' }))).toEqual(['schema.additionalProperties']);
  });
});

describe('flatten: extends', () => {
  it('merges a shipped parent under the theme', () => {
    const { theme: flat, violations } = flatten(
      theme({ id: 'n', extends: 'graal-night', radius: { pill: 12 } }),
    );
    expect(violations).toEqual([]);
    expect(flat.radius).toEqual({ control: 0, surface: 0, pill: 12 });
    expect('extends' in flat).toBe(false);
    expect('extends' in flat).toBe(false);
    expect(flat.schema_version).toBe(1);
  });

  it('absent extends is graal; null is reserved to graal', () => {
    expect(flatten(theme({ id: 'x' })).violations).toEqual([]);
    expect(flatten(theme({ id: 'x', extends: null })).violations.map((v) => v.id)).toEqual([
      'extends.parent-null',
    ]);
    expect(flatten(theme({ id: 'graal', extends: null })).violations).toEqual([]);
    expect(flatten(theme({ id: 'graal' })).violations).toEqual([]);
  });

  const chain = (n: number): Record<string, SourceTheme> =>
    Object.fromEntries(
      Array.from({ length: n }, (_, i) => [
        `c${i + 1}`,
        theme({ id: `c${i + 1}`, extends: i + 1 === n ? 'graal' : `c${i + 2}` }),
      ]),
    );

  it('allows four parents and refuses five', () => {
    expect(
      flatten(theme({ extends: 'c1' }), { shipped: { ...shippedThemes, ...chain(3) } }).violations,
    ).toEqual([]);
    expect(
      flatten(theme({ extends: 'c1' }), { shipped: { ...shippedThemes, ...chain(4) } }).violations.map(
        (v) => v.id,
      ),
    ).toEqual(['extends.depth']);
    expect(
      flatten(theme({ extends: 'c1' }), { shipped: { ...shippedThemes, ...chain(4) }, maxExtendsDepth: 5 })
        .violations,
    ).toEqual([]);
  });

  it('refuses a cycle, including a theme that extends itself', () => {
    const cyc = { a: theme({ id: 'a', extends: 'b' }), b: theme({ id: 'b', extends: 'a' }) };
    expect(
      flatten(theme({ extends: 'a' }), { shipped: { ...shippedThemes, ...cyc } }).violations.map((v) => v.id),
    ).toEqual(['extends.cycle']);
    expect(
      flatten(theme({ id: 'me', extends: 'me' }), {
        shipped: { ...shippedThemes, me: theme({ id: 'me', extends: 'me' }) },
      }).violations.map((v) => v.id),
    ).toContain('extends.cycle');
  });

  it('refuses an unknown parent, and a relative path without a reader', () => {
    expect(flatten(theme({ extends: 'graal-day' })).violations.map((v) => v.id)).toEqual(['extends.unknown']);
    expect(flatten(theme({ extends: './base.json' })).violations.map((v) => v.id)).toEqual([
      'extends.unknown',
    ]);
    expect(flatten(theme({ extends: 5 as never })).violations.map((v) => v.id)).toEqual(['extends.unknown']);
  });

  it('reads a relative parent through loadFile, telling it which file holds the extends', () => {
    const files: Record<string, SourceTheme> = {
      './a/mid.json': theme({ id: 'mid', extends: './leaf.json', product_name: 'Mid' }),
      'a/leaf.json': theme({ id: 'leaf', radius: { control: 3 } }),
    };
    const calls: [string, string | undefined][] = [];
    const loadFile = (relative: string, from?: string): SourceTheme => {
      calls.push([relative, from]);
      const found = files[relative] ?? files[`${from?.replace(/[^/]*$/, '')}${relative.replace('./', '')}`];
      if (!found) throw new Error('no such file');
      return found;
    };
    const { theme: flat, violations } = flatten(theme({ extends: './a/mid.json' }), { loadFile });
    expect(violations).toEqual([]);
    expect(calls).toEqual([
      ['./a/mid.json', undefined],
      ['./leaf.json', 'a/mid.json'],
    ]);
    expect(flat.product_name).toBe('Mid');
    expect(flat.radius).toEqual({ control: 3 });
  });

  it('turns a loadFile failure into extends.unknown', () => {
    const loadFile = (): SourceTheme => {
      throw new Error('boom');
    };
    expect(flatten(theme({ extends: './x.json' }), { loadFile }).violations.map((v) => v.id)).toEqual([
      'extends.unknown',
    ]);
  });

  it('a registered shipped theme can be extended', () => {
    registerShippedThemes({ 'registry-test': theme({ id: 'registry-test', radius: { pill: 7 } }) });
    try {
      expect(flatten(theme({ extends: 'registry-test' }), {}).theme.radius).toEqual({ pill: 7 });
    } finally {
      delete shippedThemes['registry-test'];
    }
  });

  it('normalises a legacy parent before the merge, so a legacy layer under a graal-named layer merges', () => {
    const legacy = {
      id: 'old',
      product_name: 'Old',
      default_mode: 'dark',
      tokens: { dark: { ink: '#EDEEF1', surface: '#0C0D10' }, light: {} },
    } as unknown as ResolvedTheme;
    const high = theme({ id: 'new', tokens: { dark: { foreground: '#f0f1f4' } } });
    const { theme: out, violations } = resolve([{ theme: legacy }, { theme: high }]);
    expect(out.tokens.dark).toEqual({ background: '#0c0d10', foreground: '#f0f1f4' });
    expect(violations.map((v) => v.id)).toEqual(['legacy.renamed', 'legacy.renamed']);
  });
});

describe('normaliseLegacy', () => {
  const old = (dark: Record<string, string>): ResolvedTheme =>
    ({ id: 'old', product_name: 'Old', default_mode: 'dark', tokens: { dark, light: {} } }) as ResolvedTheme;

  it('renames the tranibor names of a theme without schema_version, and lower-cases', () => {
    const result = normaliseLegacy(old({ surface: '#0C0D10', ink: '#EDEEF1' }));
    expect(result.theme.tokens.dark).toEqual({ background: '#0c0d10', foreground: '#edeef1' });
    expect(result.violations.map((v) => `${v.id} ${v.path} ${v.severity}`)).toEqual([
      'legacy.renamed tokens.dark.surface warning',
      'legacy.renamed tokens.dark.ink warning',
    ]);
  });

  it('does not rename a schema_version 1 theme (accent, danger and info mean other things there)', () => {
    const source = theme({ tokens: { dark: { danger: '#FF6363', 'accent-soft': '#112233' } } });
    const result = normaliseLegacy(source);
    expect(result.violations).toEqual([]);
    expect(result.theme.tokens?.dark).toEqual({ danger: '#ff6363', 'accent-soft': '#112233' });
  });

  it('knows that tranibor `danger` is graal `danger-text`, in a document that is legacy otherwise', () => {
    expect(normaliseLegacy(old({ danger: '#ff6363', ok: '#35d399' })).theme.tokens.dark).toEqual({
      'danger-text': '#ff6363',
      'success-text': '#35d399',
    });
  });

  it('reads a document of graal names without schema_version as graal (danger and info are solid roles)', () => {
    const doc = old({ danger: '#FF6363', info: '#60A5FA' });
    const result = normaliseLegacy(doc);
    expect(result.theme.tokens.dark).toEqual({ danger: '#ff6363', info: '#60a5fa' });
    expect(result.violations).toEqual([]);
  });

  it('reads a document with one legacy-only name as legacy, in either mode', () => {
    const doc = {
      id: 'x',
      tokens: { dark: { danger: '#ff6363' }, light: { ok: '#35d399' } },
    } as unknown as ResolvedTheme;
    const result = normaliseLegacy(doc);
    expect(result.theme.tokens.dark).toEqual({ 'danger-text': '#ff6363' });
    expect(result.theme.tokens.light).toEqual({ 'success-text': '#35d399' });
  });

  it('normalising twice never moves a colour', () => {
    const docs = [
      old({ danger: '#ff6363', ok: '#35d399', info: '#60a5fa' }),
      old({ danger: '#ff6363', info: '#60a5fa' }),
      old({ accent: '#111111', primary: '#222222', 'ink-subtle': '#70757d' }),
    ];
    for (const doc of docs) {
      const once = normaliseLegacy(doc);
      const twice = normaliseLegacy(once.theme);
      expect(twice.theme).toEqual(once.theme);
      expect(twice.violations).toEqual([]);
    }
  });

  it('a graal name set explicitly beats its legacy alias', () => {
    const result = normaliseLegacy(old({ accent: '#111111', primary: '#222222' }));
    expect(result.theme.tokens.dark).toEqual({ primary: '#222222' });
    expect(new Set(result.violations.map((v) => v.id))).toEqual(
      new Set(['legacy.renamed', 'legacy.conflict']),
    );
  });

  it('an explicit from: tranibor still renames a document of graal names', () => {
    const result = normaliseLegacy(old({ danger: '#ff6363' }), { from: 'tranibor' });
    expect(result.theme.tokens.dark).toEqual({ 'danger-text': '#ff6363' });
  });

  it('the first legacy name of the table wins on a conflict, with a warning', () => {
    const result = normaliseLegacy(old({ 'ink-placeholder': '#6A6F77', 'ink-subtle': '#70757D' }));
    expect(result.theme.tokens.dark).toEqual({ 'subtle-foreground': '#70757d' });
    expect(result.violations.map((v) => v.id).sort()).toEqual([
      'legacy.conflict',
      'legacy.renamed',
      'legacy.renamed',
    ]);
  });

  it('two legacy names with the same value are not a conflict', () => {
    const result = normaliseLegacy(old({ 'ink-subtle': '#70757D', 'ink-placeholder': '#70757d' }));
    expect(result.violations.map((v) => v.id)).toEqual(['legacy.renamed', 'legacy.renamed']);
  });

  it('reads the lacydon vocabulary only when asked', () => {
    const source = theme({ tokens: { dark: { signal: '#665EDF', muted: '#17191E' } } });
    expect(normaliseLegacy(source, { from: 'lacydon' }).theme.tokens?.dark).toEqual({
      primary: '#665edf',
      'surface-2': '#17191e',
    });
    expect(normaliseLegacy(source, { from: 'none' }).theme.tokens?.dark).toEqual({
      signal: '#665edf',
      muted: '#17191e',
    });
    expect(normaliseLegacy(source).theme.tokens?.dark).toEqual({ signal: '#665edf', muted: '#17191e' });
  });

  it('leaves an unknown name in place and never mutates the input', () => {
    const input = old({ nope: '#ABCDEF' });
    const copy = clone(input);
    const result = normaliseLegacy(input);
    expect(result.theme.tokens.dark).toEqual({ nope: '#abcdef' });
    expect(input).toEqual(copy);
  });

  it('does not add schema_version, and a theme without tokens is fine', () => {
    expect(normaliseLegacy({ id: 'x' } as never).theme).toEqual({ id: 'x' });
  });

  it('a resolved legacy theme goes through resolve and is then valid', () => {
    const result = resolve([{ theme: old({ surface: '#0C0D10', ink: '#EDEEF1', line: '#25282D' }) }]);
    expect(hasErrors(result.violations)).toBe(false);
    expect(result.theme.tokens.dark).toEqual({
      background: '#0c0d10',
      foreground: '#edeef1',
      border: '#25282d',
    });
  });
});

describe('effectiveTokens', () => {
  const bare = (tokens: ResolvedTheme['tokens']): ResolvedTheme =>
    ({ schema_version: 1, id: 'x', product_name: 'X', default_mode: 'dark', tokens }) as ResolvedTheme;

  it.each(['dark', 'light'] as const)('without overrides it is the defaults of %s (101 roles)', (mode) => {
    const tokens = effectiveTokens(bare({ dark: {}, light: {} }), mode);
    expect(Object.keys(tokens)).toHaveLength(101);
    expect(tokens).toEqual(defaults[mode]);
  });

  it('an override recomputes the roles derived from it, and only them', () => {
    const base = effectiveTokens(bare({ dark: {}, light: {} }), 'dark');
    const tokens = effectiveTokens(bare({ dark: { primary: '#ff0000' }, light: {} }), 'dark');
    expect(tokens['primary']).toBe('#ff0000');
    for (const role of ['primary-subtle', 'primary-line', 'primary-hover'])
      expect(tokens[role]).not.toBe(base[role]);
    expect(tokens['background']).toBe(base['background']);
    expect(tokens['success-subtle']).toBe(base['success-subtle']);
  });

  it('an override of a derived role replaces its formula for that mode only', () => {
    const tokens = effectiveTokens(bare({ dark: { 'primary-subtle': '#123456' }, light: {} }), 'dark');
    expect(tokens['primary-subtle']).toBe('#123456');
    expect(
      effectiveTokens(bare({ dark: { 'primary-subtle': '#123456' }, light: {} }), 'light')['primary-subtle'],
    ).toBe(defaults.light['primary-subtle']);
  });

  it('converts and clamps an oklch() override to lower-case hex', () => {
    const tokens = effectiveTokens(bare({ dark: { primary: 'oklch(0.7 0.4 150)' }, light: {} }), 'dark');
    expect(tokens['primary']).toMatch(/^#[0-9a-f]{6}$/);
  });

  it('ignores what is not a usable override (unknown role, non-overridable role, bad colour)', () => {
    const base = effectiveTokens(bare({ dark: {}, light: {} }), 'dark');
    const junk = { nope: '#112233', overlay: '#112233', primary: 'red' };
    expect(effectiveTokens(bare({ dark: junk, light: {} }), 'dark')).toEqual(base);
  });

  it('validates the whole of the example through its effective tokens (resolve then validate)', () => {
    expect(validate(resolve([{ theme: example }]).theme)).toEqual([]);
  });
});

// SPDX-License-Identifier: Apache-2.0
// The second wall: a theme that never went through validate() still cannot inject CSS.
import { describe, expect, it } from 'vitest';
import type { ResolvedTheme } from '../src/api.js';
import { toCss, toCssVariables } from '../src/css.js';
import { applyServedThemeCss } from '../src/dom.js';
import { fakeDocument } from './fake-dom.js';

const themed = (extra: Record<string, unknown>): ResolvedTheme =>
  ({
    schema_version: 1,
    id: 'x',
    product_name: 'X',
    default_mode: 'dark',
    tokens: { dark: {}, light: {} },
    ...extra,
  }) as ResolvedTheme;

const withTokens = (dark: Record<string, unknown>, light: Record<string, unknown> = {}): ResolvedTheme =>
  themed({ tokens: { dark, light } });

const font = (family: string, src = '/f.woff2') => ({
  fonts: { title: { family, weight: 600, faces: [{ src, weight: 600, style: 'normal' }] } },
});

// A theme states its whole palette (the defaults where it overrides nothing), so "dropped" reads: the output
// is exactly the one of a theme that sets nothing.
const nothing = (opts: Parameters<typeof toCss>[1] = {}): string => toCss(themed({}), opts);

describe('toCss drops what the schema would refuse', () => {
  it.each([
    ['a family that closes the rule', font('"};body{background:red}/*')],
    ['a family with a quote', font('A"B')],
    ['a family with a newline', font('A\nB')],
    ['a family that is too long', font('a'.repeat(41))],
    ['a font url that breaks out', font('Ok', '/f.woff2");}body{x:url("/x.woff2')],
    ['a font url with a ".." segment', font('Ok', '/api/../x.woff2')],
    ['a relative font url', font('Ok', 'f.woff2')],
    ['a font file that is not a font', font('Ok', '/f.svg')],
    ['a weight that is a string', { fonts: { title: { family: 'Ok', weight: '600', faces: [] } } }],
    ['a weight out of range', { fonts: { title: { family: 'Ok', weight: 1000, faces: [] } } }],
    [
      'too many faces',
      {
        fonts: {
          title: {
            family: 'Ok',
            weight: 400,
            faces: Array.from({ length: 9 }, () => ({ src: '/f.woff2', weight: 400, style: 'normal' })),
          },
        },
      },
    ],
    [
      'a face style that injects',
      {
        fonts: {
          title: {
            family: 'Ok',
            weight: 400,
            faces: [{ src: '/f.woff2', weight: 400, style: 'normal;x:y' }],
          },
        },
      },
    ],
  ])('%s: the whole font is dropped', (_label, extra) => {
    const css = toCss(themed(extra));
    expect(css).toBe(nothing());
    expect(css).not.toContain('body');
    expect(css).not.toContain('@font-face');
    expect(toCssVariables(themed(extra), 'scales')).toEqual({});
  });

  it.each([
    ['a var()', 'var(--g-danger)'],
    ['a url()', 'url(https://example.test/x)'],
    ['a declaration break', '#112233;--g-x:1'],
    ['a rule break', '#112233}body{x:y'],
    ['an expression', 'red'],
    ['alpha hex', '#11223344'],
    ['short hex', '#123'],
    ['upper-case function', 'OKLCH(0.5 0.1 100)'],
    ['oklch with alpha', 'oklch(0.5 0.1 100 / 50%)'],
    ['a trailing newline', '#112233\n'],
    ['a number', 5],
    ['an object', { a: 1 }],
  ])('a colour that is %s is dropped', (_label, value) => {
    const css = toCss(withTokens({ primary: value }, { primary: value }));
    expect(css).toBe(nothing());
    expect(toCssVariables(withTokens({ primary: value }), 'dark')).toEqual({});
  });

  it.each([
    ['an unknown role', 'nope'],
    ['a non-overridable role', 'overlay'],
    ['a role that injects', 'primary:#000;--g-evil'],
    ['a prototype key', '__proto__'],
  ])('%s is dropped', (_label, role) => {
    const dark = JSON.parse(`{${JSON.stringify(role)}: "#112233"}`) as Record<string, unknown>;
    expect(toCss(withTokens(dark))).not.toContain('112233');
  });

  it.each([
    ['a negative radius', { control: -1 }],
    ['a radius over its bound', { control: 9, surface: 13, pill: 1000 }],
    ['a fractional radius', { control: 1.5 }],
    ['a string radius', { control: '2px;x:y' }],
  ])('%s is dropped', (_label, radius) => {
    expect(toCssVariables(themed({ radius }), 'scales')).toEqual({});
  });

  it('keeps the valid part of a theme that holds invalid parts', () => {
    const css = toCss(
      themed({
        ...font('"};body{'),
        radius: { control: 3, surface: 99 },
        tokens: { dark: { primary: '#2563eb', danger: 'var(--x)' }, light: {} },
      }),
      { minify: true },
    );
    expect(css).toContain('--g-primary:#2563eb');
    expect(css).toContain('--g-radius-control:3px');
    expect(css).toContain('--g-radius-surface:8px');
    expect(css).not.toContain('--g-radius-surface:99');
    expect(css).not.toContain('var(--x)');
    expect(css).not.toContain('body');
  });

  it('never emits a character a declaration could be broken with', () => {
    const hostile = themed({
      ...font('"};body{'),
      logo: '/x");}',
      tokens: { dark: { primary: '#2563eb;}body{' }, light: { 'cat-1': 'oklch(0.5 0.1 100)}' } },
    });
    const css = toCss(hostile, { minify: true });
    expect(css).toBe(nothing({ minify: true }));
  });

  it('applyServedThemeCss writes only what toCss returns, and ignores a hostile favicon', () => {
    const doc = fakeDocument();
    applyServedThemeCss(themed({ ...font('"};body{'), favicon: '/x" onerror="y' }), {
      document: doc.document,
    });
    expect(doc.style()?.textContent).toBe(nothing({ selector: ':root:root' }));
    expect(doc.style()?.textContent).not.toContain('body');
    expect(doc.icon()).toBeUndefined();
  });
});

// SPDX-License-Identifier: Apache-2.0
import { describe, expect, it } from 'vitest';
import type { ResolvedTheme } from '../src/api.js';
import { toCss, toCssVariables } from '../src/css.js';
import { VERSION } from '../src/version.js';
import { clone, example, resolved } from './helpers.js';

const bare = (extra: Record<string, unknown> = {}): ResolvedTheme =>
  ({
    schema_version: 1,
    id: 'case',
    product_name: 'Case',
    default_mode: 'dark',
    tokens: { dark: {}, light: {} },
    ...extra,
  }) as ResolvedTheme;

const acme = resolved(example);

describe('toCss: the shape of section 10', () => {
  it('snapshot of the example with the default selector', () => {
    expect(toCss(acme, { extends: 'graal' })).toMatchSnapshot();
  });

  it('snapshot of the example served by an API (:root:root, asset base)', () => {
    expect(toCss(acme, { selector: ':root:root', assetBase: '/api/v1/theme/files' })).toMatchSnapshot();
  });

  it('snapshot of the example minified', () => {
    expect(toCss(acme, { minify: true })).toMatchSnapshot();
  });

  it('writes the blocks in order: header, fonts, dark, light, scales; one rule per line, a final newline', () => {
    const lines = toCss(acme, { extends: 'graal' }).split('\n');
    expect(lines.pop()).toBe('');
    expect(lines[0]).toBe(
      `/* @graalsystems/theme ${VERSION} — theme "acme" (extends graal) — generated, do not edit */`,
    );
    expect(lines.slice(1).map((line) => line.split('{')[0])).toEqual([
      '@font-face',
      '[data-theme="acme"]:not([data-mode="light"]),[data-theme="acme"] [data-mode="dark"]:not([data-theme])',
      '[data-theme="acme"][data-mode="light"],[data-theme="acme"] [data-mode="light"]:not([data-theme]),[data-mode="light"] [data-theme="acme"]:not([data-mode])',
      '[data-theme="acme"]',
    ]);
  });

  it('the dark selector never leaks into light, and :root:root keeps the same shape', () => {
    const css = toCss(bare({ tokens: { dark: { primary: '#2563eb' }, light: {} } }), {
      selector: ':root:root',
    });
    expect(css).toContain(
      ':root:root:not([data-mode="light"]),:root:root [data-mode="dark"]:not([data-theme]){--g-background:',
    );
    expect(css).toContain('--g-primary:#2563eb;');
    // The override is in the dark block only: the light block carries the default primary.
    const [dark, light] = css.split('\n').filter((line) => line.includes('--g-primary:'));
    expect(dark).toContain('--g-primary:#2563eb;');
    expect(light).toContain('--g-primary:oklch(0.51 0.2 281);');
    expect(light).not.toContain('#2563eb');
  });

  it('re-emits every derived role that depends on an overridden role, in roles.json order, and nothing else', () => {
    const vars = toCssVariables(bare({ tokens: { dark: { primary: '#2563eb' }, light: {} } }), 'dark');
    expect(vars).toEqual({
      '--g-primary': '#2563eb',
      '--g-primary-subtle': 'color-mix(in oklab,var(--g-primary) 20%,var(--g-background))',
      '--g-primary-line': 'color-mix(in oklab,var(--g-primary) 40%,var(--g-background))',
      '--g-primary-hover': 'color-mix(in oklab,var(--g-primary) 85%,#000)',
    });
  });

  it('follows the dependency chain through intermediate roles, and into non-overridable ones (scroll-hint)', () => {
    const vars = toCssVariables(bare({ tokens: { dark: { foreground: '#eeeeee' }, light: {} } }), 'dark');
    expect(vars['--g-foreground']).toBe('#eeeeee');
    expect(vars['--g-scroll-hint']).toBe('color-mix(in oklab,var(--g-foreground) 14%,transparent)');
  });

  it('does not re-emit a derived role that is itself overridden', () => {
    const vars = toCssVariables(
      bare({ tokens: { dark: { primary: '#2563eb', 'primary-subtle': '#101010' }, light: {} } }),
      'dark',
    );
    expect(vars['--g-primary-subtle']).toBe('#101010');
  });

  it('an oklch() colour is emitted as written', () => {
    expect(
      toCssVariables(bare({ tokens: { dark: { 'cat-5': 'oklch(0.7 0.1 150)' }, light: {} } }), 'dark')[
        '--g-cat-5'
      ],
    ).toBe('oklch(0.7 0.1 150)');
  });

  it('emits the scales: radii, then sans, then title with its weight', () => {
    const vars = toCssVariables(
      bare({
        radius: { control: 0, surface: 0, pill: 12 },
        fonts: {
          sans: { family: 'Body Font', weight: 400, faces: [] },
          title: { family: 'Inter Display', weight: 600, faces: [] },
        },
      }),
      'scales',
    );
    expect(Object.entries(vars)).toEqual([
      ['--g-radius-control', '0px'],
      ['--g-radius-surface', '0px'],
      ['--g-radius-pill', '12px'],
      ['--g-font-sans', '"Body Font",ui-sans-serif,system-ui,sans-serif'],
      ['--g-font-title', '"Inter Display",var(--g-font-sans)'],
      ['--g-font-title-weight', '600'],
    ]);
  });

  it('emits the @font-face of the title faces first, then the sans ones; assetBase uses the file name', () => {
    const css = toCss(
      bare({
        fonts: {
          sans: {
            family: 'Body',
            weight: 400,
            faces: [{ src: '/files/body.woff2', weight: 400, style: 'italic' }],
          },
          title: {
            family: 'Head',
            weight: 700,
            faces: [{ src: '/files/head.woff2', weight: 700, style: 'normal' }],
          },
        },
      }),
      { assetBase: 'https://cdn.example.test/t/', minify: true },
    );
    expect(css.split('}').slice(0, 2)).toEqual([
      '@font-face{font-family:"Head";src:url("https://cdn.example.test/t/head.woff2") format("woff2");font-weight:700;font-style:normal;font-display:swap',
      '@font-face{font-family:"Body";src:url("https://cdn.example.test/t/body.woff2") format("woff2");font-weight:400;font-style:italic;font-display:swap',
    ]);
  });

  it('fonts: false skips the @font-face rules only', () => {
    const css = toCss(acme, { fonts: false });
    expect(css).not.toContain('@font-face');
    expect(css).toContain('--g-font-title:');
  });

  it('a theme that overrides nothing still states its palette and scales (the defaults of tokens.css)', () => {
    const css = toCss(bare(), { minify: true });
    expect(css).toContain('--g-primary:oklch(0.56 0.19 281);');
    expect(css).toContain('--g-primary:oklch(0.51 0.2 281);');
    expect(css).toContain('[data-theme="case"]{--g-radius-control:6px;--g-radius-surface:8px;');
    expect(
      toCss(bare()).startsWith(
        `/* @graalsystems/theme ${VERSION} — theme "case" — generated, do not edit */\n`,
      ),
    ).toBe(true);
  });

  it('throws a RangeError for a default selector built from an invalid id, and for unsafe options', () => {
    expect(() => toCss(bare({ id: 'A b' }))).toThrow(RangeError);
    expect(() => toCss(bare({ id: '"]{}' }))).toThrow(RangeError);
    expect(() => toCss(bare(), { selector: 'a{}b' })).toThrow(RangeError);
    expect(() => toCss(bare(), { selector: ':root;x' })).toThrow(RangeError);
    expect(() => toCss(bare(), { assetBase: '/x");}' })).toThrow(RangeError);
    expect(toCss(bare({ id: 'A b' }), { selector: ':root', minify: true })).toContain(
      ':root:not([data-mode="light"])',
    );
  });

  it('does not let the header comment be closed', () => {
    const css = toCss(bare(), { extends: 'x */ body{display:none} /*' });
    expect(css.split('\n')[0]).not.toContain('extends');
    expect(css.match(/\*\//g)).toHaveLength(1);
  });

  it('is pure: it does not touch its input', () => {
    const copy = clone(acme);
    toCss(acme);
    expect(acme).toEqual(copy);
  });
});

// A theme nested in another one (a `graal` island inside an `acme` page, or the other way round) must
// start again from its own values: every theme states the whole palette, so the nearest `data-theme`
// wins whatever the outer theme overrode. The browser proof is in apps/docs/e2e/nested-themes.spec.ts.
describe('toCss: nested themes', () => {
  const graal = resolved({ schema_version: 1, id: 'graal', extends: null } as never);
  const declared = (css: string, selectorStart: string): Map<string, string> => {
    const line = css.split('\n').find((candidate) => candidate.startsWith(selectorStart));
    const body = line?.slice(line.indexOf('{') + 1, -1) ?? '';
    const found = new Map<string, string>();
    for (const part of body.split(/;(?=--g-)/)) {
      const at = part.indexOf(':');
      found.set(part.slice(0, at), part.slice(at + 1));
    }
    return found;
  };
  const DARK = '[data-theme="graal"]:not([data-mode="light"])';
  const LIGHT = '[data-theme="graal"][data-mode="light"]';

  it('a theme that overrides nothing declares every role of acme, with the values of tokens.css', () => {
    const base = declared(toCss(graal), DARK);
    const outer = declared(toCss(acme).replaceAll('acme', 'graal'), DARK);
    expect([...base.keys()]).toEqual([...outer.keys()]);
    expect(base.get('--g-primary')).toBe('oklch(0.56 0.19 281)');
    expect(base.get('--g-primary-subtle')).toBe(
      'color-mix(in oklab,var(--g-primary) 20%,var(--g-background))',
    );
    expect(outer.get('--g-primary')).not.toBe(base.get('--g-primary'));
    expect(declared(toCss(graal), LIGHT).get('--g-primary')).toBe('oklch(0.51 0.2 281)');
  });

  it('every overridable role is reset, in both modes, so nothing of an outer theme can leak', () => {
    for (const selector of [DARK, LIGHT]) {
      const names = [...declared(toCss(graal), selector).keys()];
      for (const role of ['background', 'primary', 'primary-text', 'cat-8-line', 'chart-5', 'scroll-hint']) {
        expect(names, `${selector} ${role}`).toContain(`--g-${role}`);
      }
      expect(names).toHaveLength(102);
    }
  });

  it('the scales are reset too: radii and fonts of an outer theme do not leak into a graal island', () => {
    const scales = declared(toCss(graal), '[data-theme="graal"]{');
    expect(Object.fromEntries(scales)).toEqual({
      '--g-radius-control': '6px',
      '--g-radius-surface': '8px',
      '--g-radius-pill': '9999px',
      '--g-font-sans': '"Geist Variable", ui-sans-serif, system-ui, sans-serif',
      '--g-font-title': 'var(--g-font-sans)',
      '--g-font-title-weight': '600',
    });
    const outer = declared(toCss(acme), '[data-theme="acme"]{');
    expect(outer.get('--g-radius-control')).toBe('2px');
    expect(outer.get('--g-font-title-weight')).toBe('600');
  });

  it('a descendant rule skips an element that carries its own data-theme, so equal specificity never decides', () => {
    const lines = toCss(graal).split('\n');
    const dark = lines.find((line) => line.startsWith(DARK)) ?? '';
    const light = lines.find((line) => line.startsWith(LIGHT)) ?? '';
    expect(dark.split('{')[0]).toBe(`${DARK},[data-theme="graal"] [data-mode="dark"]:not([data-theme])`);
    expect(light.split('{')[0]).toBe(
      `${LIGHT},[data-theme="graal"] [data-mode="light"]:not([data-theme]),[data-mode="light"] [data-theme="graal"]:not([data-mode])`,
    );
  });
});

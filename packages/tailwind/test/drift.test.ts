// SPDX-License-Identifier: Apache-2.0
// (f) Drift guards: the CSS follows roles.json, the generated spans are current, and the radius scale is
// multiplicative (radius 0 on control and surface cancels every radius but the pill).
import { describe, expect, it } from 'vitest';
import { FILES, expected } from '../scripts/gen-css.mjs';
import { compiled, entry, read, roles } from './helpers.js';

describe('roles.json is the source', () => {
  it('declares a --color-<role> in the preset for every role', () => {
    const css = read('preset.css');
    expect(roles.roles).toHaveLength(106);
    for (const { name } of roles.roles) expect(css, name).toContain(`--color-${name}: var(--g-${name});`);
  });

  it('keeps the shadcn alias set equal to the legacy lacydon names that are not roles', () => {
    const css = read('preset.css');
    const aliases = Object.entries(roles.legacy.lacydon).filter(
      ([k, role]) => k !== role && !k.startsWith('signal'),
    );
    expect(aliases).toHaveLength(17);
    for (const [k, role] of aliases) expect(css, k).toContain(`--color-${k}: var(--g-${role});`);
    const declared = [...css.matchAll(/^\s*--color-([a-z0-9-]+): var\(--g-([a-z0-9-]+)\);$/gm)];
    const roleNames = new Set(roles.roles.map((r) => r.name));
    const extra = declared.filter(([, k]) => !roleNames.has(k as string) && !aliases.some(([a]) => a === k));
    expect(extra.map((m) => m[1])).toEqual([]);
  });

  it.each(FILES)('%s: the generated spans are current', (file) => {
    expect(read(file)).toBe(expected(file));
  });

  it('holds no colour literal', () => {
    for (const file of [...FILES, 'base.css', 'shadcn.css', 'animate.css']) {
      const code = read(file).replace(/\/\*[\s\S]*?\*\//g, '');
      expect(code, file).not.toMatch(/#[0-9a-fA-F]{3,8}\b|\b(?:rgba?|hsla?|hwb|lab|lch|oklab|oklch)\(/);
    }
  });
});

/** Evaluates a radius expression with the given scale values (in px). */
function evaluate(expression: string, scale: { control: number; surface: number; pill: number }): number {
  const text = expression
    .replace(/var\(--g-radius-control\)/g, String(scale.control))
    .replace(/var\(--g-radius-surface\)/g, String(scale.surface))
    .replace(/var\(--g-radius-pill\)/g, String(scale.pill))
    .replace(/([0-9])px\b/g, '$1')
    .replace(/\bcalc\(/g, '(')
    .replace(/\bmin\(/g, 'Math.min(');
  expect(text, expression).toMatch(/^[0-9.\s()*/+\-,Math.min]+$/);
  return Function(`"use strict"; return (${text});`)() as number;
}

/** The `--radius*` declarations of a stylesheet, later ones overriding earlier ones. */
function radii(...files: string[]): Map<string, string> {
  const map = new Map<string, string>();
  for (const file of files) {
    const code = read(file).replace(/\/\*[\s\S]*?\*\//g, '');
    for (const m of code.matchAll(/^\s*(--radius(?:-[a-z0-9-]+)?): ([^;]+);$/gm))
      map.set(m[1] as string, (m[2] as string).trim());
  }
  return map;
}

describe('the radius scale', () => {
  const defaults = { control: 6, surface: 8, pill: 9999 };

  it('reads 2, 4, 5, 6 | 8, 10, 12, 16 px with the default scale', () => {
    const r = radii('preset.css');
    const px = Object.fromEntries([...r].map(([k, v]) => [k, evaluate(v, defaults)]));
    expect(px).toMatchObject({
      '--radius-xs': 2,
      '--radius-sm': 4,
      '--radius-md': 5,
      '--radius-lg': 6,
      '--radius-xl': 8,
      '--radius-2xl': 10,
      '--radius-3xl': 12,
      '--radius-4xl': 16,
      '--radius-control': 6,
      '--radius-card': 8,
      '--radius-pill': 9999,
    });
  });

  it.each([['preset.css'], ['compat/tranibor.css']])(
    '%s: control 0 and surface 0 zero every radius but the pill',
    (file) => {
      const r = file === 'preset.css' ? radii('preset.css') : radii('preset.css', file);
      expect(r.size).toBeGreaterThan(10);
      for (const [name, expression] of r) {
        const value = evaluate(expression, { control: 0, surface: 0, pill: 9999 });
        expect(value, name).toBe(name === '--radius-pill' ? 9999 : 0);
      }
    },
  );

  it('tranibor manner: sm and the base are controls, md and up are surfaces, caps keep the former size', () => {
    const r = radii('preset.css', 'compat/tranibor.css');
    const px = (k: string): number => evaluate(r.get(k) as string, defaults);
    expect([px('--radius'), px('--radius-sm')]).toEqual([6, 6]);
    expect(
      ['--radius-md', '--radius-lg', '--radius-xl', '--radius-2xl', '--radius-3xl', '--radius-4xl'].map(px),
    ).toEqual([8, 8, 8, 8, 8, 8]);
    expect([px('--radius-panel'), px('--radius-nav-item'), px('--radius-tile')]).toEqual([14, 9, 7]);
  });

  it('is emitted inline: rounded-* reads --g-radius-* on the element', async () => {
    const css = await compiled(entry.preset, ['rounded-lg', 'rounded-xl', 'rounded-pill', 'rounded-2xl']);
    expect(css).toMatch(/\.rounded-lg \{\s*border-radius: var\(--g-radius-control\);/);
    expect(css).toMatch(/\.rounded-xl \{\s*border-radius: var\(--g-radius-surface\);/);
    expect(css).toMatch(/\.rounded-pill \{\s*border-radius: var\(--g-radius-pill\);/);
    expect(css).toMatch(/\.rounded-2xl \{\s*border-radius: calc\(var\(--g-radius-surface\) \* 1\.25\);/);
  });
});

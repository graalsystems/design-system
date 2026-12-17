// SPDX-License-Identifier: Apache-2.0
// (f) surfaces.css: the opt-in aurora, grain and offset card. Exported by the package, derived from roles only,
// not scoped by a theme nor by the night direction's switch, and every knob is a fallback, not a declaration.
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { describe, expect, it } from 'vitest';
import { compiled, packageRoot, read } from './helpers.js';

const require = createRequire(import.meta.url);
const source = read('surfaces.css');
const code = source.replace(/\/\*[\s\S]*?\*\//g, '');
const entry = '@import "tailwindcss";\n@import "./preset.css";\n@import "./surfaces.css";\n';

/** The body of the first rule whose selector is exactly `selector`, whitespace collapsed. */
function body(css: string, selector: string): string | undefined {
  const escaped = selector.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const match = new RegExp(`(?:^|[}\\s])${escaped}\\s*\\{([^{}]*)\\}`, 'm').exec(css);
  return match?.[1]?.replace(/\s+/g, ' ').trim();
}

describe('surfaces.css is a public entry point', () => {
  it('resolves as @graalsystems/tailwind/surfaces.css', () => {
    expect(require.resolve('@graalsystems/tailwind/surfaces.css')).toBe(`${packageRoot}surfaces.css`);
  });

  it('is in the published files', () => {
    const manifest = JSON.parse(readFileSync(`${packageRoot}package.json`, 'utf8')) as {
      exports: Record<string, string>;
      files: string[];
    };
    expect(manifest.exports['./surfaces.css']).toBe('./surfaces.css');
    expect(manifest.files).toContain('surfaces.css');
  });

  it('starts with the SPDX header', () => {
    expect(source.startsWith('/* SPDX-License-Identifier: Apache-2.0 */\n')).toBe(true);
  });
});

describe('the classes compile under Tailwind, in the components layer', () => {
  /** The components layer of the compiled entry (Tailwind nests its `@supports` fallbacks inside it). */
  const components = async (): Promise<string> =>
    /^@layer components \{\n[\s\S]*?\n\}$/m.exec(await compiled(entry))?.[0] ?? '';

  it('aurora, aurora-soft, grain and card-offset are generated without being scanned', async () => {
    const layer = await components();
    for (const selector of [
      '.aurora',
      '[data-mode="light"] .aurora',
      '.aurora-soft',
      '.grain',
      '.card-offset',
    ]) {
      const escaped = selector.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      expect(layer, selector).toMatch(new RegExp(`\\n\\s*${escaped} \\{`));
    }
    expect(layer).toMatch(/\.grain::?after \{/);
    expect(await compiled(entry)).toMatch(
      /@property --card-offset-shadow \{\s*syntax: "\*";\s*inherits: false;?\s*\}/,
    );
  });

  it('holds no colour literal, neither in the source nor in what Tailwind compiles from it', async () => {
    const layer = await components();
    expect(layer).toContain('color-mix(');
    for (const text of [code, layer]) {
      expect(text).not.toMatch(/\b(?:rgba?|hsla?|hwb|lab|lch|oklab|oklch)\(/);
      expect(text).not.toMatch(/#[0-9a-fA-F]{3,8}\b/);
    }
  });

  it('is scoped neither by a theme nor by the night direction switch', () => {
    expect(code).not.toContain('data-theme');
    expect(code).not.toContain('data-direction');
    expect(code).not.toContain('night-direction');
  });
});

describe('the knobs', () => {
  const tint = 'var(--g-surface-tint, var(--g-night-tint, var(--g-primary)))';

  it('the tint falls back to --g-night-tint, then to the accent', () => {
    expect(code).not.toMatch(/var\(--g-night-tint, var\(--g-primary\)\)(?!\))/);
    expect(body(code, '.aurora')).toContain(`${tint} calc(34%`);
    expect(body(code, '.card-offset')).toContain(`color-mix(in oklch, ${tint} 45%, transparent)`);
  });

  it('every aurora stop is multiplied by --aurora-scale (default 1); .aurora-soft sets 0.4', () => {
    const aurora = body(code, '.aurora') ?? '';
    const stops = [...aurora.matchAll(/calc\(((?:[^()]|\([^()]*\))*)\)/g)].map((m) => m[1]);
    expect(stops).toEqual([
      '40% * var(--aurora-strength) * var(--aurora-scale, 1)',
      '30% * var(--aurora-strength) * var(--aurora-scale, 1)',
      '34% * var(--aurora-strength) * var(--aurora-scale, 1)',
    ]);
    expect(body(code, '.aurora-soft')).toBe('--aurora-scale: 0.4;');
    expect(body(code, '[data-mode="light"] .aurora')).toBe('--aurora-strength: 0.4;');
  });

  it('the offset shadow is a custom property read by box-shadow, its distance a variable (default 6px)', () => {
    expect(body(code, '.card-offset')).toBe(
      `--card-offset-shadow: var(--card-offset-distance, 6px) var(--card-offset-distance, 6px) 0 0 ` +
        `color-mix(in oklch, ${tint} 45%, transparent); box-shadow: var(--card-offset-shadow);`,
    );
  });

  it('the defaults are fallbacks: no knob is declared, only .aurora-soft sets the scale', () => {
    expect(code).not.toMatch(/--g-surface-tint\s*:/);
    expect(code).not.toMatch(/--card-offset-distance\s*:/);
    expect([...code.matchAll(/--aurora-scale\s*:/g)]).toHaveLength(1);
  });
});

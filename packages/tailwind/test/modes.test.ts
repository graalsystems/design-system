// SPDX-License-Identifier: Apache-2.0
// (c) The compatibility aliases are declared on `[data-mode]` (and `[data-theme]`), not only on `:root`, so
// a nested mode island re-resolves them.
import { describe, expect, it } from 'vitest';
import { compiled, entry, roles } from './helpers.js';

/** The declarations of every rule whose selector list contains `[data-mode]`. */
function modeDeclarations(css: string): string[] {
  const out: string[] = [];
  for (const rule of css.matchAll(/^\s*([^{}@]*\[data-mode\][^{}]*)\{([^{}]*)\}/gm)) out.push(rule[2] ?? '');
  return out;
}

describe('aliases follow a nested mode', () => {
  it('compat/lacydon redeclares every former --color-* name on :root, [data-mode] and [data-theme]', async () => {
    const css = await compiled(entry.lacydon);
    const rules = [...css.matchAll(/^\s*(:root,\s*\[data-mode\],\s*\[data-theme\])\s*\{([^{}]*)\}/gm)].map(
      (m) => m[2] ?? '',
    );
    const body = rules.join('\n');
    for (const [name, role] of Object.entries(roles.legacy.lacydon)) {
      expect(body, `--color-${name}`).toContain(`--color-${name}: var(--g-${role});`);
    }
  });

  it('compat/tranibor redeclares every --tranibor-* alias on :root, [data-mode] and [data-theme]', async () => {
    const css = await compiled(entry.tranibor);
    const body = modeDeclarations(css).join('\n');
    for (const [name, role] of Object.entries(roles.legacy.tranibor)) {
      expect(body, `--tranibor-${name}`).toContain(`--tranibor-${name}: var(--g-${role});`);
    }
    for (const alias of [
      'font-sans',
      'font-mono',
      'font-title',
      'font-title-weight',
      'easing',
      'leading-body',
    ]) {
      expect(body, alias).toContain(`--tranibor-${alias}:`);
    }
  });

  it('the preset sets the shadcn base radius on every mode and theme element', async () => {
    const css = await compiled(entry.preset);
    expect(modeDeclarations(css).join('\n')).toContain('--radius: var(--g-radius-control);');
  });

  it('colour utilities read --g-* on the element itself (inline), never a :root-level --color-*', async () => {
    const css = await compiled(entry.preset, ['bg-card', 'text-primary-text', 'border-border']);
    expect(css).toMatch(/\.bg-card \{\s*background-color: var\(--g-surface-1\);/);
    expect(css).not.toMatch(/background-color: var\(--color-/);
  });
});

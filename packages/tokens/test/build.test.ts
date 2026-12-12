// SPDX-License-Identifier: Apache-2.0
// The generated files: tokens.css, defaults.json, derivations.json, the role list, and (when dist/ has
// been built) the built files themselves.
import { existsSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { duration, easeOut, panelSpring, popSpring } from '../src/motion.js';
import { parseColor } from '../src/color/index.js';
import {
  buildCssValues,
  buildDefaults,
  buildDerivations,
  buildRolesList,
  buildTokensCss,
  dtcgLeaves,
  scaleValues,
} from '../src/generate.js';
import { DEFAULT_MODE, MODES } from '../src/modes.js';
import { OVERRIDABLE_ROLES, ROLES } from '../src/roles-list.js';
import * as entry from '../src/index.js';
import { roles, sources } from './helpers/model.js';

const css = buildTokensCss(sources, '0.0.0');
const blocks = {
  dark: /:root,\n\[data-mode="dark"\] \{\n([\s\S]*?)\n\}/.exec(css)?.[1] ?? '',
  light: /\n\[data-mode="light"\] \{\n([\s\S]*?)\n\}/.exec(css)?.[1] ?? '',
  scales: /\n:root \{\n([\s\S]*?)\n\}/.exec(css)?.[1] ?? '',
};
const declarations = (block: string): Map<string, string> =>
  new Map([...block.matchAll(/^ {2}(--[a-z0-9-]+): (.+);$/gm)].map((m) => [m[1] as string, m[2] as string]));

describe('tokens.css', () => {
  it('starts with the licence header and has the three blocks in order', () => {
    expect(css.startsWith('/* SPDX-License-Identifier: Apache-2.0 */')).toBe(true);
    const order = [':root,\n[data-mode="dark"] {', '\n:root {', '[data-mode="light"] {'].map((s) =>
      css.indexOf(s),
    );
    expect(order.every((i) => i > 0)).toBe(true);
    expect([...order].sort((a, b) => a - b)).toEqual(order);
  });

  it('declares color-scheme and every role (106) in each mode block, all under --g-', () => {
    for (const mode of MODES) {
      const block = blocks[mode];
      expect(block.startsWith(`  color-scheme: ${mode};`), mode).toBe(true);
      const names = [...declarations(block).keys()];
      expect(names).toEqual(roles.roles.map((role) => `--g-${role.name}`));
    }
    expect(css).not.toContain('--color-');
  });

  it('keeps derived roles as var() / color-mix(in oklab, ...) and literals as oklch()', () => {
    for (const mode of MODES) {
      const decls = declarations(blocks[mode]);
      for (const role of roles.roles) {
        const value = decls.get(`--g-${role.name}`) as string;
        if (role.derivation?.[mode]) {
          expect(value, `${mode} ${role.name}`).toMatch(/^(var\(--g-[a-z0-9-]+\)|color-mix\(in oklab,.+\))$/);
        } else {
          expect(value, `${mode} ${role.name}`).toMatch(/^oklch\(/);
          expect(() => parseColor(value)).not.toThrow();
        }
      }
    }
    expect(declarations(blocks.dark).get('--g-primary-subtle')).toBe(
      'color-mix(in oklab,var(--g-primary) 20%,var(--g-background))',
    );
    expect(declarations(blocks.light).get('--g-primary-subtle')).toBe(
      'color-mix(in oklab,var(--g-primary) 10%,var(--g-background))',
    );
    expect(declarations(blocks.dark).get('--g-ring')).toBe('var(--g-primary-text)');
    expect(declarations(blocks.light).get('--g-ring')).toBe('var(--g-primary)');
    expect(declarations(blocks.light).get('--g-scroll-hint')).toBe(
      'color-mix(in oklab,var(--g-foreground) 14%,transparent)',
    );
  });

  it('only references roles that are declared in the same block', () => {
    for (const mode of MODES) {
      const decls = declarations(blocks[mode]);
      for (const [name, value] of decls) {
        for (const ref of value.matchAll(/var\((--g-[a-z0-9-]+)\)/g)) {
          expect(decls.has(ref[1] as string), `${mode} ${name} -> ${ref[1]}`).toBe(true);
        }
      }
    }
  });

  it('puts the scales in :root only, with the defaults of roles.json', () => {
    const decls = declarations(blocks.scales);
    expect(decls.size).toBe(roles.scales.length);
    for (const scale of roles.scales) expect(decls.get(scale.css), scale.name).toBe(scale.default);
    expect(declarations(blocks.dark).has('--g-radius-control')).toBe(false);
    expect(declarations(blocks.light).has('--g-radius-control')).toBe(false);
  });
});

describe('defaults.json', () => {
  const defaults = buildDefaults(sources);

  it('has the 101 overridable roles, as lower-case #rrggbb, in both modes', () => {
    const overridable = roles.roles.filter((role) => role.overridable).map((role) => role.name);
    expect(overridable).toHaveLength(101);
    for (const mode of MODES) {
      expect(Object.keys(defaults[mode])).toEqual(overridable);
      for (const [role, value] of Object.entries(defaults[mode]))
        expect(value, role).toMatch(/^#[0-9a-f]{6}$/);
    }
    expect(defaults.schema_version).toBe(1);
  });

  it('evaluates the derived roles (not left empty or equal to their operand by accident)', () => {
    expect(defaults.dark.popover).toBe(defaults.dark['surface-2']);
    expect(defaults.light.popover).toBe(defaults.light['surface-1']);
    expect(defaults.dark.ring).toBe(defaults.dark['primary-text']);
    expect(defaults.light.ring).toBe(defaults.light.primary);
    expect(defaults.dark['neutral-subtle']).toBe(defaults.dark['surface-2']);
    expect(defaults.dark['primary-subtle']).not.toBe(defaults.dark.primary);
    expect(defaults.dark['primary-hover']).not.toBe(defaults.dark.primary);
    expect(defaults.dark.primary).toBe('#665edf');
  });
});

describe('derivations.json', () => {
  it('is the formulas of roles.json per mode and nothing else', () => {
    const derivations = buildDerivations(roles);
    expect(derivations.schema_version).toBe(1);
    for (const mode of MODES) {
      const expected = Object.fromEntries(
        roles.roles
          .filter((role) => role.derivation?.[mode])
          .map((role) => [role.name, role.derivation?.[mode]]),
      );
      expect(derivations[mode]).toEqual(expected);
    }
    // The roles the contract lists as derived in dark mode: refs, 14/20/35/40 % mixes, hover, scroll-hint.
    expect(derivations.dark['primary-hover']).toEqual({ mix: ['primary', '#000'], p: 0.85 });
    expect(derivations.light['agent-foreground']).toBeUndefined();
  });
});

describe('token files', () => {
  it('are DTCG colour tokens with strict oklch() values, one per role and mode', () => {
    for (const mode of MODES) {
      for (const [name, value] of dtcgLeaves(sources[mode])) {
        expect(value, `${mode} ${name}`).toMatch(
          /^oklch\(\d(\.\d+)? \d(\.\d+)? \d{1,3}(\.\d+)?( \/ \d(\.\d+)?)?\)$/,
        );
      }
    }
    const raw = JSON.stringify(sources.dark);
    expect(raw.match(/"\$type":"color"/g)).toHaveLength(dtcgLeaves(sources.dark).size);
  });

  it('scales.json carries exactly the scales of roles.json, with their defaults', () => {
    const values = scaleValues(roles, sources.scales);
    expect([...values.keys()]).toEqual(roles.scales.map((scale) => scale.name));
    for (const scale of roles.scales) expect(values.get(scale.name), scale.name).toBe(scale.default);
  });
});

describe('css-values.json', () => {
  it('holds, per mode and for every role, the value tokens.css declares', () => {
    const values = buildCssValues(sources);
    for (const mode of MODES) {
      expect(Object.keys(values[mode])).toEqual(roles.roles.map((role) => role.name));
      const block = css.split(mode === 'dark' ? ':root,\n[data-mode="dark"] {' : '[data-mode="light"] {')[1];
      const body = (block as string).slice(0, (block as string).indexOf('\n}'));
      for (const [name, value] of Object.entries(values[mode])) {
        expect(body, `${mode} ${name}`).toContain(`\n  --g-${name}: ${value};`);
      }
    }
  });
});

describe('the package entry', () => {
  it('exports the role lists, in sync with roles.json (run the build to refresh src/roles-list.ts)', () => {
    expect(readFileSync(new URL('../src/roles-list.ts', import.meta.url), 'utf8')).toBe(
      buildRolesList(roles),
    );
    expect(ROLES).toHaveLength(106);
    expect(OVERRIDABLE_ROLES).toHaveLength(101);
    expect(ROLES).toContain('cat-8-line');
    expect(OVERRIDABLE_ROLES).not.toContain('overlay');
    expect(entry.ROLES).toBe(ROLES);
  });

  it('exports the modes, the dark default and the motion constants of the former console', () => {
    expect(entry.MODES).toEqual(['dark', 'light']);
    expect(DEFAULT_MODE).toBe('dark');
    expect(duration).toEqual({ fast: 0.12, base: 0.15, slow: 0.18 });
    expect(easeOut).toEqual([0.22, 1, 0.36, 1]);
    expect(panelSpring).toEqual({ type: 'spring', stiffness: 420, damping: 40, mass: 0.9 });
    expect(popSpring).toEqual({ type: 'spring', stiffness: 520, damping: 38, mass: 0.7 });
    expect(entry.duration).toBe(duration);
  });
});

describe.skipIf(!existsSync(new URL('../dist/tokens.css', import.meta.url)))('dist/ (after a build)', () => {
  const dist = (name: string): string => readFileSync(new URL(`../dist/${name}`, import.meta.url), 'utf8');
  const version = (
    JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8')) as { version: string }
  ).version;

  it('holds the files this test suite generates', () => {
    expect(dist('tokens.css')).toBe(buildTokensCss(sources, version));
    expect(JSON.parse(dist('defaults.json'))).toEqual(buildDefaults(sources));
    expect(JSON.parse(dist('derivations.json'))).toEqual(buildDerivations(roles));
    expect(JSON.parse(dist('css-values.json'))).toEqual(buildCssValues(sources));
    expect(dist('roles.json')).toBe(readFileSync(new URL('../src/roles.json', import.meta.url), 'utf8'));
  });

  it('has the entry points of the exports map', () => {
    for (const file of ['index.js', 'index.d.ts', 'color/index.js', 'color/index.d.ts']) {
      expect(existsSync(new URL(`../dist/${file}`, import.meta.url)), file).toBe(true);
    }
    expect(dist('roles-list.d.ts')).toContain('"cat-1"');
  });
});

// SPDX-License-Identifier: Apache-2.0
import { describe, expect, it } from 'vitest';
import type { Oklch } from './color/index.js';
import { formatOklch, formulaToCss, percent, evaluateRoles, toHexColor, type RoleShape } from './derive.js';

const ROLES: RoleShape[] = [
  { name: 'background' },
  { name: 'primary' },
  {
    name: 'primary-subtle',
    derivation: {
      dark: { mix: ['primary', 'background'], p: 0.2 },
      light: { mix: ['primary', 'background'], p: 0.1 },
    },
  },
  { name: 'ring', derivation: { dark: { ref: 'primary-subtle' }, light: { ref: 'primary' } } },
  { name: 'primary-hover', derivation: { dark: { mix: ['primary', '#000'], p: 0.85 } } },
  { name: 'veil', derivation: { dark: { mix: ['primary', 'transparent'], p: 0.14 } } },
];
const LITERALS = { background: '#101010', primary: '#4060ff' };

const hex = (map: Map<string, Oklch>, role: string): string => toHexColor(map.get(role) as Oklch);

describe('evaluateRoles', () => {
  it('evaluates refs and mixes per mode', () => {
    const dark = evaluateRoles(ROLES.slice(0, 4), LITERALS, 'dark');
    const light = evaluateRoles(ROLES.slice(0, 4), LITERALS, 'light');
    expect(dark.get('ring')).toEqual(dark.get('primary-subtle'));
    expect(light.get('ring')).toEqual(light.get('primary'));
    // 20 % of the primary over the background in dark mode, 10 % in light mode.
    expect(dark.get('primary-subtle')?.l).toBeCloseTo(
      0.2 * (dark.get('primary')?.l ?? 0) + 0.8 * (dark.get('background')?.l ?? 0),
      10,
    );
    expect(light.get('primary-subtle')?.l).toBeCloseTo(
      0.1 * (light.get('primary')?.l ?? 0) + 0.9 * (light.get('background')?.l ?? 0),
      10,
    );
  });

  it('mixes with a hex operand and with transparent', () => {
    const colors = evaluateRoles(
      ROLES.filter((r) => r.name !== 'ring'),
      LITERALS,
      'dark',
    );
    const primary = colors.get('primary');
    const hover = colors.get('primary-hover');
    expect(hover?.l).toBeCloseTo(0.85 * (primary?.l ?? 0), 10);
    expect(colors.get('veil')?.alpha).toBeCloseTo(0.14, 12);
  });

  it('an override replaces the formula and recomputes the dependents', () => {
    const base = evaluateRoles(ROLES.slice(0, 4), LITERALS, 'dark');
    const overridden = evaluateRoles(ROLES.slice(0, 4), { ...LITERALS, primary: '#ff0000' }, 'dark');
    expect(hex(overridden, 'primary-subtle')).not.toBe(hex(base, 'primary-subtle'));
    expect(hex(overridden, 'ring')).toBe(hex(overridden, 'primary-subtle'));
    const literal = evaluateRoles(ROLES.slice(0, 4), { ...LITERALS, 'primary-subtle': '#123456' }, 'dark');
    expect(hex(literal, 'primary-subtle')).toBe('#123456');
    expect(hex(literal, 'ring')).toBe('#123456');
  });

  it('refuses a cycle, an unknown role and a role without value', () => {
    expect(() =>
      evaluateRoles(
        [
          { name: 'a', derivation: { dark: { ref: 'b' } } },
          { name: 'b', derivation: { dark: { ref: 'a' } } },
        ],
        {},
        'dark',
      ),
    ).toThrow(/cycle: a > b > a/i);
    expect(() => evaluateRoles([{ name: 'a', derivation: { dark: { ref: 'ghost' } } }], {}, 'dark')).toThrow(
      /Unknown role/,
    );
    expect(() => evaluateRoles([{ name: 'a' }], {}, 'light')).toThrow(/no value/);
    expect(() => evaluateRoles([{ name: 'a', derivation: { dark: { ref: 'a' } } }], {}, 'dark')).toThrow(
      /cycle/i,
    );
  });
});

describe('CSS spelling', () => {
  it('writes refs as var() and mixes as compact color-mix(in oklab, ...)', () => {
    expect(formulaToCss({ ref: 'surface-2' })).toBe('var(--g-surface-2)');
    expect(formulaToCss({ mix: ['primary', 'background'], p: 0.14 })).toBe(
      'color-mix(in oklab,var(--g-primary) 14%,var(--g-background))',
    );
    expect(formulaToCss({ mix: ['primary', '#000'], p: 0.85 })).toBe(
      'color-mix(in oklab,var(--g-primary) 85%,#000)',
    );
    expect(formulaToCss({ mix: ['foreground', 'transparent'], p: 0.14 })).toBe(
      'color-mix(in oklab,var(--g-foreground) 14%,transparent)',
    );
  });

  it('writes percentages without float noise or trailing zeros', () => {
    expect(percent(0.14)).toBe('14');
    expect(percent(0.35)).toBe('35');
    expect(percent(0.07)).toBe('7');
    expect(percent(0.855)).toBe('85.5');
    expect(percent(1)).toBe('100');
  });

  it('serialises oklch() with four decimals, and the alpha only when not opaque', () => {
    expect(formatOklch({ l: 0.123456, c: 0.1, h: 285.8, alpha: 1 })).toBe('oklch(0.1235 0.1 285.8)');
    expect(formatOklch({ l: 1, c: 0, h: 0, alpha: 0.04 })).toBe('oklch(1 0 0 / 0.04)');
  });
});

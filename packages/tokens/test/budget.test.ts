// SPDX-License-Identifier: Apache-2.0
// Evaluates the whole contrast budget (packages/theme/budget.json, read-only, docs/contract.md section 9)
// against the default graal values, in both modes. This is a reference evaluator written for the tests of
// this package; the product evaluator lives in @graalsystems/theme. Failing rules, if any, are listed in
// KNOWN_FAILURES so that a new regression still turns the suite red.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import {
  contrastRatio,
  deltaE,
  oklchToSrgb,
  parseColor,
  relativeLuminance,
  toHex,
  VISIONS,
  type Oklch,
  type Rgb,
  type Vision,
} from '../src/color/index.js';
import { evaluateMode, literalsFor } from '../src/generate.js';
import { MODES, type Mode } from '../src/modes.js';
import { evaluateOver, sources } from './helpers/model.js';

interface Rule {
  id: string;
  kind: 'contrast' | 'luminance-order' | 'gamut' | 'cvd';
  fg?: string | string[];
  bg?: string | string[];
  hues?: string;
  over?: string[];
  min?: number;
  max?: number;
  darker?: string;
  than?: string;
  roles?: string;
  visions?: Vision[];
  min_delta_e?: number;
}
interface Budget {
  groups: Record<string, string[]>;
  rules: Rule[];
}

const budget = JSON.parse(
  readFileSync(new URL('../../theme/budget.json', import.meta.url), 'utf8'),
) as Budget;

/** Expands a role, a list or a `@group` into role names. */
const expand = (value: string | string[] | undefined): string[] =>
  (Array.isArray(value) ? value : value === undefined ? [] : [value]).flatMap((item) => {
    if (!item.startsWith('@')) return [item];
    const group = budget.groups[item.slice(1)];
    if (!group) throw new Error(`Unknown group ${item}`);
    return group;
  });

const rgbOf = (colors: Map<string, Oklch>, role: string): Rgb => {
  const color = colors.get(role);
  if (!color) throw new Error(`Unknown role ${role} in the budget`);
  return oklchToSrgb(color);
};

/** The failures of the budget on the default values of `mode`, as `rule | fg on bg | ratio` lines. */
function failuresFor(
  mode: Mode,
  overrides: Record<string, string> = {},
): { failures: string[]; checks: number } {
  const colors = evaluateMode(sources, mode, overrides);
  const failures: string[] = [];
  let checks = 0;
  for (const rule of budget.rules) {
    if (rule.kind === 'contrast') {
      const hues = rule.hues ? expand(rule.hues) : [undefined];
      for (const hue of hues) {
        const sub = (name: string): string => (hue ? name.replaceAll('{hue}', hue) : name);
        const fgs = expand(rule.fg).map(sub);
        const bgs = expand(rule.bg).map(sub);
        for (const fg of fgs) {
          for (const bg of bgs) {
            for (const base of rule.over ?? [undefined]) {
              const bgColors = base ? evaluateOver(mode, base, overrides) : colors;
              checks += 1;
              const ratio = contrastRatio(rgbOf(colors, fg), rgbOf(bgColors, bg));
              if (
                (rule.min !== undefined && ratio < rule.min) ||
                (rule.max !== undefined && ratio > rule.max)
              ) {
                const bound = rule.min !== undefined ? `min ${rule.min}` : `max ${rule.max}`;
                failures.push(
                  `${rule.id} | ${fg} on ${bg}${base ? ` (over ${base})` : ''} | ${ratio.toFixed(2)} (${bound})`,
                );
              }
            }
          }
        }
      }
    } else if (rule.kind === 'luminance-order') {
      checks += 1;
      const darker = relativeLuminance(rgbOf(colors, rule.darker as string));
      const than = relativeLuminance(rgbOf(colors, rule.than as string));
      if (!(darker < than)) failures.push(`${rule.id} | ${rule.darker} not darker than ${rule.than}`);
    } else if (rule.kind === 'cvd') {
      const series = expand(rule.roles);
      for (const vision of (rule.visions ?? VISIONS) as Vision[]) {
        for (let i = 0; i < series.length; i++) {
          for (let j = i + 1; j < series.length; j++) {
            checks += 1;
            const delta = deltaE(
              rgbOf(colors, series[i] as string),
              rgbOf(colors, series[j] as string),
              vision,
            );
            if (delta < (rule.min_delta_e as number)) {
              failures.push(`${rule.id} | ${series[i]} / ${series[j]} (${vision}) | ${delta.toFixed(1)}`);
            }
          }
        }
      }
    }
    // `gamut` rules apply to overrides only: the defaults carry none (the gamut test of parity.test.ts
    // covers the defaults themselves).
  }
  return { failures, checks };
}

/** Rules that the default values fail today, per mode (reported to the contract owner, not hidden). */
const KNOWN_FAILURES: Record<Mode, string[]> = { dark: [], light: [] };

describe('budget.json on the default graal values', () => {
  it('has the rule kinds this evaluator knows', () => {
    expect(new Set(budget.rules.map((rule) => rule.kind))).toEqual(
      new Set(['contrast', 'luminance-order', 'gamut', 'cvd']),
    );
  });

  it.each(MODES)('%s: fails exactly the known rules', (mode) => {
    expect(failuresFor(mode).failures).toEqual(KNOWN_FAILURES[mode]);
  });

  it.each(MODES)('%s: fails exactly the known rules when the literals are rounded to hex first', (mode) => {
    // How a theme resolved from defaults.json sees them: hex literals, derived roles re-evaluated.
    const hexLiterals = Object.fromEntries(
      Object.entries(literalsFor(sources.roles, sources[mode], mode)).map(([role, value]) => [
        role,
        value.includes('/') ? value : toHex(oklchToSrgb(parseColor(value))),
      ]),
    );
    expect(failuresFor(mode, hexLiterals).failures).toEqual(KNOWN_FAILURES[mode]);
  });

  it.each(MODES)('%s: evaluates every rule (more than 200 pairs, not a vacuous pass)', (mode) => {
    expect(failuresFor(mode).checks).toBeGreaterThan(200);
  });

  it('flags a violation when a value is degraded (the evaluator is not vacuous)', () => {
    const dim = failuresFor('dark', { foreground: '#303030', 'cat-3-text': '#202020', 'chart-2': '#ffff00' });
    expect(dim.failures.some((line) => line.startsWith('ink.min'))).toBe(true);
    expect(dim.failures.some((line) => line.startsWith('identity.text-on-surface | cat-3-text'))).toBe(true);
    expect(dim.failures.some((line) => line.startsWith('cvd.series'))).toBe(true);
    const light = failuresFor('light', { background: '#101010' });
    expect(light.failures.some((line) => line.startsWith('sidebar.darker'))).toBe(true);
  });
});

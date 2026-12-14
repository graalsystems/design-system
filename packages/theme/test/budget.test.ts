// SPDX-License-Identifier: Apache-2.0
import { describe, expect, it } from 'vitest';
import type { Budget, ResolvedTheme } from '../src/api.js';
import { hasErrors } from '../src/api.js';
import { buildConformance } from '../src/conformance.js';
import { effectiveTokens } from '../src/effective.js';
import { resolve } from '../src/resolve.js';
import { bundledBudget, validate } from '../src/validate.js';
import { readJson } from './helpers.js';

const base = (dark: Record<string, string> = {}, light: Record<string, string> = {}): ResolvedTheme =>
  ({
    schema_version: 1,
    id: 'case',
    product_name: 'Case',
    default_mode: 'dark',
    tokens: { dark, light },
  }) as ResolvedTheme;

const idsOf = (theme: ResolvedTheme, strict = false): string[] =>
  [...new Set(validate(theme, { strict }).map((item) => item.id))].sort();

describe('the contrast budget', () => {
  it('the default graal theme passes every rule, in both modes', () => {
    expect(validate(base())).toEqual([]);
  });

  it('is the frozen budget.json', () => {
    expect(bundledBudget).toEqual(readJson<Budget>('../budget.json'));
  });

  const rules = bundledBudget.rules.map((rule) => rule.id);

  it('every rule family has a failing theme in the conformance cases', () => {
    const { verdicts } = buildConformance();
    const covered = new Set(Object.values(verdicts).flat());
    const missing = rules.filter((id) => !covered.has(`budget.${id}`));
    expect(missing).toEqual([]);
  });

  // One theme per rule that fails THAT rule (the cases of the conformance suite are the single source).
  const cases = buildConformance();
  it.each(rules)('rule %s: a theme that breaks it is refused', (id) => {
    const failing = cases.cases.filter(
      (item) => item.op === 'resolve' && cases.verdicts[item.name]?.includes(`budget.${id}`),
    );
    expect(failing.length).toBeGreaterThan(0);
  });

  it('a violation is reported once per rule and mode, at tokens.<mode>', () => {
    const violations = validate(base({ foreground: '#3a3c42' }));
    const ink = violations.filter((item) => item.id === 'budget.ink.min');
    expect(ink).toHaveLength(1);
    expect(ink[0]?.path).toBe('tokens.dark');
    expect(ink[0]?.severity).toBe('error');
    expect(ink[0]?.message).toMatch(
      /foreground on .* is \d+\.\d\d:1, at least 7:1 is required \[dark mode\]/,
    );
  });

  it('evaluates the light mode on its own', () => {
    expect(idsOf(base({}, { foreground: '#bbbbbb' }))).toContain('budget.ink.min');
    expect(validate(base({}, { foreground: '#bbbbbb' })).every((item) => item.path === 'tokens.light')).toBe(
      true,
    );
  });

  it('applies the ceiling and the floors of D-1 and D-2', () => {
    expect(idsOf(base({ foreground: '#ffffff' }))).toEqual(['budget.ink.max']);
    expect(idsOf(base({ border: '#0d0e11' }))).toEqual(['budget.hairline.border']);
    expect(idsOf(base({ 'subtle-foreground': '#2a2c31' }))).toEqual(['budget.placeholder.min']);
  });

  it('re-evaluates a derived role when its source is overridden (primary-hover follows primary)', () => {
    // Black text on a mid grey passes on the fill and fails on the darker hover mix.
    expect(idsOf(base({ primary: '#777777', 'primary-foreground': '#000000' }))).toEqual([
      'budget.solid.primary-hover',
    ]);
  });

  it('measures a tinted badge over the surfaces, not over the page only (over)', () => {
    const ids = idsOf(base({ 'success-subtle': '#2a9d72' }));
    expect(ids).toContain('budget.status.dot-on-subtle');
  });

  it('an overridden derived role is used as is (no formula)', () => {
    const tokens = effectiveTokens(base({ 'primary-subtle': '#808080' }), 'dark');
    expect(tokens['primary-subtle']).toBe('#808080');
  });

  it('gamut: an oklch() override outside sRGB is refused at the token path, inside is accepted', () => {
    const out = validate(base({ 'ansi-green': 'oklch(0.7 0.4 150)' }));
    expect(out.map((item) => `${item.id} ${item.path}`)).toContain(
      'budget.gamut.srgb tokens.dark.ansi-green',
    );
    expect(idsOf(base({ 'cat-5': 'oklch(0.7 0.1 150)' }))).toEqual([]);
  });

  it('sidebar must be darker than the page', () => {
    expect(idsOf(base({ sidebar: '#2a2d33' }))).toContain('budget.sidebar.darker');
  });

  it('cvd: a warning, an error with strict, not evaluated without a chart token', () => {
    const series = {
      'chart-1': '#4d8dff',
      'chart-2': '#4e8dff',
      'chart-3': '#4d8eff',
      'chart-4': '#4e8eff',
      'chart-5': '#4f8dff',
    };
    const warned = validate(base(series));
    expect(warned.map((item) => `${item.id} ${item.severity}`)).toEqual(['budget.cvd.series warning']);
    expect(hasErrors(warned)).toBe(false);
    expect(hasErrors(validate(base(series), { strict: true }))).toBe(true);
    expect(validate(base({ foreground: '#edeef1' }))).toEqual([]);
  });

  it('a single chart token is enough to run the colour-vision rule, and a distinct palette passes', () => {
    expect(validate(base({ 'chart-1': '#c5f23e' }))).toEqual([]);
  });

  it('the resolve of a theme reports the budget too, and strict reaches the warnings of every step', () => {
    const legacy = {
      id: 'old',
      product_name: 'Old',
      default_mode: 'dark',
      tokens: { dark: { ink: '#EDEEF1' }, light: {} },
    };
    const loose = resolve([{ theme: legacy as never }]);
    expect(loose.violations.map((item) => item.severity)).toEqual(['warning']);
    const strict = resolve([{ theme: legacy as never }], { validate: { strict: true } });
    expect(strict.violations.map((item) => item.severity)).toEqual(['error']);
  });

  it('refuses a budget that names a role that does not exist', () => {
    const wrong: Budget = {
      schema_version: 1,
      decisions: {},
      groups: {},
      rules: [{ id: 'x', kind: 'contrast', what: 'x', fg: 'nope', bg: 'background', min: 1 }],
    };
    expect(() => validate(base(), { budget: wrong })).toThrow(/unknown role/);
  });
});

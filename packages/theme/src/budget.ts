// SPDX-License-Identifier: Apache-2.0
/**
 * Evaluation of budget.json (docs/contract.md section 9) on the EFFECTIVE tokens of a resolved theme,
 * per mode. The Python implementation reads the same file and must reach the same verdict.
 */
import {
  contrastRatio,
  deltaE,
  isInSrgbGamut,
  parseColor,
  relativeLuminance,
  type Rgb,
  type Vision,
} from '@graalsystems/tokens/color';
import type { Budget, BudgetRule, ContrastRule, Mode, ResolvedTheme, Violation } from './api.js';
import { effectiveHex, hexToRgb, usableOverrides } from './effective.js';
import { isPlainObject, MODE_LIST } from './model.js';
import { violation } from './violations.js';

/** Expands a role, a list or a `@group` into role names. */
function expand(budget: Budget, value: string | readonly string[] | undefined): string[] {
  const items: readonly string[] = Array.isArray(value)
    ? value
    : value === undefined
      ? []
      : [value as string];
  return items.flatMap((item) => {
    if (!item.startsWith('@')) return [item];
    const group = budget.groups[item.slice(1)];
    if (!group) throw new Error(`Unknown budget group ${item}`);
    return group;
  });
}

interface Failure {
  text: string;
  /** How far past the bound (always >= 0), to report the worst pair. */
  gap: number;
}

type Colours = Readonly<Record<string, string>>;

/** The violations of the budget for one resolved theme (both modes). Throws on a budget that names an unknown role. */
export function evaluateBudget(theme: ResolvedTheme, budget: Budget): Violation[] {
  return MODE_LIST.flatMap((mode) => evaluateOneMode(theme, budget, mode));
}

function evaluateOneMode(theme: ResolvedTheme, budget: Budget, mode: Mode): Violation[] {
  const raw: unknown = isPlainObject(theme.tokens) ? theme.tokens[mode] : undefined;
  const overrides = usableOverrides(raw);
  const colours: Colours = effectiveHex(overrides, mode);
  const rgbOf = (map: Colours, role: string): Rgb => {
    const colour = map[role];
    if (colour === undefined) throw new Error(`The budget names an unknown role: ${role}`);
    return hexToRgb(colour);
  };
  const overCache = new Map<string, Colours>();
  const over = (base: string): Colours => {
    let cached = overCache.get(base);
    if (!cached) {
      cached = effectiveHex({ ...overrides, background: colours[base] as string }, mode);
      overCache.set(base, cached);
    }
    return cached;
  };

  const out: Violation[] = [];
  const report = (rule: BudgetRule, failures: Failure[]): void => {
    if (failures.length === 0) return;
    const worst = failures.reduce((a, b) => (b.gap > a.gap ? b : a));
    const more = failures.length > 1 ? ` (${failures.length} failing pairs, the worst is shown)` : '';
    out.push(
      violation(
        `budget.${rule.id}`,
        `tokens.${mode}`,
        `${worst.text} [${mode} mode]${more}`,
        rule.severity ?? 'error',
      ),
    );
  };

  for (const rule of budget.rules) {
    if (rule.kind === 'contrast') {
      report(rule, contrastFailures(budget, rule, rgbOf, over, colours));
    } else if (rule.kind === 'luminance-order') {
      const darker = relativeLuminance(rgbOf(colours, rule.darker));
      const than = relativeLuminance(rgbOf(colours, rule.than));
      if (!(darker < than)) {
        report(rule, [{ text: `${rule.darker} is not darker than ${rule.than}`, gap: than - darker }]);
      }
    } else if (rule.kind === 'gamut') {
      for (const [role, value] of Object.entries(isPlainObject(raw) ? raw : {})) {
        if (typeof value !== 'string' || !value.startsWith('oklch(') || !(role in overrides)) continue;
        if (!isInSrgbGamut(parseColor(value), rule.epsilon)) {
          out.push(
            violation(
              `budget.${rule.id}`,
              `tokens.${mode}.${role}`,
              `${role} (${value}) is outside the sRGB gamut`,
              rule.severity ?? 'error',
            ),
          );
        }
      }
    } else {
      const series = expand(budget, rule.roles);
      if (!series.some((role) => role in overrides)) continue;
      const failures: Failure[] = [];
      for (const vision of rule.visions as Vision[]) {
        for (let i = 0; i < series.length; i++) {
          for (let j = i + 1; j < series.length; j++) {
            const delta = deltaE(
              rgbOf(colours, series[i] as string),
              rgbOf(colours, series[j] as string),
              vision,
            );
            if (delta < rule.min_delta_e) {
              failures.push({
                text: `${series[i]} and ${series[j]} are ${delta.toFixed(1)} apart (${vision}), at least ${rule.min_delta_e} is required`,
                gap: rule.min_delta_e - delta,
              });
            }
          }
        }
      }
      report(rule, failures);
    }
  }
  return out;
}

function contrastFailures(
  budget: Budget,
  rule: ContrastRule,
  rgbOf: (map: Colours, role: string) => Rgb,
  over: (base: string) => Colours,
  colours: Colours,
): Failure[] {
  const failures: Failure[] = [];
  const hues: (string | undefined)[] = rule.hues ? expand(budget, rule.hues) : [undefined];
  for (const hue of hues) {
    const sub = (name: string): string => (hue === undefined ? name : name.replaceAll('{hue}', hue));
    const fgs = expand(budget, rule.fg).map(sub);
    const bgs = expand(budget, rule.bg).map(sub);
    for (const fg of fgs) {
      for (const bg of bgs) {
        for (const base of rule.over ?? [undefined]) {
          const ratio = contrastRatio(
            rgbOf(colours, fg),
            rgbOf(base === undefined ? colours : over(base), bg),
          );
          const onBase = base === undefined ? '' : ` over ${base}`;
          const shown = ratio.toFixed(2);
          if (rule.min !== undefined && ratio < rule.min) {
            failures.push({
              text: `${fg} on ${bg}${onBase} is ${shown}:1, at least ${rule.min}:1 is required`,
              gap: rule.min - ratio,
            });
          } else if (rule.max !== undefined && ratio > rule.max) {
            failures.push({
              text: `${fg} on ${bg}${onBase} is ${shown}:1, at most ${rule.max}:1 is required`,
              gap: ratio - rule.max,
            });
          }
        }
      }
    }
  }
  return failures;
}

// SPDX-License-Identifier: Apache-2.0
import type { Formula } from '@graalsystems/tokens/derive';
import { evaluateRoles, toHexColor } from '@graalsystems/tokens/derive';
import { parseColor, type Rgb } from '@graalsystems/tokens/color';
import type { Mode, ResolvedTheme } from './api.js';
import { DEFAULTS, DERIVATIONS, EVAL_ROLES, isPlainObject, OVERRIDABLE, PATTERNS } from './model.js';

/** The overrides that can be used: a known overridable role and a colour the schema accepts. */
export function usableOverrides(value: unknown): Record<string, string> {
  const out: Record<string, string> = {};
  if (!isPlainObject(value)) return out;
  for (const [role, colour] of Object.entries(value)) {
    if (OVERRIDABLE.has(role) && typeof colour === 'string' && PATTERNS.colour.test(colour))
      out[role] = colour;
  }
  return out;
}

/** Roles that (transitively) depend on one of `overridden` through a formula of `mode`, overridden ones excluded. */
export function dependentRoles(mode: Mode, overridden: ReadonlySet<string>): Set<string> {
  const formulas: Record<string, Formula> = DERIVATIONS[mode];
  const operands = (formula: Formula): string[] =>
    ('ref' in formula ? [formula.ref] : [...formula.mix]).filter(
      (item) => !item.startsWith('#') && item !== 'transparent',
    );
  const dirty = new Set<string>();
  let changed = true;
  while (changed) {
    changed = false;
    for (const [role, formula] of Object.entries(formulas)) {
      if (overridden.has(role) || dirty.has(role)) continue;
      if (operands(formula).some((operand) => overridden.has(operand) || dirty.has(operand))) {
        dirty.add(role);
        changed = true;
      }
    }
  }
  return dirty;
}

/**
 * The effective `#rrggbb` of the 101 overridable roles of `mode` under `overrides` (already checked,
 * see `usableOverrides`). A role that depends on no override keeps its value of defaults.json, to the
 * digit; an override is used as is (a derived role then loses its formula); the roles that depend on an
 * override are re-evaluated from their formula (docs/contract.md section 5).
 */
export function effectiveHex(
  overrides: Readonly<Record<string, string>>,
  mode: Mode,
): Record<string, string> {
  const dirty = dependentRoles(mode, new Set(Object.keys(overrides)));
  const literals: Record<string, string> = {};
  for (const role of EVAL_ROLES) {
    if (dirty.has(role.name)) continue;
    literals[role.name] = overrides[role.name] ?? (DEFAULTS[mode][role.name] as string);
  }
  const evaluated = dirty.size === 0 ? undefined : evaluateRoles(EVAL_ROLES, literals, mode);
  const out: Record<string, string> = {};
  for (const role of EVAL_ROLES) {
    const literal = literals[role.name];
    if (literal === undefined)
      out[role.name] = toHexColor(evaluated?.get(role.name) as Parameters<typeof toHexColor>[0]);
    else out[role.name] = literal.startsWith('#') ? literal.toLowerCase() : toHexColor(parseColor(literal));
  }
  return out;
}

export function effectiveTokens(theme: ResolvedTheme, mode: Mode): Record<string, string> {
  const tokens = isPlainObject(theme?.tokens) ? theme.tokens : undefined;
  return effectiveHex(usableOverrides(tokens?.[mode]), mode);
}

/** `#rrggbb` to gamma-encoded sRGB. */
export function hexToRgb(hex: string): Rgb {
  return [
    Number.parseInt(hex.slice(1, 3), 16) / 255,
    Number.parseInt(hex.slice(3, 5), 16) / 255,
    Number.parseInt(hex.slice(5, 7), 16) / 255,
  ];
}

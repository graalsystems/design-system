// SPDX-License-Identifier: Apache-2.0
/**
 * Evaluation of the derived roles (docs/contract.md section 5) and their CSS spelling.
 *
 * A formula is `{ ref }` (the role takes the value of another role) or `{ mix: [a, b], p }`
 * (`color-mix(in oklab, a p%, b)`, `p` being the share of the FIRST operand). An operand is a role
 * name, a hex literal (`#000`) or `transparent`. Derivations form a DAG (a contract test proves it).
 */
import { mixOklab, oklchToSrgb, parseColor, toHex, type Oklch } from './color/index.js';

export type Mode = 'dark' | 'light';

export type Formula = { ref: string } | { mix: [string, string]; p: number };

/** The part of a role that evaluation needs (a subset of an entry of roles.json). */
export interface RoleShape {
  name: string;
  derivation?: Partial<Record<Mode, Formula>>;
}

/** Map of role to colour literal (`#rrggbb` or `oklch(...)`): the literals of a mode, or overrides. */
export type Literals = Readonly<Record<string, string>>;

const isRoleOperand = (operand: string): boolean => !operand.startsWith('#') && operand !== 'transparent';

/** `transparent` is black with no opacity; premultiplied mixing makes its components irrelevant. */
const TRANSPARENT: Oklch = { l: 0, c: 0, h: 0, alpha: 0 };

/**
 * Evaluates every role of `roles` for `mode`. A role present in `literals` takes that literal (this is
 * how an override replaces a formula); otherwise it is evaluated from its formula for the mode; a role
 * with neither is an error. Returns colours in OKLCH, in `roles` order.
 */
export function evaluateRoles(
  roles: readonly RoleShape[],
  literals: Literals,
  mode: Mode,
): Map<string, Oklch> {
  const byName = new Map(roles.map((role) => [role.name, role]));
  const done = new Map<string, Oklch>();
  const visiting = new Set<string>();

  const operand = (value: string, trail: string[]): Oklch => {
    if (value === 'transparent') return TRANSPARENT;
    if (!isRoleOperand(value)) return parseColor(value);
    return resolve(value, trail);
  };

  const resolve = (name: string, trail: string[]): Oklch => {
    const known = done.get(name);
    if (known) return known;
    if (visiting.has(name)) throw new Error(`Derivation cycle: ${[...trail, name].join(' > ')}`);
    const role = byName.get(name);
    if (!role) throw new Error(`Unknown role in a derivation: ${name}`);
    visiting.add(name);
    let value: Oklch;
    const literal = literals[name];
    const formula = role.derivation?.[mode];
    if (literal !== undefined) {
      value = parseColor(literal);
    } else if (formula) {
      const next = [...trail, name];
      value =
        'ref' in formula
          ? resolve(formula.ref, next)
          : mixOklab(operand(formula.mix[0], next), operand(formula.mix[1], next), formula.p);
    } else {
      throw new Error(`Role ${name} has no value and no derivation in ${mode} mode`);
    }
    visiting.delete(name);
    done.set(name, value);
    return value;
  };

  for (const role of roles) resolve(role.name, []);
  return new Map(roles.map((role) => [role.name, done.get(role.name) as Oklch]));
}

/** `p` as a CSS percentage without trailing zeros (0.14 gives `14`, 0.855 gives `85.5`). */
export function percent(p: number): string {
  return String(Number((p * 100).toFixed(6)));
}

/**
 * CSS spelling of a formula: `var(--g-x)` or `color-mix(in oklab,var(--g-a) 14%,var(--g-b))`
 * (the compact form of docs/contract.md section 10). `#000` and `transparent` are written as is.
 */
export function formulaToCss(formula: Formula): string {
  const spell = (value: string): string => (isRoleOperand(value) ? `var(--g-${value})` : value);
  if ('ref' in formula) return spell(formula.ref);
  return `color-mix(in oklab,${spell(formula.mix[0])} ${percent(formula.p)}%,${spell(formula.mix[1])})`;
}

/** An OKLCH colour as `oklch(L C H)` (or `oklch(L C H / A)`), rounded to `digits` decimals like a CSS serialisation. */
export function formatOklch(color: Oklch, digits: number = 4): string {
  const round = (value: number): number => Number(value.toFixed(digits));
  const base = `${round(color.l)} ${round(color.c)} ${round(color.h)}`;
  return color.alpha === 1 ? `oklch(${base})` : `oklch(${base} / ${round(color.alpha)})`;
}

/** The displayable `#rrggbb` of a colour (clamped to the sRGB gamut). */
export function toHexColor(color: Oklch): string {
  return toHex(oklchToSrgb(color));
}

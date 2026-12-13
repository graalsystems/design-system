// SPDX-License-Identifier: Apache-2.0
/**
 * Generation of the files of `dist/` from `roles.json` and the DTCG token files. Pure functions: the
 * driver `scripts/build-tokens.mjs` only reads and writes files. See docs/contract.md sections 2, 5, 12.
 */
import { evaluateRoles, formulaToCss, toHexColor, type Formula, type Literals } from './derive.js';
import type { Oklch } from './color/index.js';
import { MODES, type Mode } from './modes.js';

export interface RoleEntry {
  name: string;
  family: string;
  overridable: boolean;
  derived: boolean;
  alpha?: boolean;
  derivation?: Partial<Record<Mode, Formula>>;
  /** Former names that map to this role, in priority order. */
  legacy: { lacydon: string[]; tranibor: string[] };
}

export interface ScaleEntry {
  name: string;
  css: string;
  default: string;
  overridable: boolean;
}

export interface RolesFile {
  schema_version: number;
  roles: RoleEntry[];
  scales: ScaleEntry[];
  /** Inverse index: former name to role. */
  legacy: { lacydon: Record<string, string>; tranibor: Record<string, string> };
}

/** A DTCG document: groups of groups, whose leaves are objects with a `$value`. */
export interface DtcgGroup {
  [key: string]: DtcgNode | string | undefined;
}
export type DtcgNode = DtcgGroup | { $value: unknown; $type?: string; $description?: string };

/** The leaves of a DTCG document by leaf name (group names are organisation only), `$`-keys skipped. */
export function dtcgLeaves(tree: DtcgGroup): Map<string, unknown> {
  const leaves = new Map<string, unknown>();
  const walk = (node: DtcgGroup, path: string): void => {
    for (const [key, child] of Object.entries(node)) {
      if (key.startsWith('$') || typeof child !== 'object' || child === null) continue;
      if ('$value' in child) {
        if (leaves.has(key)) throw new Error(`Duplicate token name "${key}" (at ${path}${key})`);
        leaves.set(key, (child as { $value: unknown }).$value);
      } else {
        walk(child as DtcgGroup, `${path}${key}.`);
      }
    }
  };
  walk(tree, '');
  return leaves;
}

export interface TokenSources {
  roles: RolesFile;
  dark: DtcgGroup;
  light: DtcgGroup;
  scales: DtcgGroup;
}

/** The literal colour of every role that has no formula in `mode`; throws on a gap or a stray entry. */
export function literalsFor(roles: RolesFile, tree: DtcgGroup, mode: Mode): Record<string, string> {
  const leaves = dtcgLeaves(tree);
  const literals: Record<string, string> = {};
  for (const role of roles.roles) {
    const hasFormula = role.derivation?.[mode] !== undefined;
    const value = leaves.get(role.name);
    if (hasFormula && value !== undefined) {
      throw new Error(`Role ${role.name} is derived in ${mode} mode and must not have a literal`);
    }
    if (!hasFormula) {
      if (typeof value !== 'string') throw new Error(`Role ${role.name} has no ${mode} literal`);
      literals[role.name] = value;
    }
    leaves.delete(role.name);
  }
  if (leaves.size > 0) throw new Error(`Unknown ${mode} tokens: ${[...leaves.keys()].join(', ')}`);
  return literals;
}

/** The CSS value of a scale, from `scales.json`, keyed by the scale `name` of roles.json (`radius-control`). */
export function scaleValues(roles: RolesFile, tree: DtcgGroup): Map<string, string> {
  const leaves = dtcgLeaves(tree);
  const values = new Map<string, string>();
  for (const scale of roles.scales) {
    const group = scale.name.slice(0, scale.name.indexOf('-'));
    const key = scale.name.slice(group.length + 1);
    const value = leaves.get(key);
    if (value === undefined) throw new Error(`Scale ${scale.name} is missing from scales.json`);
    values.set(scale.name, String(value));
  }
  return values;
}

/** Evaluated colours of a mode, keyed by role (OKLCH), from the literals plus formulas. */
export function evaluateMode(sources: TokenSources, mode: Mode, overrides: Literals = {}) {
  const literals = { ...literalsFor(sources.roles, sources[mode], mode), ...overrides };
  return evaluateRoles(sources.roles.roles, literals, mode);
}

/** `defaults.json`: lower-case hex per mode for the overridable roles, derived ones evaluated. */
export function buildDefaults(sources: TokenSources): {
  schema_version: 1;
  dark: Record<string, string>;
  light: Record<string, string>;
} {
  const out = {
    schema_version: 1 as const,
    dark: {} as Record<string, string>,
    light: {} as Record<string, string>,
  };
  for (const mode of MODES) {
    const evaluated = evaluateMode(sources, mode);
    for (const role of sources.roles.roles) {
      if (role.overridable) out[mode][role.name] = toHexColor(evaluated.get(role.name) as Oklch);
    }
  }
  return out;
}

/**
 * `css-values.json`: the value `tokens.css` declares for every role in each mode, as written there (an
 * `oklch(...)` literal, a `var()` or a `color-mix(...)`). `@graalsystems/theme` repeats these values in the block of
 * every theme, so that a theme nested in another one starts again from the defaults.
 */
export function buildCssValues(sources: TokenSources): {
  schema_version: 1;
  dark: Record<string, string>;
  light: Record<string, string>;
} {
  const out = {
    schema_version: 1 as const,
    dark: {} as Record<string, string>,
    light: {} as Record<string, string>,
  };
  for (const mode of MODES) {
    const literals = literalsFor(sources.roles, sources[mode], mode);
    for (const role of sources.roles.roles) {
      const formula = role.derivation?.[mode];
      out[mode][role.name] = formula ? formulaToCss(formula) : (literals[role.name] as string);
    }
  }
  return out;
}

/** `derivations.json`: the formulas of roles.json per mode, nothing else. */
export function buildDerivations(roles: RolesFile): {
  schema_version: 1;
  dark: Record<string, Formula>;
  light: Record<string, Formula>;
} {
  const out = {
    schema_version: 1 as const,
    dark: {} as Record<string, Formula>,
    light: {} as Record<string, Formula>,
  };
  for (const role of roles.roles) {
    for (const mode of MODES) {
      const formula = role.derivation?.[mode];
      if (formula) out[mode][role.name] = formula;
    }
  }
  return out;
}

const HEADER = '/* SPDX-License-Identifier: Apache-2.0 */';

/**
 * `tokens.css`: `:root` and `[data-mode="dark"]` (dark, `color-scheme: dark`), then
 * `[data-mode="light"]`. Every role is declared in each mode block; a derived role stays a `var()` or
 * a `color-mix(in oklab, ...)` so that an override recomputes it on the element that carries it.
 * Literals are written as `oklch(...)` exactly as in the token files. Scales go in the dark block only
 * (they do not depend on the mode).
 */
export function buildTokensCss(sources: TokenSources, version: string): string {
  const scales = scaleValues(sources.roles, sources.scales);
  const block = (mode: Mode): string[] => {
    const literals = literalsFor(sources.roles, sources[mode], mode);
    const lines = [`  color-scheme: ${mode};`];
    for (const role of sources.roles.roles) {
      const formula = role.derivation?.[mode];
      const value = formula ? formulaToCss(formula) : (literals[role.name] as string);
      lines.push(`  --g-${role.name}: ${value};`);
    }
    return lines;
  };
  const scaleLines = sources.roles.scales.map(
    (scale) => `  ${scale.css}: ${scales.get(scale.name) as string};`,
  );
  return [
    HEADER,
    `/* @graalsystems/tokens ${version}: generated by scripts/build-tokens.mjs, do not edit. */`,
    '',
    ':root,',
    '[data-mode="dark"] {',
    ...block('dark'),
    '}',
    '',
    ':root {',
    ...scaleLines,
    '}',
    '',
    '[data-mode="light"] {',
    ...block('light'),
    '}',
    '',
  ].join('\n');
}

/** `src/roles-list.ts`: the role names as a typed constant (committed; a test keeps it in sync). */
export function buildRolesList(roles: RolesFile): string {
  const all = roles.roles.map((role) => role.name);
  const overridable = roles.roles.filter((role) => role.overridable).map((role) => role.name);
  const list = (names: string[]): string => names.map((name) => `  '${name}',`).join('\n');
  return `// SPDX-License-Identifier: Apache-2.0
// GENERATED from src/roles.json by scripts/build-tokens.mjs: do not edit (a test fails when it is stale).

/** Every colour role (the 101 overridable ones and the 5 fixed ones), in roles.json order. */
export const ROLES = [
${list(all)}
] as const;

export type Role = (typeof ROLES)[number];

/** The roles a theme may override (the 101 of docs/contract.md section 3). */
export const OVERRIDABLE_ROLES = [
${list(overridable)}
] as const;

export type OverridableRole = (typeof OVERRIDABLE_ROLES)[number];
`;
}

// SPDX-License-Identifier: Apache-2.0
/**
 * Static data of the contract, loaded once: the roles, their derivations, the defaults, the legacy
 * names and the regular expressions of the schemas (read FROM the schemas, so that they cannot drift).
 */
import type { Formula, RoleShape } from '@graalsystems/tokens/derive';
import cssValuesJson from '@graalsystems/tokens/css-values.json' with { type: 'json' };
import defaultsJson from '@graalsystems/tokens/defaults.json' with { type: 'json' };
import derivationsJson from '@graalsystems/tokens/derivations.json' with { type: 'json' };
import rolesJson from '@graalsystems/tokens/roles.json' with { type: 'json' };
import resolvedSchema from './data/theme.resolved.schema.json' with { type: 'json' };
import sourceSchema from './data/theme.schema.json' with { type: 'json' };
import type { Mode } from './api.js';

export const MODE_LIST: readonly Mode[] = ['dark', 'light'];

export interface RoleEntry {
  name: string;
  overridable: boolean;
  legacy: { lacydon: string[]; tranibor: string[] };
}

interface RolesFile {
  roles: RoleEntry[];
  scales: { css: string; default: string; overridable: boolean }[];
  legacy: { lacydon: Record<string, string>; tranibor: Record<string, string> };
}

const roles = rolesJson as unknown as RolesFile;
const derivations = derivationsJson as unknown as Record<Mode, Record<string, Formula>>;
const defaults = defaultsJson as unknown as Record<Mode, Record<string, string>>;

/** Every colour role (overridable or not), in roles.json order. */
export const ROLE_ENTRIES: readonly RoleEntry[] = roles.roles;
export const ROLE_NAMES: readonly string[] = roles.roles.map((role) => role.name);
export const ROLE_ORDER: ReadonlyMap<string, number> = new Map(ROLE_NAMES.map((name, i) => [name, i]));
export const OVERRIDABLE: ReadonlySet<string> = new Set(
  roles.roles.filter((role) => role.overridable).map((role) => role.name),
);

/** What `tokens.css` declares for every role of a mode, as written there (see `buildCssValues` of @graalsystems/tokens). */
export const CSS_VALUES = cssValuesJson as unknown as Readonly<
  Record<Mode, Readonly<Record<string, string>>>
>;

/** The roles a theme block states again so that a nested theme starts from the defaults: the ones a theme can
 * override and the derived ones (a role that is neither never changes). */
export const RESET_ROLES: readonly string[] = roles.roles
  .filter((role) => role.overridable || MODE_LIST.some((mode) => derivations[mode][role.name] !== undefined))
  .map((role) => role.name);

/** The defaults of the scales a theme can set, by CSS name (`--g-radius-control`). */
export const SCALE_DEFAULTS: Readonly<Record<string, string>> = Object.fromEntries(
  roles.scales.filter((scale) => scale.overridable).map((scale) => [scale.css, scale.default]),
);

/** The formulas of one mode (`derivations.json`). */
export const DERIVATIONS: Readonly<Record<Mode, Readonly<Record<string, Formula>>>> = {
  dark: derivations.dark,
  light: derivations.light,
};

/** The literal colour of every overridable role per mode (`defaults.json`). */
export const DEFAULTS: Readonly<Record<Mode, Readonly<Record<string, string>>>> = {
  dark: defaults.dark,
  light: defaults.light,
};

/** The overridable roles in the shape `evaluateRoles` wants, with the formulas of both modes. */
export const EVAL_ROLES: readonly RoleShape[] = roles.roles
  .filter((role) => role.overridable)
  .map((role) => {
    const derivation: Partial<Record<Mode, Formula>> = {};
    for (const mode of MODE_LIST) {
      const formula = derivations[mode][role.name];
      if (formula) derivation[mode] = formula;
    }
    return { name: role.name, derivation };
  });

export type LegacySource = 'tranibor' | 'lacydon';

/** Former name to role, per vocabulary. */
export const LEGACY_NAMES: Readonly<Record<LegacySource, Readonly<Record<string, string>>>> = {
  tranibor: roles.legacy.tranibor,
  lacydon: roles.legacy.lacydon,
};

/** Priority order of the former names of a role, per vocabulary (first wins). */
export const LEGACY_PRIORITY: Readonly<Record<LegacySource, ReadonlyMap<string, readonly string[]>>> = {
  tranibor: new Map(roles.roles.map((role) => [role.name, role.legacy.tranibor])),
  lacydon: new Map(roles.roles.map((role) => [role.name, role.legacy.lacydon])),
};

interface SchemaDefs {
  $defs: Record<string, { pattern?: string; not?: { pattern: string } }>;
}

const sourceDefs = (sourceSchema as unknown as SchemaDefs).$defs;
const resolvedDefs = (resolvedSchema as unknown as SchemaDefs).$defs;

const pattern = (value: string | undefined): RegExp => {
  if (value === undefined) throw new Error('A schema pattern is missing');
  return new RegExp(value, 'u');
};

/** The regular expressions of the schemas, as the "second wall" of `toCss` re-applies them. */
export const PATTERNS = {
  themeId: pattern(sourceDefs['ThemeId']?.pattern),
  colour: pattern(sourceDefs['Colour']?.pattern),
  family: pattern(
    (sourceSchema as unknown as { $defs: { Font: { properties: { family: { pattern: string } } } } }).$defs
      .Font.properties.family.pattern,
  ),
  /** A bare file name (source form). */
  sourceAsset: pattern(sourceDefs['Asset']?.pattern),
  /** An absolute same-origin path (resolved form); `resolvedAssetDotDot` must NOT match. */
  resolvedAsset: pattern(resolvedDefs['Asset']?.pattern),
  resolvedAssetDotDot: pattern(resolvedDefs['Asset']?.not?.pattern),
} as const;

/** True when `value` is a resolved-form asset path (absolute, no `..` segment). */
export const isResolvedAsset = (value: unknown): value is string =>
  typeof value === 'string' &&
  PATTERNS.resolvedAsset.test(value) &&
  !PATTERNS.resolvedAssetDotDot.test(value);

export const isPlainObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

// SPDX-License-Identifier: Apache-2.0
/**
 * FROZEN INTERFACE (contract v1): the public API of @graalsystems/theme.
 *
 * Types and signatures only: every body throws. The implementation lives in sibling modules
 * (`validate.ts`, `resolve.ts`, `css.ts`, `dom.ts`, ...) and `src/index.ts` / `src/dom.ts`
 * re-export THEM, not this file. An implementation must be assignable to the matching declaration
 * here (a compile-time check such as `const _check: typeof api.resolve = resolve` is recommended).
 * The semantics of every function are specified in docs/contract.md; this file gives the shapes.
 *
 * Role names are plain strings here (no `--g-` prefix): the list lives in
 * `@graalsystems/tokens/roles.json`, and the schemas enumerate it.
 */

/** Placeholder body of the frozen signatures: replaced by the real implementation, never by a caller. */
function notImplemented(..._args: unknown[]): never {
  throw new Error('not implemented');
}

// ---------------------------------------------------------------------------------------------
// Data model
// ---------------------------------------------------------------------------------------------

/** The two colour modes. Without a `data-mode` attribute the mode is dark. */
export type Mode = 'dark' | 'light';

/** `#rrggbb` or `oklch(L C H)`: the only colour forms a theme may carry (regexes in theme.schema.json). */
export type Colour = string;

/** Sparse map of an overridable colour role (e.g. `primary`, `cat-3-text`) to a colour. */
export type ModeTokens = Record<string, Colour>;

export interface ThemeTokens {
  dark?: ModeTokens;
  light?: ModeTokens;
}

/** Radii in integer pixels. Bounds: control 0..8, surface 0..12, pill 0..999. */
export interface ThemeRadius {
  control?: number;
  surface?: number;
  pill?: number;
}

export interface ThemeFace {
  /** Source form: a file name relative to the theme file. Resolved form: an absolute same-origin path. */
  src: string;
  weight: number;
  style: 'normal' | 'italic';
}

export interface ThemeFont {
  /** `^[A-Za-z0-9 _-]{1,40}$`. */
  family: string;
  /** Weight of titles (100..900); for `fonts.sans` it is the default body weight. */
  weight: number;
  /** At most 8. */
  faces: ThemeFace[];
}

/** The monospace font is not overridable. */
export interface ThemeFonts {
  title?: ThemeFont;
  sans?: ThemeFont;
}

export interface ThemeFooter {
  /** At most 200 characters. */
  text: string;
}

interface ThemeCommon {
  $schema?: string;
  /** `^[a-z0-9][a-z0-9_-]{0,63}$`. */
  id: string;
  /** 1 to 40 characters. */
  product_name?: string;
  default_mode?: Mode;
  radius?: ThemeRadius;
  fonts?: ThemeFonts;
  /** Source form: file names. Resolved form: absolute same-origin paths. */
  logo?: string;
  logo_dark?: string;
  favicon?: string;
  footer?: ThemeFooter;
}

/** A theme as a customer writes it (theme.schema.json). */
export interface SourceTheme extends ThemeCommon {
  schema_version: 1;
  /**
   * Parent: a shipped theme id (`"graal"` | `"graal-night"`), or, for the CLI only, a relative path
   * `"./x.json"`. Absent means `"graal"`. `null` means no parent (reserved to the graal theme itself).
   */
  extends?: string | null;
  tokens?: ThemeTokens;
}

/**
 * A flattened, servable theme (theme.resolved.schema.json): no `extends`, name and mode present,
 * both modes present (each sparse), files as absolute same-origin paths. `resolve()` always writes
 * `schema_version: 1`; a theme produced by an older product lacks it, which marks it as a legacy
 * theme (see `normaliseLegacy`).
 */
export interface ResolvedTheme extends ThemeCommon {
  schema_version?: 1;
  product_name: string;
  default_mode: Mode;
  tokens: { dark: ModeTokens; light: ModeTokens };
}

// ---------------------------------------------------------------------------------------------
// Violations
// ---------------------------------------------------------------------------------------------

/**
 * One reason a theme is refused, or one warning. The `id` is stable and language-neutral: it is what the
 * JS and the Python implementations must agree on (the conformance verdicts list ids). Catalogue in
 * docs/contract.md section 8.
 */
export interface Violation {
  /** e.g. `schema.pattern`, `budget.ink.max`, `extends.cycle`, `legacy.renamed`. */
  id: string;
  /** Dotted JSON path, array indices in brackets: `tokens.dark.primary`, `fonts.title.faces[0].src`; `theme` for the root. */
  path: string;
  /** Human-readable English message (not part of the contract: only `id` and `path` are compared). */
  message: string;
  /** Errors make a theme invalid. Warnings do not, unless `strict` turns them into errors. */
  severity: 'error' | 'warning';
}

/** True when at least one violation is an error. */
export function hasErrors(violations: readonly Violation[]): boolean {
  return violations.some((violation) => violation.severity === 'error');
}

// ---------------------------------------------------------------------------------------------
// validate
// ---------------------------------------------------------------------------------------------

/** The data of budget.json (see docs/contract.md section 9 for its semantics). */
export interface Budget {
  schema_version: 1;
  decisions: Record<string, string>;
  groups: Record<string, string[]>;
  rules: BudgetRule[];
}

export type BudgetRule = ContrastRule | LuminanceOrderRule | GamutRule | CvdRule;

interface RuleBase {
  /** Stable id; the violation id is `budget.<id>`. */
  id: string;
  what: string;
  /** Default `error`. */
  severity?: 'error' | 'warning';
  /** The design decision that set the threshold (`D-1`, `D-2`). */
  decision?: string;
}

/** `fg` over `bg` has a WCAG ratio of at least `min` and/or at most `max`. */
export interface ContrastRule extends RuleBase {
  kind: 'contrast';
  /** A role, `{hue}` (with `hues`) or `@group`. */
  fg: string;
  /** A role, a list of roles, `{hue}` (with `hues`) or `@group`. */
  bg: string | string[];
  /** A `@group` of hues; the rule is expanded once per hue (`{hue}` substituted in `fg` and `bg`). */
  hues?: string;
  /** Re-evaluate the formula of `bg` with `background` replaced by each listed role. */
  over?: string[];
  min?: number;
  max?: number;
}

export interface LuminanceOrderRule extends RuleBase {
  kind: 'luminance-order';
  darker: string;
  than: string;
}

export interface GamutRule extends RuleBase {
  kind: 'gamut';
  epsilon: number;
}

export interface CvdRule extends RuleBase {
  kind: 'cvd';
  roles: string;
  visions: string[];
  min_delta_e: number;
  when: 'any-chart-token-present';
}

export interface ValidateOptions {
  /**
   * Which schema applies. `resolved` (default): theme.resolved.schema.json, then the budget.
   * `source`: theme.schema.json and the structural checks on `extends` only; the budget is NOT
   * evaluated (a source theme has no effective colours until it is resolved).
   */
  form?: 'source' | 'resolved';
  /** Warnings become errors (the colour-vision rule included). Default false. */
  strict?: boolean;
  /** Resolved form: every asset path must start with this prefix (tranibor: `/api/v1/`). */
  assetPrefix?: string;
  /** Resolved form: skip the budget and keep only the schema checks. Default false. */
  skipBudget?: boolean;
  /** Override the bundled budget.json (tests, products with a stricter budget). */
  budget?: Budget;
}

/**
 * Every reason `theme` is not servable, and the warnings; empty = fully valid. Never throws on bad
 * input (a non-object yields one `schema.type` violation at path `theme`).
 */
export function validate(theme: unknown, opts?: ValidateOptions): Violation[] {
  return notImplemented(theme, opts);
}

// ---------------------------------------------------------------------------------------------
// normaliseLegacy
// ---------------------------------------------------------------------------------------------

export interface NormaliseOptions {
  /**
   * Which legacy vocabulary the token names are in. `auto` (default): the tranibor vocabulary when the
   * theme has no `schema_version` and holds a name that exists only in the tranibor legacy table (that
   * is what a pre-graal tranibor theme looks like), otherwise nothing is renamed: a theme with
   * `schema_version`, or one that holds only graal role names, is already in graal names, and `accent`,
   * `danger`, `info` mean something else there. `lacydon` is never chosen automatically. `none` disables
   * renaming and only lower-cases colours. (Amended 2026-12-13, contract section 15.)
   */
  from?: 'auto' | 'tranibor' | 'lacydon' | 'none';
}

/**
 * Rename legacy token names to graal roles (`roles.json` `legacy`), per mode, and lower-case every
 * colour. Does not mutate its input. When several legacy names of one theme target the same role
 * with different values, the first in the role's `legacy` list wins and a `legacy.conflict` warning
 * is returned. Each renamed name yields a `legacy.renamed` warning. A name that is neither a role
 * nor a legacy name is left in place (validate() reports it). The output keeps the input's form
 * (source or resolved) and does NOT add `schema_version`.
 */
export function normaliseLegacy<T extends SourceTheme | ResolvedTheme>(
  theme: T,
  opts?: NormaliseOptions,
): { theme: T; violations: Violation[] } {
  return notImplemented(theme, opts);
}

// ---------------------------------------------------------------------------------------------
// flatten / resolve
// ---------------------------------------------------------------------------------------------

export interface ResolveOptions {
  /**
   * The shipped themes, by id, for `extends: "graal" | "graal-night"`. Default: the ones bundled in
   * `@graalsystems/theme` (`data/shipped-themes.json`).
   */
  shipped?: Record<string, SourceTheme>;
  /**
   * Reads a relative `extends` (`"./x.json"`), CLI only. `fromPath` is the path of the file that
   * holds the `extends`, when known. Without it, a relative `extends` is the violation `extends.unknown`.
   */
  loadFile?: (relativePath: string, fromPath?: string) => SourceTheme;
  /** Maximum depth of an `extends` chain. Default 4 (the theme itself not counted). */
  maxExtendsDepth?: number;
  /** Options passed to the final `validate()`; `validate: false` skips it. */
  validate?: ValidateOptions | false;
}

/** The result of flattening one theme's `extends` chain: a source theme without `extends`. */
export interface FlattenResult {
  theme: Omit<SourceTheme, 'extends'>;
  violations: Violation[];
}

/**
 * Apply `extends` (parent first, depth at most `maxExtendsDepth`, cycle refused) and merge with the
 * rules of resolve step 3. Violations: `extends.cycle`, `extends.depth`, `extends.unknown`,
 * `extends.parent-null`.
 */
export function flatten(theme: SourceTheme | ResolvedTheme, opts?: ResolveOptions): FlattenResult {
  return notImplemented(theme, opts);
}

/** One layer of `resolve()`: layers are ordered from the lowest priority to the highest. */
export interface Layer {
  theme: SourceTheme | ResolvedTheme;
  /** `false` skips the layer (the `enabled` of an organisation theme). Default true. */
  enabled?: boolean;
  /** Overrides the resulting theme id when this layer is the highest enabled one that sets it (see contract 7). */
  id?: string;
}

export interface ResolveResult {
  /** Always the merged theme, valid or not: a caller MUST check `hasErrors(violations)` and fall back to `graal`. */
  theme: ResolvedTheme;
  /** Violations of every step: flatten, normalise (warnings) and the final validate(). */
  violations: Violation[];
}

/**
 * Flatten each layer's `extends`, skip `enabled === false` layers, merge field by field (highest
 * layer wins), normalise legacy names and lower-case colours, then validate. Exact algorithm in
 * docs/contract.md section 7.
 */
export function resolve(layers: Layer[], opts?: ResolveOptions): ResolveResult {
  return notImplemented(layers, opts);
}

// ---------------------------------------------------------------------------------------------
// effective tokens
// ---------------------------------------------------------------------------------------------

/**
 * The complete, evaluated colours of a resolved theme in one mode: defaults of the mode
 * (`@graalsystems/tokens/defaults.json`), overridden by `theme.tokens[mode]`, with every derived role
 * re-evaluated from `@graalsystems/tokens/derivations.json` unless it is itself overridden. Keys: the 101
 * overridable roles. Values: lower-case `#rrggbb` (an oklch() override is converted and clamped to
 * sRGB). Alpha roles (`overlay`, `highlight`, `shadow`, `shadow-soft`, `scroll-hint`) are not included.
 */
export function effectiveTokens(theme: ResolvedTheme, mode: Mode): Record<string, string> {
  return notImplemented(theme, mode);
}

// ---------------------------------------------------------------------------------------------
// CSS output
// ---------------------------------------------------------------------------------------------

export interface ToCssOptions {
  /**
   * The selector prefix. Default `[data-theme="<id>"]`. `:root:root` gives the form for a theme
   * served by an API (specificity above the preset whatever the stylesheet order).
   */
  selector?: string;
  /** Prefix of font URLs: `url("<assetBase>/<file name>")`. Default: the `src` as it is. */
  assetBase?: string;
  /** Emit the `@font-face` rules. Default true. */
  fonts?: boolean;
  /** One line, no header comment. Default false. */
  minify?: boolean;
  /** Mentioned in the header comment only: `(extends <value>)`. */
  extends?: string;
}

/**
 * The stylesheet of a resolved theme. Shape in docs/contract.md section 10. It re-applies the
 * schema regexes to every value and silently drops anything that does not match (the "second
 * wall"): it never emits a value it cannot prove safe. Returns an empty string for a theme with
 * nothing to emit (and `minify`). Throws `RangeError` when the default selector would be built from
 * an invalid id.
 */
export function toCss(theme: ResolvedTheme, opts?: ToCssOptions): string {
  return notImplemented(theme, opts);
}

/** The custom-property groups `toCssVariables` can return. */
export type VariableGroup = Mode | 'scales';

/**
 * The declarations `toCss` would emit for one group, as a map `--g-<name>` to value: for a mode, the
 * overridden roles and their re-emitted dependent derived roles; for `scales`, radii and font
 * variables. Same filtering as `toCss`. Useful for inline `style` attributes and tests.
 */
export function toCssVariables(theme: ResolvedTheme, group: VariableGroup): Record<string, string> {
  return notImplemented(theme, group);
}

// ---------------------------------------------------------------------------------------------
// DOM (`@graalsystems/theme/dom`)
// ---------------------------------------------------------------------------------------------

/**
 * Select the brand and the mode on an element: sets `data-theme="<themeId>"` and
 * `data-mode="<mode>"` (the dataset of `root`, default `document.documentElement`). Mirrors
 * lacydon's `applyTheme`. Idempotent.
 */
export function applyTheme(themeId: string, mode: Mode, root?: HTMLElement): void {
  return notImplemented(themeId, mode, root);
}

export interface ApplyServedThemeOptions {
  /** Id of the `<style>` element that is created or updated. Default `graal-theme`. */
  styleId?: string;
  /** Document to write to. Default the global `document`. */
  document?: Document;
  /** Passed to `toCss`; `selector` defaults to `:root:root` here (not to the data-theme form). */
  css?: ToCssOptions;
}

/**
 * Apply a theme served by an API: create or update the `<style id>` in `<head>` with
 * `toCss(theme, { selector: ':root:root', ...opts.css })`, point `<link rel="icon">` at
 * `theme.favicon` (or remove it when there is none), and set `data-default-mode` on the root
 * element to `theme.default_mode`. Idempotent; a second call replaces the first theme entirely.
 */
export function applyServedThemeCss(theme: ResolvedTheme, opts?: ApplyServedThemeOptions): void {
  return notImplemented(theme, opts);
}

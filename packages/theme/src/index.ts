// SPDX-License-Identifier: Apache-2.0
// Public entry of @graalsystems/theme. The types and `hasErrors` are those of the frozen api.ts; the
// implementations live in the sibling modules. The DOM helpers are in `@graalsystems/theme/dom`.
export { hasErrors } from './api.js';
export type {
  ApplyServedThemeOptions,
  Budget,
  BudgetRule,
  Colour,
  ContrastRule,
  CvdRule,
  FlattenResult,
  GamutRule,
  Layer,
  LuminanceOrderRule,
  Mode,
  ModeTokens,
  NormaliseOptions,
  ResolveOptions,
  ResolveResult,
  ResolvedTheme,
  SourceTheme,
  ThemeFace,
  ThemeFont,
  ThemeFonts,
  ThemeFooter,
  ThemeRadius,
  ThemeTokens,
  ToCssOptions,
  ValidateOptions,
  VariableGroup,
  Violation,
} from './api.js';
export { toCss, toCssVariables } from './css.js';
export { effectiveTokens } from './effective.js';
export { normaliseLegacy } from './legacy.js';
export { flatten, resolve } from './resolve.js';
export { registerShippedThemes, shippedThemes } from './shipped.js';
export { bundledBudget, validate } from './validate.js';
export { VERSION } from './version.js';

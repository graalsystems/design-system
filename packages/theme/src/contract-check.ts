// SPDX-License-Identifier: Apache-2.0
// Compile-time proof that every implementation is assignable to its frozen declaration in api.ts.
import type * as api from './api.js';
import { applyServedThemeCss, applyTheme } from './dom.js';
import { toCss, toCssVariables } from './css.js';
import { effectiveTokens } from './effective.js';
import { normaliseLegacy } from './legacy.js';
import { flatten, resolve } from './resolve.js';
import { validate } from './validate.js';

export const implementations = {
  validate,
  normaliseLegacy,
  flatten,
  resolve,
  effectiveTokens,
  toCss,
  toCssVariables,
  applyTheme,
  applyServedThemeCss,
} satisfies Pick<
  typeof api,
  | 'validate'
  | 'normaliseLegacy'
  | 'flatten'
  | 'resolve'
  | 'effectiveTokens'
  | 'toCss'
  | 'toCssVariables'
  | 'applyTheme'
  | 'applyServedThemeCss'
>;

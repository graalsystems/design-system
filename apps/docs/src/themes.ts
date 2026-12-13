// SPDX-License-Identifier: Apache-2.0
import {
  effectiveTokens,
  resolve,
  shippedThemes,
  toCss,
  type ResolvedTheme,
  type SourceTheme,
} from '@graalsystems/theme';
import example from '../../../themes/_example/theme.json';

export const THEME_IDS = ['graal', 'graal-night', 'acme'] as const;
export type ThemeId = (typeof THEME_IDS)[number];
export const MODES = ['dark', 'light'] as const;
export type Mode = (typeof MODES)[number];

/** The example client theme, as a customer writes it (themes/_example/theme.json). */
export const EXAMPLE_SOURCE = example as SourceTheme;

function source(id: ThemeId): SourceTheme {
  if (id === 'acme') return EXAMPLE_SOURCE;
  const shipped = shippedThemes[id];
  if (!shipped) throw new Error(`The shipped theme "${id}" is not registered in @graalsystems/theme.`);
  return shipped;
}

export interface LoadedTheme {
  id: ThemeId;
  source: SourceTheme;
  resolved: ResolvedTheme;
  violations: ReturnType<typeof resolve>['violations'];
  /** The stylesheet as an integrator would ship it (font faces included). */
  css: string;
  /** The stylesheet injected in the page: no font faces, the example's files do not exist. */
  liveCss: string;
}

const cache = new Map<ThemeId, LoadedTheme>();

export function loadTheme(id: ThemeId): LoadedTheme {
  const hit = cache.get(id);
  if (hit) return hit;
  const src = source(id);
  const { theme, violations } = resolve([{ theme: src }]);
  const loaded: LoadedTheme = {
    id,
    source: src,
    resolved: theme,
    violations,
    css: toCss(theme, { assetBase: `/themes/${id}`, ...(src.extends ? { extends: src.extends } : {}) }),
    liveCss: toCss(theme, { fonts: false }),
  };
  cache.set(id, loaded);
  return loaded;
}

export function effective(id: ThemeId, mode: Mode): Record<string, string> {
  return effectiveTokens(loadTheme(id).resolved, mode);
}

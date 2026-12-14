// SPDX-License-Identifier: Apache-2.0
import type { SourceTheme } from './api.js';

/**
 * The registry of the shipped themes that `extends: "<id>"` can name. `graal` has no override: it is
 * the base of everything. `@graalsystems/themes` feeds the real ones later through `registerShippedThemes`.
 */
export const shippedThemes: Record<string, SourceTheme> = {
  graal: { schema_version: 1, id: 'graal', extends: null },
  'graal-night': {
    schema_version: 1,
    id: 'graal-night',
    extends: 'graal',
    radius: { control: 0, surface: 0 },
  },
};

const BUNDLED: Record<string, SourceTheme> = structuredClone(shippedThemes);

/** Adds or replaces shipped themes (by id). */
export function registerShippedThemes(themes: Record<string, SourceTheme>): void {
  for (const [id, theme] of Object.entries(themes)) shippedThemes[id] = theme;
}

/** A fresh copy of the themes the package ships, whatever was registered since (data/shipped-themes.json). */
export const bundledShippedThemes = (): Record<string, SourceTheme> => structuredClone(BUNDLED);

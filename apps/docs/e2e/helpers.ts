// SPDX-License-Identifier: Apache-2.0
import { readdirSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import type { Page } from '@playwright/test';

export const THEMES = ['graal', 'graal-night', 'acme'] as const;
export const MODES = ['dark', 'light'] as const;
export type ThemeId = (typeof THEMES)[number];
export type Mode = (typeof MODES)[number];

const here = (relative: string): string => fileURLToPath(new URL(relative, import.meta.url));

/** The modules of @graalsystems/react: one Components section each (the file name is the section id). */
export function reactModules(): string[] {
  return readdirSync(here('../../../packages/react/src'))
    .filter((file) => /\.tsx?$/.test(file) && !/\.test\.tsx?$/.test(file) && file !== 'index.ts')
    .map((file) => file.replace(/\.tsx?$/, ''))
    .sort();
}

interface RolesFile {
  roles: { name: string }[];
  scales: { css: string }[];
}

const roles = JSON.parse(readFileSync(here('../../../packages/tokens/src/roles.json'), 'utf8')) as RolesFile;

/** Every runtime variable of the contract: the roles and the scales. */
export const CONTRACT_VARIABLES: string[] = [
  ...roles.roles.map((role) => `--g-${role.name}`),
  ...roles.scales.map((scale) => scale.css),
];

export const EXAMPLE_THEME = JSON.parse(
  readFileSync(here('../../../themes/_example/theme.json'), 'utf8'),
) as { tokens: Record<Mode, Record<string, string>>; radius: { control: number; surface: number } };

export function url(
  theme: ThemeId,
  mode: Mode,
  page: string,
  extra: Record<string, string> = {},
  bare = true,
): string {
  const params = new URLSearchParams({ theme, mode, page, ...(bare ? { bare: '1' } : {}), ...extra });
  return `/?${params.toString()}`;
}

/** Collects console errors and uncaught page errors. */
export function watchErrors(page: Page): string[] {
  const errors: string[] = [];
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(`console: ${message.text()}`);
  });
  page.on('pageerror', (error) => errors.push(`pageerror: ${error.message}`));
  return errors;
}

/** Waits for the app to have rendered its page and the fonts to be settled. */
export async function ready(page: Page): Promise<void> {
  await page.locator('main[data-ready="true"]').waitFor();
  await page.evaluate(() => document.fonts.ready.then(() => undefined));
}

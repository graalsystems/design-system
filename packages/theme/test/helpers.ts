// SPDX-License-Identifier: Apache-2.0
import { readFileSync } from 'node:fs';
import type { ResolvedTheme, SourceTheme } from '../src/api.js';
import { resolve } from '../src/resolve.js';

export const readJson = <T = unknown>(relative: string): T =>
  JSON.parse(readFileSync(new URL(relative, import.meta.url), 'utf8')) as T;

export const example = readJson<SourceTheme>('../../../themes/_example/theme.json');

export const clone = <T>(value: T): T => structuredClone(value);

/** A source theme with extra fields. */
export const theme = (extra: Record<string, unknown> = {}): SourceTheme =>
  ({ schema_version: 1, id: 'case', ...extra }) as SourceTheme;

/** Resolves one theme and returns the ids of the violations. */
export const idsOf = (source: SourceTheme, options?: Parameters<typeof resolve>[1]): string[] =>
  [...new Set(resolve([{ theme: source }], options).violations.map((item) => item.id))].sort();

export const resolved = (source: SourceTheme): ResolvedTheme => resolve([{ theme: source }]).theme;

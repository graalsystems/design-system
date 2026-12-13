// SPDX-License-Identifier: Apache-2.0
// Shared loading of the sources of @graalsystems/tokens for the tests (read from src/, not from dist/).
import { readFileSync } from 'node:fs';
import type { Oklch } from '../../src/color/index.js';
import { formatOklch } from '../../src/derive.js';
import { evaluateMode, type RolesFile, type TokenSources } from '../../src/generate.js';
import type { Mode } from '../../src/modes.js';

export const readJson = <T>(relative: string): T =>
  JSON.parse(readFileSync(new URL(relative, import.meta.url), 'utf8')) as T;

export const roles = readJson<RolesFile>('../../src/roles.json');

export const sources: TokenSources = {
  roles,
  dark: readJson('../../src/tokens/roles.dark.json'),
  light: readJson('../../src/tokens/roles.light.json'),
  scales: readJson('../../src/tokens/scales.json'),
};

/**
 * The effective colours of `mode` with `background` replaced by the effective colour of `base`: how the
 * budget measures a tinted badge background (it sits on a surface, `over: [base]`, docs/contract.md section 9).
 */
export const evaluateOver = (
  mode: Mode,
  base: string,
  overrides: Record<string, string> = {},
): Map<string, Oklch> => {
  const effective = evaluateMode(sources, mode, overrides);
  return evaluateMode(sources, mode, {
    ...overrides,
    background: formatOklch(effective.get(base) as Oklch, 6),
  });
};

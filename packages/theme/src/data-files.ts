// SPDX-License-Identifier: Apache-2.0
/**
 * Writes the data a Python implementation needs (docs/contract.md sections 11-13): both schemas, the
 * budget, the roles, defaults and derivations of @graalsystems/tokens, the shipped themes and the conformance
 * suite. Used by the build (`dist/data/`) and by `graal-theme data`.
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import defaults from '@graalsystems/tokens/defaults.json' with { type: 'json' };
import derivations from '@graalsystems/tokens/derivations.json' with { type: 'json' };
import roles from '@graalsystems/tokens/roles.json' with { type: 'json' };
import { buildConformance } from './conformance.js';
import budget from './data/budget.json' with { type: 'json' };
import resolvedSchema from './data/theme.resolved.schema.json' with { type: 'json' };
import sourceSchema from './data/theme.schema.json' with { type: 'json' };
import { bundledShippedThemes } from './shipped.js';

const text = (value: unknown): string => `${JSON.stringify(value, null, 2)}\n`;

/** Writes everything under `outDir` and returns the relative paths written, sorted. */
export function writeDataFiles(outDir: string): string[] {
  const conformance = buildConformance();
  const files: Record<string, unknown> = {
    'theme.schema.json': sourceSchema,
    'theme.resolved.schema.json': resolvedSchema,
    'budget.json': budget,
    'roles.json': roles,
    'defaults.json': defaults,
    'derivations.json': derivations,
    'shipped-themes.json': bundledShippedThemes(),
    'conformance/verdicts.json': conformance.verdicts,
    'conformance/hashes.json': conformance.hashes,
    'conformance/themes.json': conformance.themes,
  };
  for (const item of conformance.cases) files[`conformance/cases/${item.name}.json`] = item;
  for (const [relative, value] of Object.entries(files)) {
    const target = join(outDir, relative);
    mkdirSync(dirname(target), { recursive: true });
    writeFileSync(target, text(value));
  }
  return Object.keys(files).sort();
}

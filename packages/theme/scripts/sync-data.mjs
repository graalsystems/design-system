#!/usr/bin/env node
// SPDX-License-Identifier: Apache-2.0
// Keeps src/data/ (the copies the code imports: tsc cannot import files outside src/) equal to the frozen
// schemas and budget. The copies are formatted by prettier (the frozen originals are prettier-ignored), so
// "equal" means equal as JSON. Also writes src/data/validators.ts, the schemas compiled to code. `--check` only reports drift (exit 1); the unit tests run the same check.
import { spawnSync } from 'node:child_process';
import { copyFileSync, readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { generateValidators, VALIDATORS_FILE } from './gen-validators.mjs';

const here = (relative) => fileURLToPath(new URL(relative, import.meta.url));
const FILES = [
  ['../schema/theme.schema.json', '../src/data/theme.schema.json'],
  ['../schema/theme.resolved.schema.json', '../src/data/theme.resolved.schema.json'],
  ['../budget.json', '../src/data/budget.json'],
];
const json = (relative) => JSON.stringify(JSON.parse(readFileSync(here(relative), 'utf8')));

if (process.argv.includes('--check')) {
  let drift = 0;
  for (const [from, to] of FILES) {
    let same = false;
    try {
      same = json(from) === json(to);
    } catch {
      same = false;
    }
    if (!same) {
      drift += 1;
      process.stderr.write(`sync-data: ${to} differs from ${from}\n`);
    }
  }
  if (readFileSync(VALIDATORS_FILE, 'utf8') !== (await generateValidators())) {
    drift += 1;
    process.stderr.write('sync-data: src/data/validators.ts is not what the schemas compile to\n');
  }
  process.exit(drift > 0 ? 1 : 0);
}

for (const [from, to] of FILES) copyFileSync(here(from), here(to));
writeFileSync(VALIDATORS_FILE, await generateValidators());
const prettier = createRequire(import.meta.url).resolve('prettier/bin/prettier.cjs');
const result = spawnSync(process.execPath, [prettier, '--write', ...FILES.map(([, to]) => here(to))], {
  stdio: 'inherit',
});
process.exit(result.status ?? 1);

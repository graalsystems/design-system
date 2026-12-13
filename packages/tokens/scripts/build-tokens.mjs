#!/usr/bin/env node
// SPDX-License-Identifier: Apache-2.0
// Builds @graalsystems/tokens: compiles src/ with tsc, then writes the generated files of dist/ from
// src/roles.json and the DTCG token files (tokens.css, defaults.json, derivations.json, roles.json).
//
// Plain ESM on purpose: it runs on Node 22 and on Node 24 alike, importing the generation logic from
// the freshly compiled dist/ (the same typed code the tests exercise from src/).
//
//   node scripts/build-tokens.mjs          build
//   node scripts/build-tokens.mjs --check  fail when src/roles-list.ts is stale (writes nothing)
import { execFileSync } from 'node:child_process';
import { copyFileSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const src = (...parts) => join(root, 'src', ...parts);
const dist = (...parts) => join(root, 'dist', ...parts);
const readJson = (file) => JSON.parse(readFileSync(file, 'utf8'));
const writeJson = (file, data) => writeFileSync(file, `${JSON.stringify(data, null, 2)}\n`);
const check = process.argv.includes('--check');

const require = createRequire(import.meta.url);
const tsc = require.resolve('typescript/bin/tsc');
const version = readJson(join(root, 'package.json')).version;

// 1. The compiled generator (a first pass compiles it; the second pass below re-compiles with the
//    refreshed roles list, which only matters when roles.json changed).
const compile = () => {
  rmSync(dist(), { recursive: true, force: true });
  execFileSync(process.execPath, [tsc, '-p', join(root, 'tsconfig.build.json')], {
    cwd: root,
    stdio: 'inherit',
  });
};
compile();
const generate = await import(pathToFileURL(dist('generate.js')).href);

const roles = readJson(src('roles.json'));
const rolesList = generate.buildRolesList(roles);
const listFile = src('roles-list.ts');
const current = readFileSync(listFile, 'utf8');
if (current !== rolesList) {
  if (check) {
    process.stderr.write(
      'build-tokens: src/roles-list.ts is out of date (run pnpm -C packages/tokens build)\n',
    );
    process.exit(1);
  }
  writeFileSync(listFile, rolesList);
  compile();
}
if (check) {
  process.stdout.write('build-tokens: src/roles-list.ts up to date\n');
  process.exit(0);
}

// 2. The generated data and CSS.
const sources = {
  roles,
  dark: readJson(src('tokens', 'roles.dark.json')),
  light: readJson(src('tokens', 'roles.light.json')),
  scales: readJson(src('tokens', 'scales.json')),
};
writeFileSync(dist('tokens.css'), generate.buildTokensCss(sources, version));
writeJson(dist('defaults.json'), generate.buildDefaults(sources));
writeJson(dist('derivations.json'), generate.buildDerivations(roles));
writeJson(dist('css-values.json'), generate.buildCssValues(sources));
copyFileSync(src('roles.json'), dist('roles.json'));

process.stdout.write(
  `build-tokens: ${roles.roles.length} roles, dist/{tokens.css,defaults.json,derivations.json,css-values.json,roles.json,index.js} written\n`,
);

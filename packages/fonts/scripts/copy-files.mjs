// SPDX-License-Identifier: Apache-2.0
// Copies the latin variable-weight woff2 files of Geist and Geist Mono out of the installed
// @fontsource-variable packages into `files/`, so that consumers without a CSS bundler (Keycloak
// templates, a standalone stylesheet) can reference them by path. Usage: node scripts/copy-files.mjs
import { copyFileSync, mkdirSync, rmSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const require = createRequire(join(root, 'package.json'));

export const FILES = [
  ['@fontsource-variable/geist', 'geist-latin-wght-normal.woff2'],
  ['@fontsource-variable/geist-mono', 'geist-mono-latin-wght-normal.woff2'],
];

const target = join(root, 'files');
rmSync(target, { recursive: true, force: true });
mkdirSync(target, { recursive: true });
for (const [pkg, file] of FILES) {
  const packageDir = dirname(require.resolve(`${pkg}/package.json`));
  copyFileSync(join(packageDir, 'files', file), join(target, file));
  console.log(`copied ${pkg}/files/${file}`);
}

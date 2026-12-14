#!/usr/bin/env node
// SPDX-License-Identifier: Apache-2.0
// Set ONE version on every workspace package (packages/*, apps/*): the packages advance together.
//
//   node scripts/version.mjs 0.1.0          write the version
//   node scripts/version.mjs --check        exit 1 unless every package carries the same version
//   node scripts/version.mjs --check 0.1.0  exit 1 unless every package carries exactly 0.1.0
//
// Inter-package dependencies are `workspace:*`: pnpm replaces them by the exact version when packing.
import { readdirSync, readFileSync, writeFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
const SEMVER = /^\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?(?:\+[0-9A-Za-z.-]+)?$/;

const args = process.argv.slice(2);
const check = args.includes('--check');
const version = args.find((a) => !a.startsWith('--'));
if (args.some((a) => a.startsWith('--') && a !== '--check')) fail('unknown option');
if (!check && !version) fail('usage: node scripts/version.mjs <version> | --check [version]');
if (version && !SEMVER.test(version)) fail(`"${version}" is not a semantic version`);

function fail(message) {
  process.stderr.write(`version: ${message}\n`);
  process.exit(1);
}

const manifests = [];
for (const group of ['packages', 'apps']) {
  const dir = join(root, group);
  if (!existsSync(dir)) continue;
  for (const entry of readdirSync(dir).sort()) {
    const file = join(dir, entry, 'package.json');
    if (existsSync(file)) manifests.push({ file, label: `${group}/${entry}` });
  }
}

if (check) {
  const seen = new Map();
  for (const { file, label } of manifests) seen.set(label, JSON.parse(readFileSync(file, 'utf8')).version);
  const versions = new Set(seen.values());
  const wrong = version ? [...seen].filter(([, v]) => v !== version) : [];
  if (versions.size > 1 || wrong.length > 0) {
    for (const [label, v] of seen) process.stderr.write(`  ${label}  ${v}\n`);
    fail(version ? `not every package is at ${version}` : 'packages are not all at the same version');
  }
  process.stdout.write(`version: ${manifests.length} packages at ${[...versions][0]}\n`);
} else {
  for (const { file, label } of manifests) {
    const raw = readFileSync(file, 'utf8');
    const json = JSON.parse(raw);
    const indent = /^(\s+)"/m.exec(raw)?.[1] ?? '  ';
    json.version = version;
    writeFileSync(file, `${JSON.stringify(json, null, indent)}${raw.endsWith('\n') ? '\n' : ''}`);
    process.stdout.write(`  ${label} -> ${version}\n`);
  }
  process.stdout.write(`version: ${manifests.length} packages set to ${version}\n`);
}

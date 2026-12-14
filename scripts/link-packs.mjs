#!/usr/bin/env node
// SPDX-License-Identifier: Apache-2.0
// Consume the design system's packed tarballs from another workspace BEFORE the first npm publication.
//
//   node link-packs.mjs <workspace-root> [--npm] [--undo] [--no-install]
//
// Prerequisite, from the design-system repository: `pnpm -r pack --pack-destination .packs`.
//
// Default (pnpm): writes a marked block of `overrides` into <root>/pnpm-workspace.yaml that points
// every `@graalsystems/*` package at `file:<.packs>/<tarball>`, then runs `pnpm install --no-frozen-lockfile`.
// Overrides are required: a tarball depends on other, unpublished `@graalsystems/*` packages.
//
//   # >>> link-packs (managed by scripts/link-packs.mjs, remove with --undo)
//   overrides:
//     "@graalsystems/theme": file:/home/user/design-system/.packs/graalsystems-theme-0.1.0.tgz
//   # <<< link-packs
//
// If the file already has a top-level `overrides:` mapping, only the entries are wrapped by the
// markers and inserted right under that key (the YAML stays valid).
//
// --npm: same idea for an npm project, in <root>/package.json (`overrides`). JSON has no comments, so
// the marker is a top-level `"//link-packs"` key that records what was added (and the values it
// replaced); then runs `npm install`.
//
// --undo: removes the block (or the npm overrides and the marker key) and restores the lockfile
// (pnpm-lock.yaml, or package-lock.json with --npm) from git HEAD. `package.json` dependencies are not
// touched: they keep their final `"@graalsystems/x": "0.1.0"` specifications.
//
// --no-install: write (or undo) the files without running the package manager.
// Environment: PACKS_DIR overrides the tarball folder (default: <design-system>/.packs).
import { execFileSync } from 'node:child_process';
import { existsSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const START = '# >>> link-packs (managed by scripts/link-packs.mjs, remove with --undo)';
const END = '# <<< link-packs';
const NPM_MARKER = '//link-packs';

const argv = process.argv.slice(2);
const flags = new Set(argv.filter((a) => a.startsWith('--')));
const positional = argv.filter((a) => !a.startsWith('--'));
const known = new Set(['--npm', '--undo', '--no-install']);
for (const flag of flags) {
  if (!known.has(flag)) fail(`unknown option ${flag}`);
}
if (positional.length !== 1) {
  fail('usage: node link-packs.mjs <workspace-root> [--npm] [--undo] [--no-install]');
}
const root = resolve(positional[0]);
const npm = flags.has('--npm');
const undo = flags.has('--undo');
const install = !flags.has('--no-install');
const here = dirname(fileURLToPath(import.meta.url));
const packsDir = resolve(process.env.PACKS_DIR ?? join(here, '..', '.packs'));

function fail(message) {
  process.stderr.write(`link-packs: ${message}\n`);
  process.exit(1);
}
function run(cmd, args) {
  process.stdout.write(`$ ${cmd} ${args.join(' ')}\n`);
  execFileSync(cmd, args, { cwd: root, stdio: 'inherit' });
}
if (!existsSync(root)) fail(`${root} does not exist`);

// ---------------------------------------------------------------------------------------------
// Tarballs -> { "@graalsystems/x": "/abs/file.tgz" }
// ---------------------------------------------------------------------------------------------
const semverKey = (v) => v.split(/[.+-]/).map((p) => (/^\d+$/.test(p) ? Number(p) : -1));
function newer(a, b) {
  const ka = semverKey(a);
  const kb = semverKey(b);
  for (let i = 0; i < Math.max(ka.length, kb.length); i++) {
    const d = (ka[i] ?? 0) - (kb[i] ?? 0);
    if (d !== 0) return d > 0;
  }
  return false;
}

function readManifest(tgz) {
  try {
    const out = execFileSync('tar', ['-xzOf', tgz, 'package/package.json'], { encoding: 'utf8' });
    const { name, version, private: isPrivate } = JSON.parse(out);
    return { name, version, isPrivate: isPrivate === true };
  } catch {
    return null;
  }
}

function collectPacks() {
  if (!existsSync(packsDir)) {
    fail(
      `${packsDir} does not exist: run \`pnpm -r pack --pack-destination .packs\` in the design-system repository`,
    );
  }
  const best = new Map();
  for (const file of readdirSync(packsDir)) {
    if (!file.endsWith('.tgz')) continue;
    const path = join(packsDir, file);
    const manifest = readManifest(path);
    if (!manifest || manifest.isPrivate || !manifest.name?.startsWith('@')) continue; // skips apps/docs
    const known = best.get(manifest.name);
    if (!known || newer(manifest.version, known.version))
      best.set(manifest.name, { path, version: manifest.version });
  }
  if (best.size === 0) fail(`no scoped tarball in ${packsDir}`);
  return [...best.entries()].sort(([a], [b]) => a.localeCompare(b));
}

// ---------------------------------------------------------------------------------------------
// pnpm: marked block in pnpm-workspace.yaml
// ---------------------------------------------------------------------------------------------
const stripBlock = (text) => {
  const lines = text.split('\n');
  const out = [];
  let skipping = false;
  for (const line of lines) {
    if (line.trim() === START) skipping = true;
    else if (skipping && line.trim() === END) skipping = false;
    else if (!skipping) out.push(line);
  }
  if (skipping) fail('unterminated link-packs block (missing end marker)');
  return out.join('\n');
};

function pnpmApply(packs) {
  const file = join(root, 'pnpm-workspace.yaml');
  const current = existsSync(file) ? stripBlock(readFileSync(file, 'utf8')) : '';
  const entries = packs.map(([name, { path }]) => `  "${name}": file:${path}`);
  const lines = current.split('\n');
  const overridesAt = lines.findIndex((l) => /^overrides:\s*(#.*)?$/.test(l));
  let next;
  if (overridesAt >= 0) {
    lines.splice(overridesAt + 1, 0, `  ${START}`, ...entries, `  ${END}`);
    next = lines.join('\n');
  } else {
    const base = current.replace(/\s*$/, '');
    next = `${base}${base ? '\n\n' : ''}${START}\noverrides:\n${entries.join('\n')}\n${END}\n`;
  }
  writeFileSync(file, next.endsWith('\n') ? next : `${next}\n`);
  process.stdout.write(`link-packs: ${packs.length} overrides written to ${file}\n`);
}

function pnpmUndo() {
  const file = join(root, 'pnpm-workspace.yaml');
  if (!existsSync(file)) return;
  const text = readFileSync(file, 'utf8');
  if (!text.includes(START)) {
    process.stdout.write('link-packs: no block to remove\n');
    return;
  }
  // Markers indented under an existing `overrides:` key are matched on their trimmed text.
  const stripped = stripBlock(text).replace(/\n{2,}$/, '\n');
  if (stripped.trim() === '') rmSync(file);
  else writeFileSync(file, stripped.endsWith('\n') ? stripped : `${stripped}\n`);
  process.stdout.write(`link-packs: block removed from ${file}\n`);
}

// ---------------------------------------------------------------------------------------------
// npm: overrides in package.json, recorded by the "//link-packs" key
// ---------------------------------------------------------------------------------------------
function readPackageJson() {
  const file = join(root, 'package.json');
  if (!existsSync(file)) fail(`${file} does not exist (--npm needs a package.json)`);
  const raw = readFileSync(file, 'utf8');
  const indent = /^(\s+)"/m.exec(raw)?.[1] ?? '  ';
  return { file, json: JSON.parse(raw), indent, eol: raw.endsWith('\n') ? '\n' : '' };
}
const writePackageJson = ({ file, json, indent, eol }) =>
  writeFileSync(file, `${JSON.stringify(json, null, indent)}${eol}`);

function npmUndoInto(pkg) {
  const record = pkg.json[NPM_MARKER];
  if (!record) return false;
  const overrides = pkg.json.overrides ?? {};
  for (const [name, previous] of Object.entries(record)) {
    if (previous === null) delete overrides[name];
    else overrides[name] = previous;
  }
  if (Object.keys(overrides).length === 0) delete pkg.json.overrides;
  else pkg.json.overrides = overrides;
  delete pkg.json[NPM_MARKER];
  return true;
}

function npmApply(packs) {
  const pkg = readPackageJson();
  npmUndoInto(pkg); // idempotent: re-running replaces the previous record
  const overrides = pkg.json.overrides ?? {};
  const record = {};
  for (const [name, { path }] of packs) {
    record[name] = typeof overrides[name] === 'string' ? overrides[name] : null;
    overrides[name] = `file:${path}`;
  }
  pkg.json.overrides = overrides;
  pkg.json[NPM_MARKER] = record;
  writePackageJson(pkg);
  process.stdout.write(`link-packs: ${packs.length} overrides written to ${pkg.file}\n`);
}

function npmUndo() {
  const pkg = readPackageJson();
  if (!npmUndoInto(pkg)) {
    process.stdout.write('link-packs: no overrides to remove\n');
    return;
  }
  writePackageJson(pkg);
  process.stdout.write(`link-packs: overrides removed from ${pkg.file}\n`);
}

// ---------------------------------------------------------------------------------------------
const lockfile = npm ? 'package-lock.json' : 'pnpm-lock.yaml';
if (undo) {
  if (npm) npmUndo();
  else pnpmUndo();
  try {
    execFileSync('git', ['checkout', 'HEAD', '--', lockfile], { cwd: root, stdio: 'pipe' });
    process.stdout.write(`link-packs: ${lockfile} restored from HEAD\n`);
  } catch {
    process.stdout.write(
      `link-packs: ${lockfile} not restored (not tracked at HEAD, or not a git checkout)\n`,
    );
  }
} else {
  const packs = collectPacks();
  if (npm) npmApply(packs);
  else pnpmApply(packs);
  if (install) {
    if (npm) run('npm', ['install']);
    else run('pnpm', ['install', '--no-frozen-lockfile']);
  }
}

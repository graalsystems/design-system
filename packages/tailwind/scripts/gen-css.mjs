#!/usr/bin/env node
// SPDX-License-Identifier: Apache-2.0
// Generates the per-role lines of the CSS files from packages/tokens/src/roles.json.
//
// Each generated span sits between `/* gen:<name>:begin */` and `/* gen:<name>:end */` in a hand-written
// file; everything outside the markers is edited by hand. `node scripts/gen-css.mjs` rewrites the spans,
// `--check` fails when a committed file differs (test/drift.test.ts runs the same comparison).
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const packageRoot = fileURLToPath(new URL('..', import.meta.url));
const rolesPath = fileURLToPath(new URL('../../tokens/src/roles.json', import.meta.url));

/** The utility names of the tranibor layer that stay out of it: they mean something else in the preset. */
export const TRANIBOR_COLLIDING = (name) =>
  name === 'accent' || name.startsWith('accent-') || name === 'danger' || name === 'info';

/** Files that hold generated spans. */
export const FILES = ['preset.css', 'compat/lacydon.css', 'compat/tranibor.css'];

export function loadRoles() {
  return JSON.parse(readFileSync(rolesPath, 'utf8'));
}

const line = (indent, name, value) => `${indent}--${name}: ${value};`;

/** The utility name a tranibor token has: `running-solid` is the colour `running`. */
export const traniborUtilityName = (key) => key.replace(/-solid$/, '');

/** @returns {Record<string, string>} the text of every generated span, keyed by span name. */
export function render(roles = loadRoles()) {
  const roleNames = roles.roles.map((r) => r.name);
  const lacydon = roles.legacy.lacydon;
  const tranibor = roles.legacy.tranibor;
  const out = {};

  out['colors'] = roleNames.map((n) => line('  ', `color-${n}`, `var(--g-${n})`)).join('\n');

  // Names the preset already serves, with the role each one reads.
  const presetNames = new Map(roleNames.map((n) => [n, n]));
  for (const [k, role] of Object.entries(lacydon)) if (!k.startsWith('signal')) presetNames.set(k, role);

  out['lacydon-theme'] = Object.entries(lacydon)
    .filter(([k]) => k.startsWith('signal'))
    .map(([k, role]) => line('  ', `color-${k}`, `var(--g-${role})`))
    .join('\n');
  out['lacydon-vars'] = Object.entries(lacydon)
    .map(([k, role]) => line('    ', `color-${k}`, `var(--g-${role})`))
    .join('\n');

  out['tranibor-vars'] = Object.entries(tranibor)
    .map(([k, role]) => line('    ', `tranibor-${k}`, `var(--g-${role})`))
    .join('\n');

  const emitted = [];
  for (const [key, role] of Object.entries(tranibor)) {
    const name = traniborUtilityName(key);
    if (TRANIBOR_COLLIDING(name)) continue;
    if (presetNames.get(name) === role) continue; // the preset serves it, same meaning
    if (presetNames.has(name))
      throw new Error(`tranibor name "${name}" differs from the preset's: declare it colliding`);
    emitted.push(line('  ', `color-${name}`, `var(--g-${role})`));
  }
  out['tranibor-theme'] = emitted.join('\n');
  return out;
}

/** Replaces the spans of `text` with the generated ones. Throws if a marker is missing. */
export function applySpans(text, spans) {
  let result = text;
  for (const [name, body] of Object.entries(spans)) {
    const begin = `/* gen:${name}:begin */`;
    const end = `/* gen:${name}:end */`;
    const b = result.indexOf(begin);
    const e = result.indexOf(end);
    if (b === -1 && e === -1) continue;
    if (b === -1 || e === -1 || e < b) throw new Error(`unbalanced markers for span "${name}"`);
    const indent = /([ \t]*)$/.exec(result.slice(0, b))?.[1] ?? '';
    result = `${result.slice(0, b)}${begin}\n${body}\n${indent}${result.slice(e)}`;
  }
  return result;
}

export function expected(file, spans = render()) {
  const text = readFileSync(`${packageRoot}${file}`, 'utf8');
  return applySpans(text, spans);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const check = process.argv.includes('--check');
  let drift = false;
  for (const file of FILES) {
    const current = readFileSync(`${packageRoot}${file}`, 'utf8');
    const next = expected(file);
    if (current === next) continue;
    if (check) {
      drift = true;
      console.error(`gen-css: ${file} is out of date, run \`node scripts/gen-css.mjs\``);
    } else {
      writeFileSync(`${packageRoot}${file}`, next);
      console.log(`gen-css: ${file} written`);
    }
  }
  if (drift) process.exit(1);
}

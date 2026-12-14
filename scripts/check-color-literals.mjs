#!/usr/bin/env node
// SPDX-License-Identifier: Apache-2.0
// Guard "colours only through roles" for what ESLint does not see: CSS, HTML, SVG, MD(X), JSON and
// MJML under the scanned roots. TS and TSX are covered by ESLint (`no-restricted-syntax`,
// eslint.config.js).
//
// Scanned: packages/react, packages/outputs/src, apps/docs.
// Allowed to hold colour values (the source of colours, a theme, a logo): ALLOWLIST below.
// Usage: node scripts/check-color-literals.mjs  (exit code 1 when a hard-coded colour is found)
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { extname, join, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const repoRoot = fileURLToPath(new URL('..', import.meta.url));
const SCAN_ROOTS = ['packages/react', 'packages/outputs/src', 'apps/docs'];
/** Glob patterns (`*` = within a segment, `**` = across segments), relative to the repository root. */
const ALLOWLIST = ['packages/tokens/src/tokens/*.json', 'themes/**/theme.json', 'packages/brand/logos/*.svg'];
const EXTENSIONS = new Set(['.astro', '.css', '.html', '.json', '.md', '.mdx', '.mjml', '.svg']);
// AGENTS.md and CLAUDE.md QUOTE the rule: scanning them would fail the check on its own documentation.
const SKIP_BASENAMES = new Set(['AGENTS.md', 'CLAUDE.md']);
const SKIP_DIRS = new Set(['node_modules', 'dist', 'coverage', 'playwright-report', 'test-results', '.vite']);

const COLOR_FN = /\b(?:rgba?|hsla?|hwb|lab|lch|oklab|oklch)\(/;
// A hex in a value (after ":", '="', "(" or a comma), not an #id selector.
const HEX_VALUE = /(?:[:=(,]\s*["']?|\s)#(?:[0-9a-fA-F]{8}|[0-9a-fA-F]{6}|[0-9a-fA-F]{3,4})\b/;
const NAMED_FILL =
  /\b(?:fill|stroke|stop-color|flood-color|lighting-color)\s*[:=]\s*["']?(?!none|currentColor|url|inherit|transparent|var\()[a-z]+/i;

function globToRegExp(glob) {
  let source = '';
  for (let i = 0; i < glob.length; i++) {
    const ch = glob[i];
    if (ch === '*' && glob[i + 1] === '*') {
      source += '.*';
      i += glob[i + 2] === '/' ? 2 : 1;
    } else if (ch === '*') source += '[^/]*';
    else source += ch.replace(/[.+?^${}()|[\]\\]/g, '\\$&');
  }
  return new RegExp(`^${source}$`);
}
const allowed = ALLOWLIST.map(globToRegExp);
const isAllowed = (rel) => allowed.some((pattern) => pattern.test(rel));

function* walk(dir) {
  let entries;
  try {
    entries = readdirSync(dir);
  } catch {
    return; // a root that does not exist yet (package not implemented)
  }
  for (const entry of entries) {
    if (SKIP_DIRS.has(entry)) continue;
    const full = join(dir, entry);
    if (statSync(full).isDirectory()) yield* walk(full);
    else if (EXTENSIONS.has(extname(entry)) && !SKIP_BASENAMES.has(entry)) yield full;
  }
}

const stripCssComments = (text) => text.replace(/\/\*[\s\S]*?\*\//g, (m) => m.replace(/[^\n]/g, ' '));
const stripHtmlComments = (text) => text.replace(/<!--[\s\S]*?-->/g, (m) => m.replace(/[^\n]/g, ' '));

const problems = [];
let scanned = 0;
for (const scanRoot of SCAN_ROOTS) {
  for (const file of walk(join(repoRoot, scanRoot))) {
    const rel = relative(repoRoot, file).split(sep).join('/');
    if (isAllowed(rel)) continue;
    scanned += 1;
    const raw = readFileSync(file, 'utf8');
    const text = extname(file) === '.css' ? stripCssComments(raw) : stripHtmlComments(stripCssComments(raw));
    text.split('\n').forEach((line, index) => {
      const hit =
        COLOR_FN.exec(line) ??
        HEX_VALUE.exec(line) ??
        (extname(file) === '.svg' ? NAMED_FILL.exec(line) : null);
      if (hit) problems.push(`${rel}:${index + 1}  ${line.trim().slice(0, 120)}`);
    });
  }
}

if (problems.length > 0) {
  process.stderr.write(
    `Hard-coded colours outside the allowlist (${problems.length}). Use a role instead:\n${problems.map((p) => `  ${p}`).join('\n')}\n`,
  );
  process.exit(1);
}
process.stdout.write(`check-color-literals: no hard-coded colour in ${scanned} scanned files.\n`);

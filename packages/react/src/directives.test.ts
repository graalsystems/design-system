// SPDX-License-Identifier: Apache-2.0
import { execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { mkdtempSync, readdirSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const SRC = join(ROOT, 'src');

const sources = readdirSync(SRC)
  .filter((name) => /\.tsx?$/.test(name) && !/\.test\.tsx?$/.test(name) && name !== 'index.ts')
  .sort();

/** The first statement of a file, comments and blank lines skipped. */
function firstStatement(text: string): string {
  const withoutBlocks = text.replace(/\/\*[\s\S]*?\*\//g, '');
  for (const line of withoutBlocks.split('\n')) {
    const trimmed = line.trim();
    if (trimmed === '' || trimmed.startsWith('//')) continue;
    return trimmed;
  }
  return '';
}

const hasDirective = (text: string) => /^(['"])use client\1;?$/.test(firstStatement(text));

/** Comments stripped, so that a word in a comment never counts. */
function code(text: string): string {
  return text.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');
}

/**
 * Does the module need to run on the client? It imports a client-only library (radix-ui, cmdk,
 * sonner), calls a hook or creates a context, or builds an event handler (a server component cannot
 * hand a function to a DOM element).
 */
function needsClient(text: string): boolean {
  const body = code(text);
  return (
    /from '(?:radix-ui|cmdk|sonner)'/.test(body) ||
    /\b(?:React\.)?use[A-Z]\w*\(/.test(body) ||
    /\bcreateContext\(/.test(body) ||
    /\bon[A-Z]\w*=\{\s*(?:\([^)]*\)\s*=>|\w+\s*=>|async\b|function\b|\w+\s*\?)/.test(body)
  );
}

/** Modules that E.2 of the plan names as purely presentational: no directive, ever. */
const PRESENTATIONAL = [
  'card.tsx',
  'table.tsx',
  'heading.tsx',
  'eyebrow.tsx',
  'lead.tsx',
  'stat.tsx',
  'dot.tsx',
  'kbd.tsx',
  'skeleton.tsx',
];

describe('"use client" in the sources', () => {
  it('finds the modules', () => {
    expect(sources.length).toBeGreaterThan(50);
  });

  it.each(sources)('%s: starts with the directive exactly when it needs the client', (name) => {
    const text = readFileSync(join(SRC, name), 'utf8');
    expect(hasDirective(text), `${name} ${needsClient(text) ? 'needs' : 'must not have'} "use client"`).toBe(
      needsClient(text),
    );
  });

  it.each(PRESENTATIONAL)('%s is presentational: no directive', (name) => {
    expect(hasDirective(readFileSync(join(SRC, name), 'utf8'))).toBe(false);
  });

  it('the directive comes before any import', () => {
    for (const name of sources) {
      const text = readFileSync(join(SRC, name), 'utf8');
      if (text.includes("'use client'")) expect(hasDirective(text), name).toBe(true);
    }
  });

  it('every file carries the SPDX header on its first line', () => {
    for (const name of sources) {
      expect(readFileSync(join(SRC, name), 'utf8').split('\n')[0], name).toBe(
        '// SPDX-License-Identifier: Apache-2.0',
      );
    }
  });
});

describe('"use client" in the built files', () => {
  let out = '';

  beforeAll(() => {
    // Builds into a temporary directory: the test does not depend on `dist` being fresh.
    out = mkdtempSync(join(tmpdir(), 'graal-react-dist-'));
    const tsc = createRequire(import.meta.url).resolve('typescript/bin/tsc');
    execFileSync(process.execPath, [tsc, '-p', 'tsconfig.build.json', '--outDir', out], {
      cwd: ROOT,
      stdio: 'pipe',
    });
  }, 120_000);

  afterAll(() => {
    if (out) rmSync(out, { recursive: true, force: true });
  });

  it('emits one file and one declaration per source module', () => {
    const files = new Set(readdirSync(out));
    for (const name of sources) {
      const base = name.replace(/\.tsx?$/, '');
      expect(files.has(`${base}.js`), `${base}.js`).toBe(true);
      expect(files.has(`${base}.d.ts`), `${base}.d.ts`).toBe(true);
    }
  });

  it('keeps the directive of each client module, and only those', () => {
    for (const name of sources) {
      const source = readFileSync(join(SRC, name), 'utf8');
      const built = readFileSync(join(out, name.replace(/\.tsx?$/, '.js')), 'utf8');
      expect(hasDirective(built), `built ${name}`).toBe(hasDirective(source));
    }
  });
});

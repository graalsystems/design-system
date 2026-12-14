// SPDX-License-Identifier: Apache-2.0
// (e) Experiment: is an `@source "./dist"` written in a stylesheet imported from another package directory
// resolved relative to THAT stylesheet? This is how @graalsystems/react/styles.css will point Tailwind at the
// components' compiled classes. A temporary tree stands in for node_modules/@graalsystems/react.
import { createRequire } from 'node:module';
import { mkdirSync, mkdtempSync, realpathSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { build } from '../scripts/css-utils.mjs';
import { packageRoot } from './helpers.js';

let root: string;
let app: string;
let lib: string;

beforeAll(() => {
  root = realpathSync(mkdtempSync(join(tmpdir(), 'graal-source-')));
  app = join(root, 'app');
  lib = join(app, 'node_modules', '@graalsystems', 'react');
  mkdirSync(join(lib, 'dist'), { recursive: true });
  mkdirSync(join(app, 'src'), { recursive: true });
  // The library's stylesheet and its compiled output; the class below exists nowhere else.
  writeFileSync(join(lib, 'styles.css'), '@source "./dist";\n');
  writeFileSync(join(lib, 'dist', 'button.js'), 'export const c = "bg-card text-2xs rounded-control";\n');
  writeFileSync(join(app, 'src', 'page.js'), 'export const c = "underline";\n');
  writeFileSync(join(app, 'app.css'), '@import "tailwindcss";\n@import "@graalsystems/react/styles.css";\n');
});

afterAll(() => rmSync(root, { recursive: true, force: true }));

describe('@source in an imported stylesheet', () => {
  it('is resolved relative to the imported file, not to the importing stylesheet', async () => {
    // `@graalsystems/react` is resolved from the app's node_modules, as a package manager lays it out.
    const css = `@import "tailwindcss" source(none);\n@import "${join(lib, 'styles.css')}";\n`;
    const { compiler } = await build(css, packageRoot);
    expect(compiler.sources).toEqual([{ base: lib, pattern: './dist', negated: false }]);
  });

  it('resolves a bare package specifier from node_modules the same way', async () => {
    const nm = join(app, 'node_modules');
    const twDir = join(createRequire(import.meta.url).resolve('tailwindcss/package.json'), '..');
    symlinkSync(twDir, join(nm, 'tailwindcss'));
    const { compiler } = await build(
      '@import "tailwindcss" source(none);\n@import "@graalsystems/react/styles.css";\n',
      app,
    );
    expect(compiler.sources).toEqual([{ base: lib, pattern: './dist', negated: false }]);
  });

  it('makes the scanner read the library output, which automatic detection skips in node_modules', async () => {
    // @tailwindcss/oxide is a dependency of @tailwindcss/node, not of this package: resolve it from there.
    const nodeEntry = realpathSync(createRequire(import.meta.url).resolve('@tailwindcss/node'));
    const { Scanner } = createRequire(nodeEntry)('@tailwindcss/oxide') as {
      Scanner: new (o: { sources: { base: string; pattern: string; negated: boolean }[] }) => {
        scan(): string[];
      };
    };
    const { compiler } = await build(
      '@import "tailwindcss" source(none);\n@import "@graalsystems/react/styles.css";\n',
      app,
    );
    const withSource = new Scanner({ sources: compiler.sources }).scan();
    expect(withSource).toEqual(expect.arrayContaining(['bg-card', 'text-2xs', 'rounded-control']));
    // Control: the same directory reached by automatic detection (no `@source`) is not scanned.
    const automatic = new Scanner({ sources: [{ base: app, pattern: '**/*', negated: false }] }).scan();
    expect(automatic).toContain('underline');
    expect(automatic).not.toContain('rounded-control');
  });
});

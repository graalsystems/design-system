// SPDX-License-Identifier: Apache-2.0
import { existsSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const root = join(fileURLToPath(new URL('.', import.meta.url)), '..');
const WOFF2 = ['geist-latin-wght-normal.woff2', 'geist-mono-latin-wght-normal.woff2'];

type Manifest = { exports: Record<string, string>; files: string[]; scripts: Record<string, string> };
const manifest = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8')) as Manifest;

describe('@graalsystems/fonts files (run `pnpm build` first)', () => {
  it.each(WOFF2)('exports %s as a real woff2 file', (name) => {
    const path = join(root, 'files', name);
    expect(existsSync(path), `${path} is missing: run pnpm -C packages/fonts build`).toBe(true);
    expect(statSync(path).size).toBeGreaterThan(10_000);
    expect(readFileSync(path).subarray(0, 4).toString('latin1')).toBe('wOF2');
  });

  it('ships the OFL licence with the Geist copyright line', () => {
    const text = readFileSync(join(root, 'LICENSE-OFL.txt'), 'utf8');
    expect(text).toMatch(/Copyright 2024 The Geist Project Authors/);
    expect(text).toMatch(/SIL OPEN FONT LICENSE Version 1\.1/);
  });

  it('exposes every shipped path through exports and files', () => {
    expect(manifest.exports['./fonts.css']).toBe('./fonts.css');
    expect(manifest.exports['./files/*']).toBe('./files/*');
    expect(manifest.exports['./LICENSE-OFL.txt']).toBe('./LICENSE-OFL.txt');
    expect(manifest.files).toEqual(expect.arrayContaining(['fonts.css', 'files', 'LICENSE-OFL.txt']));
  });
});

describe('fonts.css', () => {
  const css = readFileSync(join(root, 'fonts.css'), 'utf8');

  it('imports the two self-hosted variable fonts', () => {
    expect(css).toContain('@import "@fontsource-variable/geist/wght.css";');
    expect(css).toContain('@import "@fontsource-variable/geist-mono/wght.css";');
  });

  it('references no remote URL', () => {
    expect(css).not.toMatch(/https?:\/\//i);
    expect(css).not.toMatch(/(^|[^:])\/\/[a-z0-9.-]+\.[a-z]{2,}/i);
    expect(css).not.toMatch(/url\(/i);
  });

  it('carries the SPDX header', () => {
    expect(css.startsWith('/* SPDX-License-Identifier: Apache-2.0 */')).toBe(true);
  });
});

describe('the build script', () => {
  it('is wired as the package build', () => {
    expect(manifest.scripts['build']).toBe('node scripts/copy-files.mjs');
  });
});

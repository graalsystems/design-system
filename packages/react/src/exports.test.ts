// SPDX-License-Identifier: Apache-2.0
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const pkg = JSON.parse(readFileSync(join(ROOT, 'package.json'), 'utf8')) as {
  exports: Record<string, string | { types: string; default: string }>;
  files: string[];
};

const modules = readdirSync(join(ROOT, 'src'))
  .filter((name) => /\.tsx?$/.test(name) && !/\.test\.tsx?$/.test(name) && name !== 'index.ts')
  .map((name) => name.replace(/\.tsx?$/, ''))
  .sort();

describe('package.json exports', () => {
  it('has one subpath per module, plus ".", the stylesheet and package.json', () => {
    const expected = ['.', './package.json', './styles.css', ...modules.map((m) => `./${m}`)].sort();
    expect(Object.keys(pkg.exports).sort()).toEqual(expected);
  });

  it('exposes the three documented entries', () => {
    for (const key of ['./cn', './labels', './styles.css']) expect(pkg.exports[key], key).toBeDefined();
  });

  it('points each module at its built file and declaration', () => {
    for (const m of modules) {
      expect(pkg.exports[`./${m}`]).toEqual({ types: `./dist/${m}.d.ts`, default: `./dist/${m}.js` });
    }
  });

  it('the barrel re-exports every module', () => {
    const barrel = readFileSync(join(ROOT, 'src', 'index.ts'), 'utf8');
    for (const m of modules) expect(barrel, m).toContain(`export * from './${m}.js';`);
  });

  it('ships the stylesheet, which makes Tailwind scan the build', () => {
    expect(pkg.files).toEqual(expect.arrayContaining(['dist', 'styles.css']));
    expect(existsSync(join(ROOT, 'styles.css'))).toBe(true);
    expect(readFileSync(join(ROOT, 'styles.css'), 'utf8')).toContain('@source "./dist";');
  });
});

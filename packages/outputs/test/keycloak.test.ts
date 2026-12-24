// SPDX-License-Identifier: Apache-2.0
import { createHash } from 'node:crypto';
import { readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { SUN_GRADIENT } from '@graalsystems/brand';
import { listFiles } from '../src/files.js';
import { graphiteLogo, keycloakColours } from '../src/keycloak.js';
import { loadTheme } from '../src/theme-load.js';
import { cli, tempDir } from './helpers.js';

const fixture = fileURLToPath(new URL('./fixtures/keycloak-graal-night/', import.meta.url));
const expectedDir = join(fixture, 'login');
const messagesDir = join(expectedDir, 'messages');

/** The theme the fixture was copied from: Keycloak's `locales=` line is a template choice, not a theme's. */
const ARGS = ['--name', 'graal', '--messages', messagesDir, '--locales', 'fr,en'];

/** Comments out, blank lines out: what is left is the structure that must be identical. */
const withoutComments = (text: string): string =>
  text
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .split('\n')
    .filter((line) => !line.trim().startsWith('#'))
    .map((line) => line.trimEnd())
    .filter((line) => line.trim() !== '')
    .join('\n');

const tokensBlock = (css: string): string => {
  const start = css.indexOf('*/', css.indexOf('<graal-tokens>')) + 2;
  return css.slice(start, css.indexOf('/* </graal-tokens> */'));
};

describe('keycloak output for graal-night against the fixture copied from the former theme', () => {
  const out = tempDir();
  const generated = join(out, 'graal', 'login');

  beforeAll(async () => {
    const result = await cli('keycloak', '--theme', 'graal-night', ...ARGS, '--out', out);
    expect(result.err).toBe('');
    expect(result.code).toBe(0);
  });
  afterAll(() => rmSync(out, { recursive: true, force: true }));

  const FONTS = ['geist-latin-wght-normal.woff2', 'geist-mono-latin-wght-normal.woff2'];
  const hashes = new Map(
    readFileSync(join(fixture, 'woff2.sha256'), 'utf8')
      .trim()
      .split('\n')
      .map((line) => {
        const [hash, name] = line.split(/\s+/) as [string, string];
        return [name, hash] as const;
      }),
  );

  // CSS and theme.properties are listed apart: their comments are English here, French in the fixture.
  const COMMENTED = ['resources/css/graal.css', 'theme.properties'];

  it('writes exactly the files of the fixture plus the two fonts', () => {
    const expected = [...listFiles(expectedDir), ...FONTS.map((n) => `resources/fonts/${n}`)].sort();
    expect(listFiles(generated)).toEqual(expected);
  });

  it.each(listFiles(expectedDir).filter((path) => !COMMENTED.includes(path)))(
    '%s is identical to the fixture, byte for byte',
    (path) => {
      expect(readFileSync(join(generated, path)).equals(readFileSync(join(expectedDir, path)))).toBe(true);
    },
  );

  it.each(FONTS)('%s has the hash of the fixture', (name) => {
    const bytes = readFileSync(join(generated, 'resources/fonts', name));
    expect(createHash('sha256').update(bytes).digest('hex')).toBe(hashes.get(name));
  });

  it('has the generated colour block of the fixture, byte for byte', () => {
    const got = readFileSync(join(generated, 'resources/css/graal.css'), 'utf8');
    const want = readFileSync(join(expectedDir, 'resources/css/graal.css'), 'utf8');
    expect(tokensBlock(got)).toBe(tokensBlock(want));
    expect(tokensBlock(got).trim().split('\n')).toHaveLength(18);
  });

  it.each(COMMENTED)('%s equals the fixture once the comments are left out', (path) => {
    const got = readFileSync(join(generated, path), 'utf8');
    const want = readFileSync(join(expectedDir, path), 'utf8');
    expect(withoutComments(got)).toBe(withoutComments(want));
  });

  it('has an English-only template: no French comment left in the stylesheet', () => {
    const css = readFileSync(join(generated, 'resources/css/graal.css'), 'utf8');
    expect(css).not.toMatch(/[éèêàùçôî]/);
  });

  it('--check passes on its own output and names the file that was edited', async () => {
    expect((await cli('keycloak', '--theme', 'graal-night', ...ARGS, '--out', out, '--check')).code).toBe(0);
    const css = join(generated, 'resources/css/graal.css');
    const original = readFileSync(css, 'utf8');
    writeFileSync(css, original.replace('--graal-background:', '--graal-background: 1;--x:'));
    const result = await cli('keycloak', '--theme', 'graal-night', ...ARGS, '--out', out, '--check');
    expect(result.code).toBe(1);
    expect(result.err).toContain('resources/css/graal.css: differs');
    writeFileSync(css, original);
    writeFileSync(join(generated, 'extra.txt'), 'x');
    const stale = await cli('keycloak', '--theme', 'graal-night', ...ARGS, '--out', out, '--check');
    expect(stale.err).toContain('extra.txt: not generated');
    // a normal run removes the stale file again
    await cli('keycloak', '--theme', 'graal-night', ...ARGS, '--out', out);
    expect((await cli('keycloak', '--theme', 'graal-night', ...ARGS, '--out', out, '--check')).code).toBe(0);
  });
});

describe('keycloak output follows the theme', () => {
  const out = tempDir();
  afterAll(() => rmSync(out, { recursive: true, force: true }));

  it('takes the colours, the logo and the fonts of a theme file', async () => {
    const themeDir = tempDir();
    const woff2 = readFileSync(
      fileURLToPath(new URL('../../fonts/files/geist-latin-wght-normal.woff2', import.meta.url)),
    );
    writeFileSync(join(themeDir, 'brand.woff2'), woff2);
    writeFileSync(
      join(themeDir, 'theme.json'),
      JSON.stringify({
        schema_version: 1,
        id: 'acme-test',
        extends: 'graal-night',
        product_name: 'Acme Test',
        tokens: { dark: { primary: '#d4402a' } },
        fonts: {
          sans: {
            family: 'Brand Sans',
            weight: 400,
            faces: [{ src: 'brand.woff2', weight: 400, style: 'normal' }],
          },
        },
      }),
    );
    const result = await cli(
      'keycloak',
      '--theme',
      join(themeDir, 'theme.json'),
      '--name',
      'acme',
      '--messages',
      messagesDir,
      '--out',
      out,
    );
    expect(result.err).toBe('');
    expect(result.code).toBe(0);
    const login = join(out, 'acme', 'login');
    const css = readFileSync(join(login, 'resources/css/graal.css'), 'utf8');
    expect(css).toContain('--graal-primary: #d4402a;');
    expect(css).toContain('--graal-signal: #d4402a;');
    expect(css).toContain('font-family: "Brand Sans";');
    expect(css).toContain('--pf-v5-global--FontFamily--text: "Brand Sans", system-ui');
    expect(readFileSync(join(login, 'resources/fonts/brand.woff2')).equals(woff2)).toBe(true);
    const logo = readFileSync(join(login, 'resources/img/graal-logo-graphite.svg'), 'utf8');
    expect(logo).toContain('fill="#d4402a"');
    expect(logo).toContain('aria-label="Acme Test"');
    rmSync(themeDir, { recursive: true, force: true });
  });

  it('draws the sun of the logo in the colours of the brand for the themes of graal', () => {
    const loaded = loadTheme('graal-night');
    const { hexOf } = keycloakColours(loaded.theme);
    const logo = graphiteLogo(loaded.theme, hexOf);
    expect(logo).toContain('fill="url(#sun)"');
    for (const { color } of SUN_GRADIENT.stops) expect(logo).toContain(`stop-color="${color}"`);
    expect(logo).not.toContain(`fill="${hexOf('primary')}"`);
  });

  it('keeps the electric night for a theme that extends graal-night, at any depth, and only for it', async () => {
    const themeDir = tempDir();
    const write = (name: string, theme: object) =>
      writeFileSync(join(themeDir, name), JSON.stringify({ schema_version: 1, ...theme }));
    write('night.json', { id: 'night', extends: 'graal-night' });
    write('night-child.json', { id: 'night-child', extends: './night.json' });
    write('plain.json', { id: 'plain', extends: 'graal', radius: { control: 2, surface: 4 } });
    write('plain-child.json', { id: 'plain-child', extends: './plain.json' });
    write('default-radii.json', { id: 'default-radii', extends: 'graal' });
    const cssOf = async (name: string): Promise<string> => {
      const theme = join(themeDir, `${name}.json`);
      const result = await cli(
        'keycloak',
        '--theme',
        theme,
        '--name',
        name,
        '--messages',
        messagesDir,
        '--out',
        out,
      );
      expect(result.err).toBe('');
      return readFileSync(join(out, name, 'login/resources/css/graal.css'), 'utf8');
    };
    for (const name of ['night', 'night-child']) expect(await cssOf(name)).not.toContain('Plain direction');
    for (const name of ['plain', 'plain-child']) {
      const css = await cssOf(name);
      const plain = css.slice(css.indexOf('/* Plain direction'));
      expect(css).toContain('/* Plain direction');
      expect(plain.match(/background-image: none;/g)).toHaveLength(3);
      expect(plain).toContain('content: none;');
      expect(plain).toContain('box-shadow: none;');
      expect(plain).toContain('--pf-v5-global--BorderRadius--sm: 2px;');
      expect(plain).toContain('--pf-v5-global--BorderRadius--lg: 4px;');
    }
    expect(await cssOf('default-radii')).toContain('--pf-v5-global--BorderRadius--sm: 6px;');
    rmSync(themeDir, { recursive: true, force: true });
  });

  it('refuses a missing messages directory, a bad name and an unknown theme', async () => {
    const missing = await cli(
      'keycloak',
      '--theme',
      'graal-night',
      '--name',
      'g',
      '--messages',
      join(out, 'nope'),
      '--out',
      out,
    );
    expect(missing.code).toBe(1);
    expect(missing.err).toContain('--messages');
    const name = await cli(
      'keycloak',
      '--theme',
      'graal-night',
      '--name',
      '../x',
      '--messages',
      messagesDir,
      '--out',
      out,
    );
    expect(name.code).toBe(1);
    const unknown = await cli(
      'keycloak',
      '--theme',
      'no-such-theme',
      '--name',
      'g',
      '--messages',
      messagesDir,
      '--out',
      out,
    );
    expect(unknown.code).toBe(1);
    expect(unknown.err).toContain('no-such-theme');
  });
});

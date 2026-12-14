// SPDX-License-Identifier: Apache-2.0
import {
  copyFileSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { run } from '../src/cli.js';
import { toCss } from '../src/css.js';
import { example, resolved } from './helpers.js';

const exampleFile = new URL('../../../themes/_example/theme.json', import.meta.url).pathname;

const capture = () => {
  const out: string[] = [];
  const err: string[] = [];
  return {
    io: { out: (t: string) => out.push(t), err: (t: string) => err.push(t) },
    out: () => out.join(''),
    err: () => err.join(''),
  };
};

const tmp = (): string => mkdtempSync(join(tmpdir(), 'graal-cli-'));

/** A folder with the example theme and the files it names. */
function project(): { dir: string; file: string } {
  const dir = tmp();
  const file = join(dir, 'theme.json');
  copyFileSync(exampleFile, file);
  for (const name of ['acme-logo.svg', 'acme-logo-dark.svg', 'favicon.svg', 'inter-display-600.woff2']) {
    writeFileSync(join(dir, name), `file ${name}`);
  }
  return { dir, file };
}

describe('graal-theme validate', () => {
  it('accepts the example (exit 0), text format', () => {
    const c = capture();
    expect(run(['validate', exampleFile], c.io)).toBe(0);
    expect(c.out()).toBe(`${exampleFile}: ok\n`);
  });

  it('prints one line per violation as `path id message`, exit 1', () => {
    const dir = tmp();
    const file = join(dir, 'bad.json');
    writeFileSync(
      file,
      JSON.stringify({
        schema_version: 1,
        id: 'bad',
        tokens: { dark: { primary: '#12345', foreground: '#ffffff' } },
      }),
    );
    const c = capture();
    expect(run(['validate', file], c.io)).toBe(1);
    expect(c.out().split('\n')).toContain(
      'tokens.dark.primary schema.pattern must match pattern "^(?:#[0-9a-fA-F]{6}|oklch\\((0(\\.\\d{1,4})?|1(\\.0{1,4})?) (0(\\.\\d{1,4})?) ((360|3[0-5]\\d|[12]?\\d?\\d)(\\.\\d{1,3})?)\\))$"',
    );
  });

  it('json format: [{ file, violations }], with several files', () => {
    const dir = tmp();
    const broken = join(dir, 'broken.json');
    writeFileSync(
      broken,
      JSON.stringify({ schema_version: 1, id: 'broken', tokens: { dark: { foreground: '#303030' } } }),
    );
    const c = capture();
    expect(run(['validate', exampleFile, broken, '--format', 'json'], c.io)).toBe(1);
    const report = JSON.parse(c.out()) as {
      file: string;
      violations: { id: string; path: string; severity: string }[];
    }[];
    expect(report.map((item) => item.file)).toEqual([exampleFile, broken]);
    expect(report[0]?.violations).toEqual([]);
    expect(report[1]?.violations.map((item) => item.id)).toContain('budget.ink.min');
  });

  it('--strict turns the warnings into errors', () => {
    const dir = tmp();
    const file = join(dir, 'old.json');
    writeFileSync(
      file,
      JSON.stringify({
        id: 'old',
        product_name: 'Old',
        default_mode: 'dark',
        tokens: { dark: { ink: '#EDEEF1' }, light: {} },
      }),
    );
    const lax = capture();
    expect(run(['validate', file], lax.io)).toBe(0);
    expect(lax.out()).toContain('legacy.renamed');
    expect(lax.out()).toContain('(warning)');
    expect(run(['validate', file, '--strict'], capture().io)).toBe(1);
  });

  it('follows a relative extends, relative to the file that holds it', () => {
    const dir = tmp();
    mkdirSync(join(dir, 'base'));
    writeFileSync(
      join(dir, 'base', 'base.json'),
      JSON.stringify({ schema_version: 1, id: 'base', extends: './mid.json', radius: { control: 3 } }),
    );
    writeFileSync(
      join(dir, 'base', 'mid.json'),
      JSON.stringify({ schema_version: 1, id: 'mid', product_name: 'Mid' }),
    );
    const file = join(dir, 'child.json');
    writeFileSync(file, JSON.stringify({ schema_version: 1, id: 'child', extends: './base/base.json' }));
    const c = capture();
    expect(run(['validate', file], c.io)).toBe(0);
    writeFileSync(file, JSON.stringify({ schema_version: 1, id: 'child', extends: './base/missing.json' }));
    const missing = capture();
    expect(run(['validate', file, '--format', 'json'], missing.io)).toBe(1);
    expect(missing.out()).toContain('extends.unknown');
  });

  it('refuses a cycle between files', () => {
    const dir = tmp();
    writeFileSync(join(dir, 'a.json'), JSON.stringify({ schema_version: 1, id: 'a', extends: './b.json' }));
    writeFileSync(join(dir, 'b.json'), JSON.stringify({ schema_version: 1, id: 'b', extends: './a.json' }));
    const c = capture();
    expect(run(['validate', join(dir, 'a.json')], c.io)).toBe(1);
    expect(c.out()).toContain('extends.cycle');
  });

  it('usage errors: exit 1, message on stderr', () => {
    for (const argv of [
      [],
      ['nope'],
      ['validate'],
      ['validate', '--format', 'xml', exampleFile],
      ['validate', '/does/not/exist.json'],
      ['build'],
      ['build', exampleFile],
      ['data'],
      ['validate', '--bogus', exampleFile],
    ]) {
      const c = capture();
      expect(run(argv, c.io), argv.join(' ')).toBe(1);
      expect(c.err()).toContain('graal-theme');
    }
  });

  it('refuses a file that is not JSON', () => {
    const file = join(tmp(), 'x.json');
    writeFileSync(file, '{ nope');
    const c = capture();
    expect(run(['validate', file], c.io)).toBe(1);
    expect(c.err()).toContain('not valid JSON');
  });

  it('--help prints the usage and exits 0', () => {
    const c = capture();
    expect(run(['--help'], c.io)).toBe(0);
    expect(c.out()).toContain('graal-theme validate');
  });
});

describe('graal-theme build', () => {
  it('writes <id>.css, <id>.resolved.json and copies the referenced files', () => {
    const { dir, file } = project();
    const out = join(tmp(), 'out');
    const c = capture();
    expect(run(['build', file, '--out', out], c.io), c.err()).toBe(0);
    const theme = resolved(example);
    expect(readFileSync(join(out, 'acme.css'), 'utf8')).toBe(toCss(theme, { extends: 'graal' }));
    expect(JSON.parse(readFileSync(join(out, 'acme.resolved.json'), 'utf8'))).toEqual(theme);
    for (const name of ['acme-logo.svg', 'acme-logo-dark.svg', 'favicon.svg', 'inter-display-600.woff2']) {
      expect(readFileSync(join(out, name), 'utf8')).toBe(readFileSync(join(dir, name), 'utf8'));
    }
  });

  it('--selector and --asset-base: served selector, rewritten paths, font urls', () => {
    const { file } = project();
    const out = join(tmp(), 'out');
    expect(
      run(
        ['build', file, '--out', out, '--selector', ':root:root', '--asset-base', '/api/v1/theme/'],
        capture().io,
      ),
    ).toBe(0);
    const css = readFileSync(join(out, 'acme.css'), 'utf8');
    expect(css).toContain(':root:root:not([data-mode="light"])');
    expect(css).toContain('url("/api/v1/theme/inter-display-600.woff2")');
    const served = JSON.parse(readFileSync(join(out, 'acme.resolved.json'), 'utf8')) as {
      logo: string;
      fonts: { title: { faces: { src: string }[] } };
    };
    expect(served.logo).toBe('/api/v1/theme/acme-logo.svg');
    expect(served.fonts.title.faces[0]?.src).toBe('/api/v1/theme/inter-display-600.woff2');
  });

  it('refuses an invalid theme and writes nothing', () => {
    const dir = tmp();
    const file = join(dir, 'bad.json');
    writeFileSync(
      file,
      JSON.stringify({ schema_version: 1, id: 'bad', tokens: { dark: { foreground: '#303030' } } }),
    );
    const out = join(dir, 'out');
    const c = capture();
    expect(run(['build', file, '--out', out], c.io)).toBe(1);
    expect(existsSync(out)).toBe(false);
    expect(c.err()).toContain('budget.ink.min');
  });

  it('refuses a theme whose files are missing (the example without its assets)', () => {
    const out = join(tmp(), 'out');
    const c = capture();
    expect(run(['build', exampleFile, '--out', out], c.io)).toBe(1);
    expect(c.err()).toContain('asset.missing');
    expect(existsSync(out)).toBe(false);
  });

  it('refuses an asset base that cannot be a prefix', () => {
    const { file } = project();
    const c = capture();
    expect(run(['build', file, '--out', join(tmp(), 'out'), '--asset-base', '/x");}'], c.io)).toBe(1);
  });
});

describe('graal-theme folder', () => {
  it('writes a normalised source theme.json (flattened, bare names) and the files', () => {
    const dir = tmp();
    writeFileSync(
      join(dir, 'theme.json'),
      JSON.stringify({
        schema_version: 1,
        id: 'night-client',
        extends: 'graal-night',
        tokens: { dark: { primary: '#2563EB' } },
        logo: 'logo.svg',
      }),
    );
    writeFileSync(join(dir, 'logo.svg'), '<svg/>');
    const out = join(tmp(), 'folder');
    const c = capture();
    expect(run(['folder', join(dir, 'theme.json'), '--out', out], c.io), c.err()).toBe(0);
    const written = JSON.parse(readFileSync(join(out, 'theme.json'), 'utf8')) as Record<string, unknown>;
    expect(written).toEqual({
      schema_version: 1,
      id: 'night-client',
      tokens: { dark: { primary: '#2563eb' } },
      radius: { control: 0, surface: 0 },
      logo: 'logo.svg',
    });
    expect(readFileSync(join(out, 'logo.svg'), 'utf8')).toBe('<svg/>');
    expect(c.out()).toBe(`theme.json, theme.resolved.json, theme.css and 1 file(s) written to ${out}\n`);
    // The folder is itself a valid source theme, and resolves to the same theme.
    expect(run(['validate', join(out, 'theme.json')], capture().io)).toBe(0);
  });

  it('also writes theme.resolved.json and theme.css, next to the unchanged source theme.json', () => {
    const { file } = project();
    const out = join(tmp(), 'folder');
    expect(run(['folder', file, '--out', out], capture().io)).toBe(0);
    expect(readdirSync(out).sort()).toEqual([
      'acme-logo-dark.svg',
      'acme-logo.svg',
      'favicon.svg',
      'inter-display-600.woff2',
      'theme.css',
      'theme.json',
      'theme.resolved.json',
    ]);
    // theme.json stays the source form (no tokens of the parent, no schema-resolved fields).
    const source = JSON.parse(readFileSync(join(out, 'theme.json'), 'utf8')) as Record<string, unknown>;
    expect(source['extends']).toBeUndefined();
    expect(source['logo']).toBe('acme-logo.svg');
    // theme.resolved.json is what `build` writes as <id>.resolved.json, a ResolvedTheme.
    const built = join(tmp(), 'built');
    expect(run(['build', file, '--out', built], capture().io)).toBe(0);
    expect(JSON.parse(readFileSync(join(out, 'theme.resolved.json'), 'utf8'))).toEqual(
      JSON.parse(readFileSync(join(built, 'acme.resolved.json'), 'utf8')),
    );
    // theme.css: the default selector, assets relative to the folder.
    const css = readFileSync(join(out, 'theme.css'), 'utf8');
    expect(css).toContain('[data-theme="acme"]:not([data-mode="light"])');
    expect(css).toContain('url("./inter-display-600.woff2")');
    expect(css).toBe(toCss(resolved(example), { assetBase: '.', extends: 'graal' }));
  });

  it('--asset-base and --selector apply to the resolved JSON and the stylesheet of the folder', () => {
    const { file } = project();
    const out = join(tmp(), 'folder');
    const c = capture();
    expect(
      run(['folder', file, '--out', out, '--asset-base', '/theme/', '--selector', ':root:root'], c.io),
      c.err(),
    ).toBe(0);
    const theme = JSON.parse(readFileSync(join(out, 'theme.resolved.json'), 'utf8')) as { logo: string };
    expect(theme.logo).toBe('/theme/acme-logo.svg');
    const css = readFileSync(join(out, 'theme.css'), 'utf8');
    expect(css).toContain('url("/theme/inter-display-600.woff2")');
    expect(css).toContain(':root:root:not([data-mode="light"])');
  });

  it('the folder of the example resolves to the same theme as the example', () => {
    const { file } = project();
    const out = join(tmp(), 'folder');
    expect(run(['folder', file, '--out', out], capture().io)).toBe(0);
    const again = join(tmp(), 'again');
    expect(run(['build', join(out, 'theme.json'), '--out', again], capture().io)).toBe(0);
    expect(JSON.parse(readFileSync(join(again, 'acme.resolved.json'), 'utf8'))).toEqual(resolved(example));
  });
});

describe('graal-theme data', () => {
  it('writes the schemas, the budget, the tokens data and the conformance suite', () => {
    const out = join(tmp(), 'data');
    const c = capture();
    expect(run(['data', '--out', out], c.io)).toBe(0);
    for (const name of [
      'theme.schema.json',
      'theme.resolved.schema.json',
      'budget.json',
      'roles.json',
      'defaults.json',
      'derivations.json',
      'shipped-themes.json',
      'conformance/verdicts.json',
    ]) {
      expect(existsSync(join(out, name)), name).toBe(true);
    }
    expect(c.out()).toContain('files written');
  });
});

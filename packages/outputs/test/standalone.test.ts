// SPDX-License-Identifier: Apache-2.0
import { existsSync, readFileSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterAll, describe, expect, it } from 'vitest';
import { standaloneCss } from '../src/standalone.js';
import { cli, tempDir } from './helpers.js';

const root = fileURLToPath(new URL('..', import.meta.url));
const classesCss = readFileSync(join(root, 'standalone/classes.css'), 'utf8');
const stripComments = (css: string): string => css.replace(/\/\*[\s\S]*?\*\//g, '');

const classNames = (css: string): string[] => [
  ...new Set([...stripComments(css).matchAll(/\.(g-[a-z0-9_-]+)/g)].map((m) => m[1] as string)),
];

describe('standalone.css classes', () => {
  const names = classNames(classesCss);

  it('defines about sixty .g-* classes', () => {
    expect(names.length).toBeGreaterThanOrEqual(60);
  });

  it.each([
    'g-card',
    'g-btn',
    'g-btn--primary',
    'g-btn--danger',
    'g-badge',
    'g-badge--neutral',
    'g-badge--info',
    'g-badge--success',
    'g-badge--warning',
    'g-badge--danger',
    'g-badge--agent',
    'g-table',
    'g-input',
    'g-select',
    'g-textarea',
    'g-label',
    'g-field',
    'g-code',
    'g-muted',
    'g-stat',
    'g-alert--info',
    'g-alert--success',
    'g-alert--warning',
    'g-alert--danger',
    'g-alert--agent',
    'g-nav',
    'g-tab',
    'g-toolbar',
    'g-grid',
    'g-stack',
  ])('defines .%s', (name) => {
    expect(names).toContain(name);
  });

  it('is written with var(--g-*) only: no colour value, no remote URL, no font file', () => {
    const css = stripComments(classesCss);
    expect(css).not.toMatch(/#[0-9a-fA-F]{3,8}\b/);
    expect(css).not.toMatch(/\b(?:rgba?|hsla?|hwb|lab|lch|oklab|oklch)\(/);
    expect(css).not.toMatch(/https?:\/\/|@import|@font-face|url\(/);
    const variables = [...css.matchAll(/var\((--[a-z0-9-]+)/g)].map((m) => m[1] as string);
    expect(variables.length).toBeGreaterThan(100);
    expect(variables.filter((name) => !name.startsWith('--g-'))).toEqual([]);
  });

  it('only references variables that tokens.css defines', () => {
    const tokens = readFileSync(join(root, '../tokens/dist/tokens.css'), 'utf8');
    const defined = new Set([...tokens.matchAll(/(--g-[a-z0-9-]+):/g)].map((m) => m[1] as string));
    const used = new Set(
      [...stripComments(classesCss).matchAll(/var\((--g-[a-z0-9-]+)/g)].map((m) => m[1] as string),
    );
    expect([...used].filter((name) => !defined.has(name))).toEqual([]);
  });
});

describe('standalone.css and standalone-auto.css', () => {
  it('inline the token variables and name Geist with a system fallback, without any remote reference', () => {
    const css = standaloneCss();
    expect(css).toContain('--g-background:');
    expect(css).toContain('[data-mode="light"]');
    expect(css).toContain('"Geist Variable", ui-sans-serif, system-ui');
    expect(css).not.toMatch(/https?:\/\/|@import|@font-face/);
    expect(css).not.toContain('prefers-color-scheme: light');
  });

  it('follow prefers-color-scheme only when no data-mode attribute is set', () => {
    const auto = standaloneCss({ auto: true });
    const media =
      /@media \(prefers-color-scheme: light\) \{\s*:root:not\(\[data-mode\]\) \{([\s\S]*?)\n {2}\}\n\}/.exec(
        auto,
      );
    expect(media).not.toBeNull();
    const light = /\[data-mode="light"\] \{([\s\S]*?)\n\}/.exec(auto);
    const squash = (text: string): string => text.replace(/\s+/g, ' ').trim();
    expect(squash(media?.[1] ?? '')).toBe(squash(light?.[1] ?? 'missing'));
    expect(squash(stripComments(auto.replace(media?.[0] ?? '', '')))).toBe(
      squash(stripComments(standaloneCss())),
    );
  });

  it('are the files the package exports', () => {
    const manifest = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8')) as {
      exports: Record<string, string | { default: string }>;
      bin: Record<string, string>;
    };
    expect(manifest.exports['./standalone.css']).toBe('./dist/standalone.css');
    expect(manifest.exports['./standalone-auto.css']).toBe('./dist/standalone-auto.css');
    expect(manifest.exports['./keycloak/template/*']).toBe('./dist/keycloak/template/*');
    expect(manifest.bin['graal-outputs']).toBe('./dist/cli.js');
    // after `pnpm build`
    expect(readFileSync(join(root, 'dist/standalone.css'), 'utf8')).toBe(standaloneCss());
    expect(readFileSync(join(root, 'dist/standalone-auto.css'), 'utf8')).toBe(standaloneCss({ auto: true }));
    expect(existsSync(join(root, 'dist/keycloak/template/login/theme.properties'))).toBe(true);
    expect(existsSync(join(root, 'dist/keycloak/template/login/resources/css/graal.css'))).toBe(true);
    expect(readFileSync(join(root, 'dist/cli.js'), 'utf8').startsWith('#!/usr/bin/env node')).toBe(true);
  });
});

describe('graal-outputs standalone', () => {
  const out = tempDir();
  afterAll(() => rmSync(out, { recursive: true, force: true }));

  it('writes standalone.css followed by the theme block', async () => {
    const file = join(out, 'nested', 'graal.css');
    const result = await cli('standalone', '--theme', 'graal-night', '--out', file);
    expect(result.code).toBe(0);
    const css = readFileSync(file, 'utf8');
    expect(css.startsWith(standaloneCss())).toBe(true);
    const block = css.slice(standaloneCss().length);
    expect(block).toContain('theme "graal-night"');
    expect(block).toContain(':root{--g-radius-control:0px');
  });

  it('applies a token override of a theme file', async () => {
    const themeFile = join(out, 'theme.json');
    const { writeFileSync } = await import('node:fs');
    writeFileSync(
      themeFile,
      JSON.stringify({
        schema_version: 1,
        id: 'override-test',
        extends: 'graal',
        tokens: { dark: { primary: '#d4402a' } },
      }),
    );
    const file = join(out, 'override.css');
    expect((await cli('standalone', '--theme', themeFile, '--out', file, '--selector', '.app')).code).toBe(0);
    expect(readFileSync(file, 'utf8')).toContain('.app:not([data-mode="light"])');
  });
});

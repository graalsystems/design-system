// SPDX-License-Identifier: Apache-2.0
import { readFileSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterAll, describe, expect, it } from 'vitest';
import { cli, tempDir } from './helpers.js';

const source = fileURLToPath(new URL('./fixtures/email/notice.mjml', import.meta.url));
const out = tempDir();
afterAll(() => rmSync(out, { recursive: true, force: true }));

const COLOUR = /#[0-9a-fA-F]{3,8}\b|\b(?:rgba?|hsla?)\([^)]*\)/g;

describe('graal-outputs email', () => {
  it('writes the head of the graal theme (snapshot)', async () => {
    const dir = join(out, 'graal');
    const result = await cli('email', '--theme', 'graal', '--out', dir);
    expect(result.code).toBe(0);
    expect(readFileSync(join(dir, 'mj-head.mjml'), 'utf8')).toMatchSnapshot();
    expect(readFileSync(join(dir, 'email-theme.json'), 'utf8')).toMatchSnapshot();
  });

  it('holds only attributes and styles, Geist then a system stack, nothing remote', async () => {
    const dir = join(out, 'head');
    await cli('email', '--theme', 'graal', '--out', dir);
    const head = readFileSync(join(dir, 'mj-head.mjml'), 'utf8');
    expect(head.startsWith('<mj-attributes>')).toBe(true);
    const tags = [...head.matchAll(/<(mj-[a-z]+)/g)].map((m) => m[1]);
    expect(tags).toContain('mj-attributes');
    expect(tags).toContain('mj-style');
    expect(tags).not.toContain('mj-font');
    expect(tags).not.toContain('mj-head');
    expect(head).toContain("font-family=\"'Geist', -apple-system");
    expect(head).not.toMatch(/https?:\/\/|@import|url\(|<mj-image|<mj-font/);
  });

  it('writes the resolved colours, fonts, radius, product name and logo', async () => {
    const dir = join(out, 'json');
    await cli('email', '--theme', 'graal-night', '--out', dir);
    const email = JSON.parse(readFileSync(join(dir, 'email-theme.json'), 'utf8')) as {
      theme: string;
      product_name: string;
      mode: string;
      colors: Record<string, string>;
      fonts: { sans: string };
      radius: { control: number; surface: number };
      logo: string | null;
    };
    expect(email.theme).toBe('graal-night');
    expect(email.product_name).toBe('graal');
    expect(email.mode).toBe('light');
    expect(email.radius).toMatchObject({ control: 0, surface: 0 });
    expect(email.logo).toBeNull();
    expect(email.fonts.sans.startsWith("'Geist', ")).toBe(true);
    for (const value of Object.values(email.colors)) expect(value).toMatch(/^#[0-9a-f]{6}$/);
  });

  it('compiles a fixture with the head: no remote font or stylesheet, only the colours of the theme', async () => {
    const dir = join(out, 'compiled');
    const result = await cli('email', '--theme', 'graal', '--out', dir, '--compile', source);
    expect(result.err).toBe('');
    expect(result.code).toBe(0);
    const html = readFileSync(join(dir, 'notice.html'), 'utf8');
    const email = JSON.parse(readFileSync(join(dir, 'email-theme.json'), 'utf8')) as {
      colors: Record<string, string>;
    };

    // the only absolute URLs left are XML namespaces and the links of the source itself
    const urls = [...html.matchAll(/https?:\/\/[^\s"')<>]+/g)].map((m) => m[0]);
    const links = urls.filter((url) => !/^https?:\/\/(www\.w3\.org|schemas\.microsoft\.com)\b/.test(url));
    expect(links.every((url) => url.startsWith('https://console.example.invalid/'))).toBe(true);
    expect(html).not.toMatch(/<link\b/i);
    expect(html).not.toMatch(/@import|@font-face|fonts\.googleapis/);
    expect(html).not.toMatch(/url\(\s*["']?https?:/);

    const palette = new Set(Object.values(email.colors).map((value) => value.toLowerCase()));
    const used = [...html.matchAll(COLOUR)].map((m) => m[0].toLowerCase());
    expect(used.length).toBeGreaterThan(5);
    expect(used.filter((colour) => !palette.has(colour))).toEqual([]);
    expect(html).toContain("font-family:'Geist'");
  });

  it('follows the theme: a dark theme file changes the compiled colours', async () => {
    const dir = join(out, 'dark');
    const result = await cli(
      'email',
      '--theme',
      'graal',
      '--mode',
      'dark',
      '--out',
      dir,
      '--compile',
      source,
    );
    expect(result.code).toBe(0);
    const light = readFileSync(join(out, 'compiled', 'notice.html'), 'utf8');
    const dark = readFileSync(join(dir, 'notice.html'), 'utf8');
    expect(dark).not.toBe(light);
  });

  it('refuses a source without the placeholder and names it', async () => {
    const { writeFileSync } = await import('node:fs');
    const bare = join(out, 'bare.mjml');
    writeFileSync(
      bare,
      '<mjml><mj-body><mj-section><mj-column><mj-text>x</mj-text></mj-column></mj-section></mj-body></mjml>',
    );
    const result = await cli('email', '--theme', 'graal', '--out', join(out, 'bare'), '--compile', bare);
    expect(result.code).toBe(1);
    expect(result.err).toContain('<!-- graal:mj-head -->');
  });
});

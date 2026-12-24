// SPDX-License-Identifier: Apache-2.0
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { SUN_GRADIENT } from './sun.js';

const dir = join(fileURLToPath(new URL('.', import.meta.url)), '..', 'logos');
const files = readdirSync(dir).filter((name) => name.endsWith('.svg'));

/** The only `href` allowed besides local fragments: the colour profile embedded by the vector editor. */
const EMBEDDED_PROFILE = /^data:application\/vnd\.iccprofile;base64,[A-Za-z0-9+/=]+$/;

describe('logos/*.svg', () => {
  it('ships the expected logos', () => {
    expect(files).toEqual([
      'favicon-graal.svg',
      'graal-avatar.svg',
      'graal-logo-color.svg',
      'graal-logo.svg',
      'graal-sigle-color.svg',
      'graal-sigle.svg',
      'graal-wordmark.svg',
      'logo-black.svg',
      'logo-white.svg',
      'sigle-black.svg',
      'sigle-white.svg',
    ]);
  });

  it('keeps the inline colour logos on currentColor, with a renameable gradient id', () => {
    for (const name of ['graal-logo-color.svg', 'graal-sigle-color.svg']) {
      const text = readFileSync(join(dir, name), 'utf8');
      expect(text).toContain('fill="currentColor"');
      expect(text).toContain('id="graal-sun"');
      expect(text).toContain('url(#graal-sun)');
      expect(text).not.toContain('<style');
    }
  });

  it('SUN_GRADIENT is the gradient of the colour files', () => {
    const { y1, y2, stops } = SUN_GRADIENT;
    const drawn = stops.map((s) => `<stop offset="${s.offset}" stop-color="${s.color}"/>`).join('');
    for (const name of ['graal-logo-color.svg', 'graal-sigle-color.svg']) {
      const text = readFileSync(join(dir, name), 'utf8');
      expect(text).toContain(`x1="0" y1="${y1}" x2="0" y2="${y2}">${drawn}</linearGradient>`);
    }
  });

  describe.each(files)('%s', (name) => {
    const text = readFileSync(join(dir, name), 'utf8');

    it('is a well-formed svg document', () => {
      expect(text).toMatch(/^\s*(<\?xml[^>]*\?>\s*)?(<!--[\s\S]*?-->\s*)*<svg[\s>]/);
      expect(text.trimEnd().endsWith('</svg>')).toBe(true);
      expect(text).toContain('xmlns="http://www.w3.org/2000/svg"');
      expect(text).toMatch(/viewBox="[\d.\s-]+"/);
      expect(text).toContain('<path');
      expect(balanced(text)).toBe(true);
    });

    it('holds no script, handler or foreign object', () => {
      expect(text).not.toMatch(/<script/i);
      expect(text).not.toMatch(/<foreignObject/i);
      expect(text).not.toMatch(/<(iframe|object|embed|image|use)[\s>]/i);
      expect(text).not.toMatch(/\son[a-z]+\s*=/i);
      expect(text).not.toMatch(/javascript:/i);
    });

    it('references nothing external', () => {
      for (const match of text.matchAll(/(?:xlink:)?href\s*=\s*"([^"]*)"/g)) {
        const target = match[1] ?? '';
        expect(target.startsWith('#') || EMBEDDED_PROFILE.test(target), `href ${target.slice(0, 40)}`).toBe(
          true,
        );
      }
      expect(text).not.toMatch(/@import/i);
      for (const match of text.matchAll(/url\(\s*([^)]*)\)/gi)) {
        expect((match[1] ?? '').replace(/["']/g, '').startsWith('#')).toBe(true);
      }
      for (const match of text.matchAll(/https?:\/\/[^\s"'<>)]+/gi)) {
        // Only XML namespace identifiers and the editor's own comment are tolerated.
        expect(match[0]).toMatch(
          /^http:\/\/(www\.w3\.org\/(2000\/svg|1999\/xlink)|sodipodi\.sourceforge\.net\/DTD\/sodipodi-0\.dtd|www\.inkscape\.org\/(namespaces\/inkscape|\)?)?)$/,
        );
      }
    });
  });
});

/** Tags open and close in matching order (comments, declarations and self-closing tags skipped). */
function balanced(source: string): boolean {
  const stack: string[] = [];
  const stripped = source.replace(/<!--[\s\S]*?-->/g, '').replace(/<\?[\s\S]*?\?>/g, '');
  for (const match of stripped.matchAll(/<(\/?)([A-Za-z][\w:.-]*)((?:"[^"]*"|'[^']*'|[^>"'])*?)(\/?)>/g)) {
    const [, closing, tag, , selfClosing] = match;
    if (selfClosing) continue;
    if (closing) {
      if (stack.pop() !== tag) return false;
    } else if (tag !== undefined) {
      stack.push(tag);
    }
  }
  return stack.length === 0;
}

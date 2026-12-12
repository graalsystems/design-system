// SPDX-License-Identifier: Apache-2.0
import { readdirSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');

function walk(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) =>
    entry.isDirectory() ? walk(join(dir, entry.name)) : [join(dir, entry.name)],
  );
}

// The tests themselves quote the forbidden words, so they are not scanned.
const files = walk(join(ROOT, 'src')).filter((file) => !/\.test\.tsx?$/.test(file));

/** Colour literals: hex, and the colour functions. Colours live in the roles only. */
const COLOUR_LITERALS: [string, RegExp][] = [
  ['hex colour', /#[0-9a-fA-F]{3,8}\b/],
  ['colour function', /\b(?:rgba?|hsla?|hwb|lab|lch|oklab|oklch|color-mix)\(/],
];

/** Class names of the two vocabularies the roles replaced (lacydon's `signal`, the console's own). */
const OLD_VOCABULARY: [string, RegExp][] = [
  ['signal (now primary)', /(?<![A-Za-z])signal(?![A-Za-z])/],
  ['--tranibor- variables', /--tranibor-/],
  ['ink- (now foreground)', /(?<![A-Za-z])ink-/],
  ['bg-raised (now bg-surface-1)', /bg-raised/],
  ['raised class', /['"\s]raised\s+rounded/],
  ['line- colours (now border)', /(?:border|divide|ring)-line(?![A-Za-z])/],
  ['surface-muted / surface-sunken', /surface-(?:muted|sunken)/],
  ['accent-ink / -strong / -soft / -line', /accent-(?:ink|strong|soft|line|hover)/],
  [
    'tone -soft / -ink / -solid',
    /(?:bg|border|text)-(?:agent|info|cat-\d|running|waiting|succeeded|failed|retrying|neutral)-(?:soft|ink|solid)/,
  ],
  ['inverse-', /(?<![A-Za-z])inverse(?:-|\b)/],
];

describe('no colour literal and no class of the old vocabularies in the sources', () => {
  it('scans the sources', () => {
    expect(files.length).toBeGreaterThan(50);
  });

  for (const [what, pattern] of [...COLOUR_LITERALS, ...OLD_VOCABULARY]) {
    it(`no ${what}`, () => {
      const hits = files.flatMap((file) =>
        readFileSync(file, 'utf8')
          .split('\n')
          .map((line, index) => ({ file, line, number: index + 1 }))
          .filter(({ line }) => pattern.test(line))
          .map(({ file: f, number }) => `${f.slice(ROOT.length + 1)}:${number}`),
      );
      expect(hits).toEqual([]);
    });
  }

  it('the vocabulary patterns do catch what they are meant to catch', () => {
    const samples: [RegExp, string][] = [
      [/#[0-9a-fA-F]{3,8}\b/, "fill: '#1a2b3c'"],
      [/\b(?:rgba?|hsla?|hwb|lab|lch|oklab|oklch|color-mix)\(/, ['ok', 'lch', '(0.5 0.1 200)'].join('')],
      [/(?<![A-Za-z])signal(?![A-Za-z])/, 'bg-signal-text'],
      [/(?<![A-Za-z])ink-/, 'text-ink-muted'],
      [/bg-raised/, 'bg-raised'],
      [/--tranibor-/, 'var(--tranibor-accent)'],
    ];
    for (const [pattern, sample] of samples) expect(pattern.test(sample), sample).toBe(true);
    expect(/(?<![A-Za-z])ink-/.test('link-underline')).toBe(false);
  });
});

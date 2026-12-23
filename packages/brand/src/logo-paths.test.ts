// SPDX-License-Identifier: Apache-2.0
import { describe, expect, it } from 'vitest';
import {
  LOGO_COMPACT_PARTS,
  LOGO_COMPACT_VIEWBOX,
  LOGO_PARTS,
  LOGO_VIEWBOX,
  SIGLE_PATH,
  SIGLE_VIEWBOX,
  WORDMARK_PARTS,
  WORDMARK_VIEWBOX,
} from './index.js';

describe('logo geometry', () => {
  it('keeps the viewBoxes, all on the 100-unit height of the mark', () => {
    expect(LOGO_VIEWBOX).toBe('0 0 396.16 100');
    expect(SIGLE_VIEWBOX).toBe('0 0 100 100');
    for (const box of [LOGO_VIEWBOX, LOGO_COMPACT_VIEWBOX, WORDMARK_VIEWBOX, SIGLE_VIEWBOX]) {
      expect(box).toMatch(/^0 0 [\d.]+ 100$/);
    }
  });

  it('keeps the part roles in order', () => {
    expect(LOGO_PARTS.map((part) => part.role)).toEqual(['letter', 'accent', 'letter', 'tagline']);
    expect(LOGO_COMPACT_PARTS.map((part) => part.role)).toEqual(['letter', 'accent', 'letter']);
    expect(WORDMARK_PARTS.map((part) => part.role)).toEqual(['letter', 'tagline']);
  });

  it('keeps every path of the logo', () => {
    expect(LOGO_PARTS).toMatchSnapshot();
  });

  it('keeps the sigle path: the ring and the sun of the lockup', () => {
    expect(SIGLE_PATH).toMatchSnapshot();
    expect(SIGLE_PATH.d).toBe(`${LOGO_PARTS[0]?.d}${LOGO_PARTS[1]?.d}`);
  });

  it('has a path and a transform on every part', () => {
    for (const part of [...LOGO_PARTS, ...LOGO_COMPACT_PARTS, ...WORDMARK_PARTS]) {
      expect(part.d).toMatch(/^[Mm]/);
      expect(part.transform).toMatch(/matrix\(/);
    }
  });
});

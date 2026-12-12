// SPDX-License-Identifier: Apache-2.0
import { describe, expect, it } from 'vitest';
import { LOGO_PARTS, LOGO_VIEWBOX, SIGLE_PATH, SIGLE_VIEWBOX } from './index.js';

describe('logo geometry', () => {
  it('keeps the viewBoxes', () => {
    expect(LOGO_VIEWBOX).toBe('0 0 485.55 320.99');
    expect(SIGLE_VIEWBOX).toBe('52 375 687 405');
  });

  it('keeps the part roles in order', () => {
    expect(LOGO_PARTS.map((part) => part.role)).toMatchInlineSnapshot(`
      [
        "accent",
        "letter",
        "accent",
        "letter",
        "letter",
        "tagline",
        "tagline",
        "tagline",
        "tagline",
        "tagline",
        "tagline",
        "tagline",
      ]
    `);
  });

  it('keeps every path of the logo', () => {
    expect(LOGO_PARTS).toMatchSnapshot();
  });

  it('keeps the sigle path', () => {
    expect(SIGLE_PATH).toMatchSnapshot();
  });

  it('has a path and a transform on every part', () => {
    for (const part of LOGO_PARTS) {
      expect(part.d).toMatch(/^[Mm]/);
      expect(part.transform).toMatch(/matrix\(/);
    }
  });
});

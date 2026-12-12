// SPDX-License-Identifier: Apache-2.0
// The eight identity hues (cat-1..8): text is readable (4.5:1) on every neutral surface and on its own
// tinted background, in both modes. The values are new (tranibor's former Radix steps 9 and 11, converted
// to OKLCH and nudged where needed); the final values are in src/tokens/roles.{dark,light}.json.
import { describe, expect, it } from 'vitest';
import { contrastRatio, isInSrgbGamut, oklchToSrgb, type Oklch } from '../src/color/index.js';
import { evaluateMode } from '../src/generate.js';
import { MODES } from '../src/modes.js';
import { evaluateOver, sources } from './helpers/model.js';

const HUES = [1, 2, 3, 4, 5, 6, 7, 8].map((n) => `cat-${n}`);
const SURFACES = ['background', 'surface-1', 'surface-2', 'sidebar'];

describe.each(MODES)('identity hues (%s)', (mode) => {
  const colors = evaluateMode(sources, mode);
  const rgb = (role: string) => oklchToSrgb(colors.get(role) as Oklch);

  it.each(HUES)('%s-text reaches 4.5:1 on every neutral surface', (hue) => {
    for (const surface of SURFACES) {
      const ratio = contrastRatio(rgb(`${hue}-text`), rgb(surface));
      expect(ratio, `${hue}-text on ${surface}`).toBeGreaterThanOrEqual(4.5);
    }
  });

  it.each(HUES)('%s-text reaches 4.5:1 on its own tinted background over background and surface-1', (hue) => {
    for (const base of ['background', 'surface-1']) {
      const tinted = evaluateOver(mode, base);
      const ratio = contrastRatio(
        oklchToSrgb(tinted.get(`${hue}-text`) as Oklch),
        oklchToSrgb(tinted.get(`${hue}-subtle`) as Oklch),
      );
      expect(ratio, `${hue}-text on ${hue}-subtle over ${base}`).toBeGreaterThanOrEqual(4.5);
    }
  });

  it('the fills, texts, subtles and lines are inside the sRGB gamut', () => {
    for (const hue of HUES) {
      for (const variant of ['', '-text', '-subtle', '-line']) {
        expect(isInSrgbGamut(colors.get(`${hue}${variant}`) as Oklch), `${hue}${variant}`).toBe(true);
      }
    }
  });
});

// SPDX-License-Identifier: Apache-2.0
import { describe, expect, it } from 'vitest';
import type * as api from './api.js';
import {
  contrastRatio,
  deltaE,
  isInSrgbGamut,
  mixOklab,
  oklchToSrgb,
  pairDistances,
  parseColor,
  relativeLuminance,
  simulateCvd,
  toHex,
  VISIONS,
  type Oklch,
  type Rgb,
} from './index.js';
import { linearToSrgb, MACHADO_2009 } from './cvd.js';
import { srgbToOklab } from './oklab.js';
import * as implementation from './index.js';

const close = (actual: readonly number[], expected: readonly number[], digits = 4): void =>
  actual.forEach((value, index) => expect(value).toBeCloseTo(expected[index] ?? Number.NaN, digits));

describe('conformance with the frozen signatures (api.ts)', () => {
  it('every function is assignable to its declaration', () => {
    // Compile-time checks: each line fails `tsc` when a signature drifts from api.ts.
    const checks = {
      parseColor: implementation.parseColor satisfies typeof api.parseColor,
      oklchToSrgb: implementation.oklchToSrgb satisfies typeof api.oklchToSrgb,
      mixOklab: implementation.mixOklab satisfies typeof api.mixOklab,
      toHex: implementation.toHex satisfies typeof api.toHex,
      contrastRatio: implementation.contrastRatio satisfies typeof api.contrastRatio,
      relativeLuminance: implementation.relativeLuminance satisfies typeof api.relativeLuminance,
      isInSrgbGamut: implementation.isInSrgbGamut satisfies typeof api.isInSrgbGamut,
      simulateCvd: implementation.simulateCvd satisfies typeof api.simulateCvd,
      deltaE: implementation.deltaE satisfies typeof api.deltaE,
    };
    expect(Object.keys(checks)).toHaveLength(9);
    expect(VISIONS).toEqual(['normal', 'deuteranopia', 'protanopia', 'tritanopia']);
  });
});

describe('parseColor', () => {
  it('reads every hex form, case-insensitively', () => {
    const white = parseColor('#FFF');
    expect(white.l).toBeCloseTo(1, 4);
    expect(white.c).toBe(0);
    expect(white.h).toBe(0);
    expect(white.alpha).toBe(1);
    expect(parseColor('#ffffff')).toEqual(white);
    expect(parseColor('  #FfFfFf  ')).toEqual(white);
    expect(parseColor('#fff8').alpha).toBeCloseTo(0x88 / 255, 6);
    expect(parseColor('#ffffff80').alpha).toBeCloseTo(0x80 / 255, 6);
  });

  it('reads oklch() with alpha, percentages and a deg suffix', () => {
    expect(parseColor('oklch(0.56 0.19 281)')).toEqual({ l: 0.56, c: 0.19, h: 281, alpha: 1 });
    const veil = parseColor('OKLCH(0.1 0.003 285.8 / 0.72)');
    expect([veil.l, veil.c, veil.h, veil.alpha]).toEqual([0.1, 0.003, 285.8, 0.72]);
    expect(parseColor('oklch(56% 0.19 281deg / 50%)')).toEqual({ l: 0.56, c: 0.19, h: 281, alpha: 0.5 });
  });

  it('round-trips a hex through OKLCH and back to the same hex', () => {
    for (const hex of ['#665edf', '#0c0d10', '#34d399', '#ff9f43', '#123456', '#000000', '#808080']) {
      expect(toHex(oklchToSrgb(parseColor(hex)))).toBe(hex);
    }
  });

  it('gives the OKLCH of known sRGB colours', () => {
    const red = parseColor('#ff0000');
    expect(red.l).toBeCloseTo(0.628, 3);
    expect(red.c).toBeCloseTo(0.2577, 3);
    expect(red.h).toBeCloseTo(29.23, 1);
    expect(parseColor('#000000')).toEqual({ l: 0, c: 0, h: 0, alpha: 1 });
  });

  it.each([
    '',
    'red',
    'var(--g-primary)',
    'color-mix(in oklab, #fff, #000)',
    '#ff',
    '#fffffff',
    'rgb(0 0 0)',
    'oklch(1 0)',
  ])('rejects %j with "Invalid colour"', (value) => {
    expect(() => parseColor(value)).toThrow(/^Invalid colour/);
  });
});

describe('oklchToSrgb, toHex, gamut', () => {
  it('is the identity on black and white, unclamped out of gamut', () => {
    close(oklchToSrgb({ l: 1, c: 0, h: 0, alpha: 1 }), [1, 1, 1], 3);
    close(oklchToSrgb({ l: 0, c: 0, h: 0, alpha: 1 }), [0, 0, 0], 6);
    const wild = oklchToSrgb({ l: 0.7, c: 0.4, h: 150, alpha: 1 });
    expect(Math.min(...wild)).toBeLessThan(0);
  });

  it('writes lower-case #rrggbb, clamped and rounded', () => {
    expect(toHex([1, 0.5, 0])).toBe('#ff8000');
    expect(toHex([2, -1, 0.2])).toBe('#ff0033');
    expect(toHex([0.0019, 0.0021, 0.9999])).toBe('#0001ff');
  });

  it('matches the hex values the console documents for its tokens (to within one step)', () => {
    // oklch(0.56 0.19 281) is the indigo of the primary fill; the console documents #665EDF.
    const channels = oklchToSrgb(parseColor('oklch(0.56 0.19 281)')).map((v) => Math.round(v * 255));
    expect(channels).toEqual([0x66, 0x5e, 0xdf]);
  });

  it('isInSrgbGamut uses an epsilon of 0.0005 by default', () => {
    expect(isInSrgbGamut({ l: 0.5, c: 0.1, h: 30, alpha: 1 })).toBe(true);
    expect(isInSrgbGamut({ l: 0.7, c: 0.4, h: 150, alpha: 1 })).toBe(false);
    const edge: Oklch = parseColor('#00ff00');
    expect(isInSrgbGamut(edge)).toBe(true);
    expect(isInSrgbGamut({ ...edge, c: edge.c + 0.01 })).toBe(false);
    expect(isInSrgbGamut({ ...edge, c: edge.c + 0.01 }, 0.5)).toBe(true);
  });
});

describe('mixOklab', () => {
  const a = parseColor('oklch(0.56 0.19 281)');
  const b = parseColor('oklch(0.16 0.006 264)');

  it('returns the operands at p = 1 and p = 0', () => {
    expect(mixOklab(a, b, 1)).toEqual(a);
    expect(mixOklab(a, b, 0)).toEqual(b);
  });

  it('interpolates L, a and b linearly (not the hue)', () => {
    const mixed = mixOklab(a, b, 0.2);
    expect(mixed.l).toBeCloseTo(0.56 * 0.2 + 0.16 * 0.8, 10);
    const lab = (c: Oklch): [number, number] => [
      c.c * Math.cos((c.h * Math.PI) / 180),
      c.c * Math.sin((c.h * Math.PI) / 180),
    ];
    const [ma, mb] = lab(mixed);
    expect(ma).toBeCloseTo(lab(a)[0] * 0.2 + lab(b)[0] * 0.8, 10);
    expect(mb).toBeCloseTo(lab(a)[1] * 0.2 + lab(b)[1] * 0.8, 10);
    expect(mixed.alpha).toBe(1);
  });

  it('mixes with black and sets the hue of an achromatic result to 0', () => {
    const half = mixOklab(parseColor('#ffffff'), parseColor('#000000'), 0.5);
    expect(half.l).toBeCloseTo(0.5, 3);
    expect(half.c).toBeLessThan(1e-3);
    expect(mixOklab(parseColor('#000000'), parseColor('#000000'), 0.3).h).toBe(0);
  });

  it('premultiplies alpha: mixing with transparent keeps the colour and scales the opacity', () => {
    const veil = mixOklab(b, { l: 0, c: 0, h: 0, alpha: 0 }, 0.14);
    expect(veil.alpha).toBeCloseTo(0.14, 12);
    expect(veil.l).toBeCloseTo(b.l, 12);
    expect(veil.c).toBeCloseTo(b.c, 12);
    expect(mixOklab({ ...a, alpha: 0 }, { ...b, alpha: 0 }, 0.5).alpha).toBe(0);
  });

  it('rejects p outside [0, 1]', () => {
    expect(() => mixOklab(a, b, -0.01)).toThrow(RangeError);
    expect(() => mixOklab(a, b, 1.01)).toThrow(RangeError);
    expect(() => mixOklab(a, b, Number.NaN)).toThrow(RangeError);
  });
});

describe('contrast', () => {
  const black: Rgb = [0, 0, 0];
  const white: Rgb = [1, 1, 1];

  it('is 21 for black on white, 1 for a colour on itself, and symmetric', () => {
    expect(contrastRatio(black, white)).toBeCloseTo(21, 10);
    expect(contrastRatio(white, black)).toBeCloseTo(21, 10);
    expect(contrastRatio([0.3, 0.4, 0.5], [0.3, 0.4, 0.5])).toBe(1);
  });

  it('uses the sRGB threshold 0.04045 and clamps channels', () => {
    expect(relativeLuminance(white)).toBeCloseTo(1, 12);
    expect(relativeLuminance([0.04045, 0.04045, 0.04045])).toBeCloseTo(0.04045 / 12.92, 12);
    expect(relativeLuminance([2, 2, 2])).toBeCloseTo(1, 12);
    expect(relativeLuminance([-1, -1, -1])).toBe(0);
    // A mid grey: WCAG 2.x reference value 0.2159 for #808080.
    expect(relativeLuminance([128 / 255, 128 / 255, 128 / 255])).toBeCloseTo(0.2159, 4);
  });

  it('measures the console foreground on its page background in dark mode as the console measures it', () => {
    const fg = oklchToSrgb(parseColor('oklch(0.95 0.004 264)'));
    const bg = oklchToSrgb(parseColor('oklch(0.16 0.006 264)'));
    const ratio = contrastRatio(fg, bg);
    expect(ratio).toBeGreaterThan(16.7);
    expect(ratio).toBeLessThan(18.5);
  });
});

describe('colour-vision simulation and deltaE', () => {
  it('keeps greys for every Machado matrix (rows sum to 1)', () => {
    for (const matrix of Object.values(MACHADO_2009)) {
      for (const row of matrix) expect(row[0] + row[1] + row[2]).toBeCloseTo(1, 4);
    }
    const grey: Rgb = [0.5, 0.5, 0.5];
    for (const vision of VISIONS) close(simulateCvd(grey, vision), grey);
  });

  it('returns the input clamped for normal vision', () => {
    close(simulateCvd([0.2, 0.4, 0.6], 'normal'), [0.2, 0.4, 0.6]);
    close(simulateCvd([1.2, -0.1, 0.5], 'normal'), [1, 0, 0.5]);
  });

  it('maps pure red under protanopia to the first matrix column, in linear light', () => {
    const column = MACHADO_2009.protanopia.map((row) => row[0]) as unknown as Rgb;
    close(simulateCvd([1, 0, 0], 'protanopia'), linearToSrgb(column));
  });

  it('OKLab of white is (1, 0, 0) and of black (0, 0, 0)', () => {
    close(srgbToOklab([1, 1, 1]), [1, 0, 0], 3);
    close(srgbToOklab([0, 0, 0]), [0, 0, 0], 6);
  });

  it('deltaE is zero for identical colours and symmetric', () => {
    const a: Rgb = [0.1, 0.6, 0.3];
    const b: Rgb = [0.8, 0.2, 0.4];
    for (const vision of VISIONS) {
      expect(deltaE(a, a, vision)).toBe(0);
      expect(deltaE(a, b, vision)).toBeCloseTo(deltaE(b, a, vision), 10);
    }
    expect(deltaE(a, b)).toBe(deltaE(a, b, 'normal'));
  });

  it('reproduces the defect the chart palette was redesigned for: blue and violet merge in deuteranopia', () => {
    const blue: Rgb = [0x60 / 255, 0xa5 / 255, 0xfa / 255];
    const violet: Rgb = [0xa7 / 255, 0x8b / 255, 0xfa / 255];
    expect(deltaE(blue, violet, 'normal')).toBeGreaterThan(10);
    expect(deltaE(blue, violet, 'deuteranopia')).toBeLessThan(2);
  });

  it('pairDistances gives n(n-1)/2 pairs per vision', () => {
    const colors: Rgb[] = [
      [1, 0, 0],
      [0, 1, 0],
      [0, 0, 1],
      [1, 1, 0],
    ];
    expect(pairDistances(colors)).toHaveLength(6 * VISIONS.length);
    expect(pairDistances(colors, ['tritanopia'])).toHaveLength(6);
  });
});

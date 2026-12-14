// SPDX-License-Identifier: Apache-2.0
/**
 * Simulation of dichromatic colour-vision deficiencies and perceptual distance (no dependency).
 *
 * Simulation: Machado, Oliveira and Fernandes (2009), "A Physiologically-based Model for Simulation
 * of Color Vision Deficiency", IEEE TVCG 15(6), severity 1.0, applied in LINEAR sRGB as the authors
 * prescribe. Distance: Euclidean in OKLab (Ottosson, 2020) times 100 (about 2 is just noticeable,
 * 10 or more means two series are not confused at a glance).
 */
import type { Rgb, Vision } from './api.js';
import { srgbChannelToLinear, srgbToOklab } from './oklab.js';

export const VISIONS: readonly Vision[] = ['normal', 'deuteranopia', 'protanopia', 'tritanopia'];

type Matrix = readonly [Rgb, Rgb, Rgb];

/** Machado 2009, severity 1.0 row of the severity table. */
export const MACHADO_2009: Record<Exclude<Vision, 'normal'>, Matrix> = {
  protanopia: [
    [0.152286, 1.052583, -0.204868],
    [0.114503, 0.786281, 0.099216],
    [-0.003882, -0.048116, 1.051998],
  ],
  deuteranopia: [
    [0.367322, 0.860646, -0.227968],
    [0.280085, 0.672501, 0.047413],
    [-0.01182, 0.04294, 0.968881],
  ],
  tritanopia: [
    [1.255528, -0.076749, -0.178779],
    [-0.078411, 0.930809, 0.147602],
    [0.004733, 0.691367, 0.3039],
  ],
};

const clamp01 = (value: number): number => Math.min(1, Math.max(0, value));

/** Linear light to gamma-encoded sRGB, clamped to [0, 1]. */
export function linearToSrgb(rgb: Rgb): Rgb {
  return rgb.map((value) => {
    const c = clamp01(value);
    return c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055;
  }) as Rgb;
}

const apply = (m: Matrix, [r, g, b]: Rgb): Rgb => m.map((row) => row[0] * r + row[1] * g + row[2] * b) as Rgb;

export function simulateCvd(rgb: Rgb, vision: Vision): Rgb {
  if (vision === 'normal') return rgb.map(clamp01) as Rgb;
  const linear = rgb.map(srgbChannelToLinear) as Rgb;
  return linearToSrgb(apply(MACHADO_2009[vision], linear));
}

export function deltaE(a: Rgb, b: Rgb, vision: Vision = 'normal'): number {
  const [l1, a1, b1] = srgbToOklab(simulateCvd(a, vision));
  const [l2, a2, b2] = srgbToOklab(simulateCvd(b, vision));
  return 100 * Math.hypot(l1 - l2, a1 - a2, b1 - b2);
}

export interface PairDistance {
  i: number;
  j: number;
  vision: Vision;
  delta: number;
}

/** Every pair of a series, for each vision: the material of the budget check and of reports. */
export function pairDistances(colors: readonly Rgb[], visions: readonly Vision[] = VISIONS): PairDistance[] {
  const out: PairDistance[] = [];
  for (const vision of visions) {
    for (let i = 0; i < colors.length; i++) {
      for (let j = i + 1; j < colors.length; j++) {
        out.push({ i, j, vision, delta: deltaE(colors[i] as Rgb, colors[j] as Rgb, vision) });
      }
    }
  }
  return out;
}

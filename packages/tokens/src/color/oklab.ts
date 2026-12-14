// SPDX-License-Identifier: Apache-2.0
/**
 * OKLCH parsing, conversion to sRGB and `color-mix(in oklab, ...)`. Ported from the contrast and
 * token-parsing helpers of the console's former token package; the matrices are those of Bjorn
 * Ottosson (adopted by CSS Color 4), so results are identical to the digit.
 *
 * No dependency, no DOM, no Node API.
 */
import type { Oklch, Rgb } from './api.js';

const clamp01 = (value: number): number => Math.min(1, Math.max(0, value));

/** A channel below this chroma is treated as achromatic (hue 0). */
const ACHROMATIC = 1e-6;

const HEX_RE = /^#([0-9a-f]{3,4}|[0-9a-f]{6}|[0-9a-f]{8})$/;
const NUMBER = String.raw`[+-]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?`;
const OKLCH_RE = new RegExp(
  String.raw`^oklch\(\s*(${NUMBER})(%?)\s+(${NUMBER})\s+(${NUMBER})(?:deg)?\s*(?:/\s*(${NUMBER})(%?)\s*)?\)$`,
);

/** Gamma-encoded sRGB channel to linear light (threshold 0.04045), input clamped to [0, 1]. */
export function srgbChannelToLinear(value: number): number {
  const c = clamp01(value);
  return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
}

/** Linear light to gamma-encoded sRGB, sign-preserving and NOT clamped (out-of-gamut stays visible). */
function linearChannelToSrgb(value: number): number {
  const sign = value < 0 ? -1 : 1;
  const abs = Math.abs(value);
  return sign * (abs <= 0.0031308 ? 12.92 * abs : 1.055 * abs ** (1 / 2.4) - 0.055);
}

/** Gamma-encoded sRGB to OKLab `[L, a, b]`; channels are clamped to [0, 1] first. */
export function srgbToOklab(rgb: Rgb): [number, number, number] {
  const r = srgbChannelToLinear(rgb[0]);
  const g = srgbChannelToLinear(rgb[1]);
  const b = srgbChannelToLinear(rgb[2]);
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  return [
    0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s,
    1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s,
    0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s,
  ];
}

/** OKLab to OKLCH (hue in degrees [0, 360), 0 when achromatic). */
function labToOklch(l: number, a: number, b: number, alpha: number): Oklch {
  const chroma = Math.hypot(a, b);
  if (chroma < ACHROMATIC) return { l, c: 0, h: 0, alpha };
  return { l, c: chroma, h: ((Math.atan2(b, a) * 180) / Math.PI + 360) % 360, alpha };
}

/** OKLCH to OKLab `[L, a, b]`. */
function oklchToLab({ l, c, h }: Oklch): [number, number, number] {
  const hr = (h * Math.PI) / 180;
  return [l, c * Math.cos(hr), c * Math.sin(hr)];
}

function invalid(value: string): Error {
  return new Error(`Invalid colour: ${JSON.stringify(value)}`);
}

export function parseColor(value: string): Oklch {
  if (typeof value !== 'string') throw invalid(String(value));
  const text = value.trim().toLowerCase();

  const hex = HEX_RE.exec(text);
  if (hex) {
    let digits = hex[1] as string;
    if (digits.length <= 4) digits = [...digits].map((d) => d + d).join('');
    const channel = (index: number): number => parseInt(digits.slice(index * 2, index * 2 + 2), 16) / 255;
    const alpha = digits.length === 8 ? channel(3) : 1;
    const [l, a, b] = srgbToOklab([channel(0), channel(1), channel(2)]);
    return labToOklch(l, a, b, alpha);
  }

  const match = OKLCH_RE.exec(text);
  if (match) {
    const [, lText, lPercent, cText, hText, aText, aPercent] = match;
    const l = Number(lText) / (lPercent ? 100 : 1);
    const c = Number(cText);
    const h = Number(hText);
    const alpha = aText === undefined ? 1 : Number(aText) / (aPercent ? 100 : 1);
    if (![l, c, h, alpha].every(Number.isFinite) || l < 0 || l > 1 || c < 0 || alpha < 0 || alpha > 1) {
      throw invalid(value);
    }
    return { l, c, h: h >= 0 && h < 360 ? h : ((h % 360) + 360) % 360, alpha };
  }
  throw invalid(value);
}

export function oklchToSrgb(color: Oklch): Rgb {
  const [l, a, b] = oklchToLab(color);
  const l_ = l + 0.3963377774 * a + 0.2158037573 * b;
  const m_ = l - 0.1055613458 * a - 0.0638541728 * b;
  const s_ = l - 0.0894841775 * a - 1.291485548 * b;
  const L = l_ ** 3;
  const M = m_ ** 3;
  const S = s_ ** 3;
  return [
    linearChannelToSrgb(4.0767416621 * L - 3.3077115913 * M + 0.2309699292 * S),
    linearChannelToSrgb(-1.2684380046 * L + 2.6097574011 * M - 0.3413193965 * S),
    linearChannelToSrgb(-0.0041960863 * L - 0.7034186147 * M + 1.707614701 * S),
  ];
}

export function isInSrgbGamut(color: Oklch, epsilon: number = 0.0005): boolean {
  return oklchToSrgb(color).every((v) => v >= -epsilon && v <= 1 + epsilon);
}

export function mixOklab(a: Oklch, b: Oklch, p: number): Oklch {
  if (!(p >= 0 && p <= 1)) throw new RangeError(`mixOklab: p must be in [0, 1], got ${p}`);
  if (p === 1) return { ...a };
  if (p === 0) return { ...b };
  const [l1, a1, b1] = oklchToLab(a);
  const [l2, a2, b2] = oklchToLab(b);
  const q = 1 - p;
  if (a.alpha === 1 && b.alpha === 1) {
    return labToOklch(l1 * p + l2 * q, a1 * p + a2 * q, b1 * p + b2 * q, 1);
  }
  // Premultiplied alpha, as CSS Color 4 interpolates.
  const wa = a.alpha * p;
  const wb = b.alpha * q;
  const alpha = wa + wb;
  if (alpha === 0) return { l: 0, c: 0, h: 0, alpha: 0 };
  return labToOklch(
    (l1 * wa + l2 * wb) / alpha,
    (a1 * wa + a2 * wb) / alpha,
    (b1 * wa + b2 * wb) / alpha,
    alpha,
  );
}

export function toHex(rgb: Rgb): string {
  return `#${rgb
    .map((v) =>
      Math.round(clamp01(v) * 255)
        .toString(16)
        .padStart(2, '0'),
    )
    .join('')}`;
}

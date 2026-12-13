// SPDX-License-Identifier: Apache-2.0
/**
 * FROZEN INTERFACE (contract v1): the colour-science API of @graalsystems/tokens (`@graalsystems/tokens/color`).
 *
 * Types and signatures only: every body throws. The implementation lives in sibling modules of
 * `src/color/` (contrast, cvd, oklab, ...) and `src/color/index.ts` re-exports THEM, not this file.
 * An implementation module must be assignable to the matching declaration here; a compile-time
 * check (`const _check: typeof api.parseColor = parseColor`) is recommended. See docs/contract.md
 * section 4 for the numeric conventions.
 *
 * No dependency, no DOM, no Node API: this code runs in a browser, in Node and in a worker.
 */

/** Placeholder body of the frozen signatures: replaced by the real implementation, never by a caller. */
function notImplemented(..._args: unknown[]): never {
  throw new Error('not implemented');
}

/**
 * A colour in OKLCH. `l` in [0, 1], `c` >= 0 (about 0 to 0.4), `h` in degrees [0, 360), `alpha` in [0, 1].
 * For an achromatic colour (`c` near 0) the hue is not meaningful: producers set `h` to 0.
 */
export interface Oklch {
  l: number;
  c: number;
  h: number;
  alpha: number;
}

/**
 * Gamma-encoded sRGB, each channel nominally in [0, 1]. NOT clamped: a channel outside [0, 1] means
 * the colour is outside the sRGB gamut (see `isInSrgbGamut`). Functions that need a displayable
 * colour (`toHex`, `contrastRatio`, `simulateCvd`, `deltaE`) clamp to [0, 1] first.
 */
export type Rgb = [number, number, number];

/** A colour-vision condition. `normal` applies no simulation. */
export type Vision = 'normal' | 'deuteranopia' | 'protanopia' | 'tritanopia';

/** Every vision, in the order the budget evaluates them. */
export const VISIONS: readonly Vision[] = ['normal', 'deuteranopia', 'protanopia', 'tritanopia'];

/**
 * Parse a colour literal. Accepted forms (case-insensitive, surrounding whitespace ignored):
 *   - `#rgb`, `#rgba`, `#rrggbb`, `#rrggbbaa`
 *   - `oklch(L C H)` and `oklch(L C H / A)`, with L in [0, 1] (or a percentage), C a number, H in
 *     degrees (a trailing `deg` is accepted), A in [0, 1] (or a percentage)
 * A hex colour is converted to OKLCH through linear sRGB and OKLab (matrices of Bjorn Ottosson).
 * Throws `Error` (message starting with `Invalid colour`) on any other input, including `var()`,
 * names and `color-mix()`.
 */
export function parseColor(value: string): Oklch {
  return notImplemented(value);
}

/**
 * OKLCH to gamma-encoded sRGB (OKLCH -> OKLab -> linear sRGB -> gamma), NOT clamped. Alpha is
 * ignored. Matrices and transfer function as in CSS Color 4 / the lacydon `contrast.ts` they are
 * ported from, so that results are identical to the digit.
 */
export function oklchToSrgb(color: Oklch): Rgb {
  return notImplemented(color);
}

/**
 * `color-mix(in oklab, a p%, b)`: linear interpolation of L, a, b with premultiplied alpha, `p` being
 * the proportion of `a` in [0, 1] (`p = 1` returns `a`, `p = 0` returns `b`). The result is returned
 * as OKLCH (hue 0 when achromatic). The mix of two colours that are both in the sRGB gamut is not
 * guaranteed to be in gamut; callers that need a hex clamp through `toHex`.
 * Throws `RangeError` when `p` is outside [0, 1].
 */
export function mixOklab(a: Oklch, b: Oklch, p: number): Oklch {
  return notImplemented(a, b, p);
}

/**
 * Gamma-encoded sRGB to `#rrggbb`, LOWERCASE, each channel clamped to [0, 1] then rounded to the
 * nearest integer of 0..255. No alpha: a fourth channel is not part of the contract.
 */
export function toHex(rgb: Rgb): string {
  return notImplemented(rgb);
}

/**
 * WCAG 2.x contrast ratio of two opaque colours, in [1, 21], symmetric. Relative luminance with the
 * sRGB threshold 0.04045 (the value lacydon uses); channels are clamped to [0, 1] first.
 */
export function contrastRatio(a: Rgb, b: Rgb): number {
  return notImplemented(a, b);
}

/** WCAG 2.x relative luminance of an opaque colour, in [0, 1] (same conventions as `contrastRatio`). */
export function relativeLuminance(rgb: Rgb): number {
  return notImplemented(rgb);
}

/**
 * True when every sRGB channel of `color` lies within [-epsilon, 1 + epsilon]. The default epsilon is
 * 0.0005, the tolerance of lacydon's gamut test.
 */
export function isInSrgbGamut(color: Oklch, epsilon: number = 0.0005): boolean {
  return notImplemented(color, epsilon);
}

/**
 * The colour as an eye with `vision` perceives it: Machado, Oliveira and Fernandes (2009), severity
 * 1.0, applied in LINEAR sRGB, result gamma-encoded and clamped. `normal` returns the input clamped.
 */
export function simulateCvd(rgb: Rgb, vision: Vision): Rgb {
  return notImplemented(rgb, vision);
}

/**
 * Perceptual distance: Euclidean distance in OKLab, multiplied by 100, between two sRGB colours as
 * seen by an eye with `vision` (both simulated first). About 2 is just noticeable; the budget asks
 * for at least 10 between any two chart series.
 */
export function deltaE(a: Rgb, b: Rgb, vision: Vision = 'normal'): number {
  return notImplemented(a, b, vision);
}

// SPDX-License-Identifier: Apache-2.0
/** WCAG 2.x relative luminance and contrast ratio of opaque sRGB colours. */
import type { Rgb } from './api.js';
import { srgbChannelToLinear } from './oklab.js';

export function relativeLuminance(rgb: Rgb): number {
  const r = srgbChannelToLinear(rgb[0]);
  const g = srgbChannelToLinear(rgb[1]);
  const b = srgbChannelToLinear(rgb[2]);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

export function contrastRatio(a: Rgb, b: Rgb): number {
  const la = relativeLuminance(a);
  const lb = relativeLuminance(b);
  const [hi, lo] = la > lb ? [la, lb] : [lb, la];
  return (hi + 0.05) / (lo + 0.05);
}

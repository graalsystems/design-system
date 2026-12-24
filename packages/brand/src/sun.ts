// SPDX-License-Identifier: Apache-2.0
/**
 * The setting sun of the mark, top to bottom: the same gradient as in `logos/graal-logo-color.svg` and
 * `logos/graal-sigle-color.svg` (a test keeps them equal), for a renderer that draws the paths itself.
 * Coordinates are in the units of the mark (0 to 100), `gradientUnits="userSpaceOnUse"`.
 */
export const SUN_GRADIENT = {
  y1: 50,
  y2: 81,
  stops: [
    { offset: 0, color: '#FFB53D' },
    { offset: 0.36, color: '#FF7452' },
    { offset: 0.7, color: '#FF3DB4' },
    { offset: 1, color: '#9B4DFF' },
  ],
} as const;

// SPDX-License-Identifier: Apache-2.0
import { expect, test } from '@playwright/test';
import { MODES, THEMES, ready, url } from './helpers.js';

/**
 * The effective value computed by `@graalsystems/theme` (the swatches of the Tokens page) must be what the
 * browser paints from the CSS (`tokens.css` + the theme's `toCss()` output): the two pipelines agree.
 */
for (const theme of THEMES) {
  for (const mode of MODES) {
    test(`effectiveTokens() matches the painted CSS: ${theme} / ${mode}`, async ({ page }) => {
      await page.goto(url(theme, mode, 'tokens'));
      await ready(page);
      const mismatches = await page.evaluate((currentMode) => {
        const canvas = document.createElement('canvas');
        canvas.width = 1;
        canvas.height = 1;
        const ctx = canvas.getContext('2d', { willReadFrequently: true });
        if (!ctx) throw new Error('No 2d canvas');
        const rgb = (value: string): number[] => {
          ctx.clearRect(0, 0, 1, 1);
          ctx.fillStyle = 'black';
          ctx.fillStyle = value;
          ctx.fillRect(0, 0, 1, 1);
          return Array.from(ctx.getImageData(0, 0, 1, 1).data).slice(0, 3);
        };
        const out: string[] = [];
        for (const row of Array.from(document.querySelectorAll('[data-role]'))) {
          const role = row.getAttribute('data-role') ?? '';
          const swatch = row.querySelector(`[data-testid="swatch-${role}-${currentMode}"]`);
          const live = row.querySelector(`[data-testid="live-${role}"]`);
          if (!(swatch instanceof HTMLElement) || !(live instanceof HTMLElement)) continue;
          const effective = swatch.style.backgroundColor;
          if (!effective) continue; // alpha roles have no effective value
          const painted = getComputedStyle(live).backgroundColor;
          const a = rgb(effective);
          const b = rgb(painted);
          if (a.some((channel, index) => Math.abs(channel - (b[index] ?? 0)) > 2)) {
            out.push(
              `${role}: effective ${effective} (${a.join(',')}) vs painted ${painted} (${b.join(',')})`,
            );
          }
        }
        return out;
      }, mode);
      expect(mismatches, mismatches.join('\n')).toEqual([]);
    });
  }
}

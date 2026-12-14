// SPDX-License-Identifier: Apache-2.0
import { expect, test } from '@playwright/test';
import { backgroundEqualsText, format, variablesResolve } from './guards.js';
import { MODES, THEMES, reactModules, ready, url, watchErrors } from './helpers.js';

const MODULES = reactModules();

test('every module of @graalsystems/react has its Components section', async ({ page }) => {
  expect(MODULES.length, 'the modules of @graalsystems/react').toBeGreaterThanOrEqual(57);
  await page.goto('/?page=components&bare=1');
  await ready(page);
  const sections = await page
    .locator('[data-section]')
    .evaluateAll((nodes) => nodes.map((node) => node.getAttribute('data-section')));
  expect(
    MODULES.filter((id) => !sections.includes(id)),
    'modules without a section',
  ).toEqual([]);
  expect(
    sections.filter((id) => id && !MODULES.includes(id)),
    'sections without a module',
  ).toEqual([]);
});

// Every Components section, in every theme and mode, rendered alone in bare mode with its overlays open.
for (const theme of THEMES) {
  for (const mode of MODES) {
    test.describe(`${theme} / ${mode}`, () => {
      for (const section of MODULES) {
        test(`section ${section}`, async ({ page }, testInfo) => {
          const errors = watchErrors(page);
          await page.goto(url(theme, mode, 'components', { section, open: '1' }));
          await ready(page);
          await expect(page.locator(`[data-section="${section}"]`)).toBeVisible();
          await expect(page.locator('html')).toHaveAttribute('data-theme', theme);
          await expect(page.locator('html')).toHaveAttribute('data-mode', mode);
          // Let the enter animations of the overlays (150 to 200 ms) finish.
          await page.waitForTimeout(450);

          const findings = [...(await backgroundEqualsText(page)), ...(await variablesResolve(page))];

          await testInfo.attach(`${section}-${theme}-${mode}.png`, {
            body: await page.screenshot({ fullPage: true }),
            contentType: 'image/png',
          });

          expect(errors, `console and page errors:\n${errors.join('\n')}`).toEqual([]);
          expect(findings, `guards:\n${format(findings)}`).toEqual([]);
        });
      }
    });
  }
}

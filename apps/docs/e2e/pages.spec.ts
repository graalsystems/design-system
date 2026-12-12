// SPDX-License-Identifier: Apache-2.0
import { expect, test } from '@playwright/test';
import { backgroundEqualsText, format, variablesResolve } from './guards.js';
import { MODES, THEMES, ready, url, watchErrors } from './helpers.js';

// The other pages: no console error, nothing unresolved, a screenshot attached.
for (const page_ of ['tokens', 'scales', 'theming'] as const) {
  for (const theme of THEMES) {
    for (const mode of MODES) {
      test(`${page_} page / ${theme} / ${mode}`, async ({ page }, testInfo) => {
        const errors = watchErrors(page);
        await page.goto(url(theme, mode, page_));
        await ready(page);
        await expect(page.locator(`[data-page="${page_}"]`)).toBeVisible();
        const findings = [...(await backgroundEqualsText(page)), ...(await variablesResolve(page))];
        await testInfo.attach(`${page_}-${theme}-${mode}.png`, {
          body: await page.screenshot({ fullPage: true }),
          contentType: 'image/png',
        });
        expect(errors, errors.join('\n')).toEqual([]);
        expect(findings, format(findings)).toEqual([]);
      });
    }
  }
}

test('the chrome navigates between the pages', async ({ page }) => {
  await page.goto('/');
  await ready(page);
  for (const id of ['scales', 'components', 'theming', 'tokens'] as const) {
    await page.getByTestId(`page-${id}`).click();
    await expect(page.locator(`[data-page="${id}"]`)).toBeVisible();
    await expect(page).toHaveURL(new RegExp(`page=${id}`));
  }
});

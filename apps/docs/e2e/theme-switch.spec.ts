// SPDX-License-Identifier: Apache-2.0
import { expect, test, type Page } from '@playwright/test';
import { EXAMPLE_THEME, MODES, ready, url, watchErrors } from './helpers.js';

const variable = (page: Page, name: string): Promise<string> =>
  page.evaluate(
    (property) => getComputedStyle(document.documentElement).getPropertyValue(property).trim(),
    name,
  );

const radiusOf = (page: Page, selector: string): Promise<string> =>
  page
    .locator(selector)
    .first()
    .evaluate((node) => getComputedStyle(node).borderTopLeftRadius);

for (const mode of MODES) {
  test(`switching to the example theme sets its primary in ${mode}`, async ({ page }) => {
    const errors = watchErrors(page);
    await page.goto(url('graal', mode, 'tokens', {}, false));
    await ready(page);
    const before = await variable(page, '--g-primary');
    expect(before).not.toBe('');

    await page.getByTestId('theme-acme').click();
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'acme');
    await expect(page).toHaveURL(/theme=acme/);

    const after = await variable(page, '--g-primary');
    expect(after).toBe(EXAMPLE_THEME.tokens[mode]['primary']);
    expect(after).not.toBe(before);
    expect(await variable(page, '--g-primary-text')).toBe(EXAMPLE_THEME.tokens[mode]['primary-text']);

    // And back: the shipped theme's own value returns.
    await page.getByTestId('theme-graal').click();
    expect(await variable(page, '--g-primary')).toBe(before);
    expect(errors).toEqual([]);
  });
}

test('switching the mode changes --g-background, in every theme', async ({ page }) => {
  const errors = watchErrors(page);
  for (const theme of ['graal', 'graal-night', 'acme'] as const) {
    await page.goto(url(theme, 'dark', 'tokens', {}, false));
    await ready(page);
    const dark = await variable(page, '--g-background');
    await page.getByTestId('mode-light').click();
    await expect(page.locator('html')).toHaveAttribute('data-mode', 'light');
    const light = await variable(page, '--g-background');
    expect(light, `${theme}: background in light`).not.toBe('');
    expect(light, `${theme}: background changes with the mode`).not.toBe(dark);
    await page.getByTestId('mode-dark').click();
    expect(await variable(page, '--g-background')).toBe(dark);
  }
  expect(errors).toEqual([]);
});

test('the URL is the state: reloading keeps theme, mode and page', async ({ page }) => {
  await page.goto(url('acme', 'light', 'scales', {}, false));
  await ready(page);
  await page.getByTestId('page-theming').click();
  await page.reload();
  await ready(page);
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'acme');
  await expect(page.locator('html')).toHaveAttribute('data-mode', 'light');
  await expect(page.locator('[data-page="theming"]')).toBeVisible();
});

test.describe('radii', () => {
  const expectations = [
    { theme: 'graal', control: '6px', surface: '8px' },
    { theme: 'graal-night', control: '0px', surface: '0px' },
    {
      theme: 'acme',
      control: `${EXAMPLE_THEME.radius.control}px`,
      surface: `${EXAMPLE_THEME.radius.surface}px`,
    },
  ] as const;
  for (const { theme, control, surface } of expectations) {
    for (const mode of MODES) {
      test(`${theme} / ${mode}: Button ${control}, Card ${surface}`, async ({ page }) => {
        const errors = watchErrors(page);
        await page.goto(url(theme, mode, 'components', { section: 'button' }));
        await ready(page);
        expect(await radiusOf(page, '[data-slot="button"][data-variant="default"]')).toBe(control);
        await page.goto(url(theme, mode, 'components', { section: 'card' }));
        await ready(page);
        expect(await radiusOf(page, '[data-slot="card"]')).toBe(surface);
        expect(errors).toEqual([]);
      });
    }
  }
});

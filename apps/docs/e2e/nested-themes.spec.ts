// SPDX-License-Identifier: Apache-2.0
// A theme nested in another one starts again from its own values: the nearest `data-theme` wins.
// Before every theme stated its whole palette, a `graal` / `graal-night` island inside an `acme` page kept
// acme's colours, because `graal` emitted no rule and acme's rules still reached the island's content.
import { expect, test, type Page } from '@playwright/test';
import { CONTRACT_VARIABLES, MODES, ready, url, watchErrors, type Mode, type ThemeId } from './helpers.js';

const PAIRS: [outer: ThemeId, inner: ThemeId][] = [
  ['acme', 'graal'],
  ['acme', 'graal-night'],
  ['graal', 'acme'],
  ['graal-night', 'acme'],
];

/** What an element computes: every runtime variable of the contract, and the colour it paints. */
async function computed(page: Page, selector: string): Promise<Record<string, string>> {
  return page
    .locator(selector)
    .first()
    .evaluate((node, names) => {
      const style = getComputedStyle(node);
      const probe = document.createElement('i');
      probe.style.cssText =
        'background:var(--g-primary);color:var(--g-foreground);border-radius:var(--g-radius-control)';
      node.append(probe);
      const painted = getComputedStyle(probe);
      const out: Record<string, string> = {
        'painted background': painted.backgroundColor,
        'painted color': painted.color,
        'painted radius': painted.borderTopLeftRadius,
      };
      probe.remove();
      for (const name of names) out[name] = style.getPropertyValue(name).trim();
      return out;
    }, CONTRACT_VARIABLES);
}

/** The theme alone on the page: the values every island of that theme and mode must reproduce. */
async function reference(page: Page, theme: ThemeId, mode: Mode): Promise<Record<string, string>> {
  await page.goto(url(theme, mode, 'tokens'));
  await ready(page);
  return computed(page, 'html');
}

async function island(page: Page, theme: ThemeId, mode: Mode | null): Promise<void> {
  await page.evaluate(
    ({ theme: id, mode: own }) => {
      const host = document.createElement('section');
      host.id = 'island';
      host.setAttribute('data-theme', id);
      if (own !== null) host.setAttribute('data-mode', own);
      host.textContent = 'island';
      document.body.append(host);
    },
    { theme, mode },
  );
}

for (const [outer, inner] of PAIRS) {
  for (const mode of MODES) {
    const other: Mode = mode === 'dark' ? 'light' : 'dark';
    test.describe(`${inner} island in ${outer}, page in ${mode}`, () => {
      test('the island carries only data-theme: it takes the theme and the mode of the page', async ({
        page,
      }) => {
        const errors = watchErrors(page);
        const expected = await reference(page, inner, mode);
        const outerAlone = await reference(page, outer, mode);
        // The pair must differ, or the test proves nothing.
        expect(
          expected['--g-primary'] !== outerAlone['--g-primary'] ||
            expected['--g-radius-control'] !== outerAlone['--g-radius-control'],
        ).toBe(true);

        await page.goto(url(outer, mode, 'tokens'));
        await ready(page);
        await island(page, inner, null);
        expect(await computed(page, '#island')).toEqual(expected);
        expect(errors).toEqual([]);
      });

      test('the island carries data-theme and data-mode, the same mode as the page', async ({ page }) => {
        const expected = await reference(page, inner, mode);
        await page.goto(url(outer, mode, 'tokens'));
        await ready(page);
        await island(page, inner, mode);
        expect(await computed(page, '#island')).toEqual(expected);
      });

      test('the island carries data-theme and the other mode', async ({ page }) => {
        const expected = await reference(page, inner, other);
        await page.goto(url(outer, mode, 'tokens'));
        await ready(page);
        await island(page, inner, other);
        expect(await computed(page, '#island')).toEqual(expected);
      });

      test('the outer page keeps its own values', async ({ page }) => {
        const expected = await reference(page, outer, mode);
        await page.goto(url(outer, mode, 'tokens'));
        await ready(page);
        await island(page, inner, mode);
        expect(await computed(page, 'html')).toEqual(expected);
      });
    });
  }
}

test('an island with no data-mode inside a light block of a dark page is light', async ({ page }) => {
  const expected = await reference(page, 'graal', 'light');
  await page.goto(url('acme', 'dark', 'tokens'));
  await ready(page);
  await page.evaluate(() => {
    const light = document.createElement('div');
    light.setAttribute('data-mode', 'light');
    const host = document.createElement('section');
    host.id = 'island';
    host.setAttribute('data-theme', 'graal');
    light.append(host);
    document.body.append(light);
  });
  expect(await computed(page, '#island')).toEqual(expected);
});

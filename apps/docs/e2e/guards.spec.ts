// SPDX-License-Identifier: Apache-2.0
import { expect, test } from '@playwright/test';
import { backgroundEqualsText, variablesResolve } from './guards.js';
import { ready, url } from './helpers.js';

// A guard that cannot fail is worth nothing: break the page on purpose and see each guard notice.
test.describe('the guards have teeth', () => {
  test('background = text is reported', async ({ page }) => {
    await page.goto(url('graal', 'dark', 'components', { section: 'alert' }));
    await ready(page);
    expect(await backgroundEqualsText(page)).toEqual([]);
    // A token that did not resolve: the text takes the colour of the surface it is on.
    await page.addStyleTag({ content: '[data-slot="alert"] { color: var(--g-neutral-subtle) !important; }' });
    await page.addStyleTag({ content: '[data-slot="alert"] p { color: transparent !important; }' });
    const findings = await backgroundEqualsText(page);
    expect(findings.length).toBeGreaterThan(0);
    expect(findings[0]?.kind).toBe('background=text');
  });

  test('a text as dark as its dark surface is reported (dark mode, unresolved role)', async ({ page }) => {
    await page.goto(url('graal', 'dark', 'components', { section: 'lead' }));
    await ready(page);
    await page.addStyleTag({ content: '[data-slot="lead"] { color: var(--g-background) !important; }' });
    const findings = await backgroundEqualsText(page);
    expect(findings.map((finding) => finding.kind)).toContain('background=text');
  });

  test('an unset contract variable is reported', async ({ page }) => {
    await page.goto(url('graal', 'dark', 'components', { section: 'button' }));
    await ready(page);
    expect(await variablesResolve(page)).toEqual([]);
    await page.addStyleTag({ content: ':root:root { --g-primary: initial; }' });
    const findings = await variablesResolve(page);
    expect(findings.map((finding) => finding.detail).join('\n')).toContain('--g-primary');
  });
});

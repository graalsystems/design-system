// SPDX-License-Identifier: Apache-2.0
import { describe, expect, it } from 'vitest';
import type { ResolvedTheme } from '../src/api.js';
import { toCss } from '../src/css.js';
import { applyServedThemeCss, applyTheme } from '../src/dom.js';
import { example, resolved } from './helpers.js';
import { fakeDocument } from './fake-dom.js';

describe('applyTheme', () => {
  it('sets data-theme and data-mode, idempotently', () => {
    const dom = fakeDocument();
    const root = dom.root as unknown as HTMLElement;
    applyTheme('acme', 'light', root);
    applyTheme('acme', 'light', root);
    expect(dom.root.dataset).toEqual({ theme: 'acme', mode: 'light' });
    applyTheme('graal', 'dark', root);
    expect(dom.root.dataset).toEqual({ theme: 'graal', mode: 'dark' });
  });

  it('refuses an id that is not a theme id and a mode that is not a mode', () => {
    const root = fakeDocument().root as unknown as HTMLElement;
    expect(() => applyTheme('"]x', 'dark', root)).toThrow(RangeError);
    expect(() => applyTheme('acme', 'dusk' as never, root)).toThrow(RangeError);
  });
});

describe('applyServedThemeCss', () => {
  const acme = resolved(example);

  it('creates the style, the favicon link and data-default-mode', () => {
    const dom = fakeDocument();
    applyServedThemeCss(acme, { document: dom.document });
    expect(dom.style()?.id).toBe('graal-theme');
    expect(dom.style()?.textContent).toBe(toCss(acme, { selector: ':root:root' }));
    expect(dom.icon()?.getAttribute('href')).toBe('/favicon.svg');
    expect(dom.icon()?.getAttribute('rel')).toBe('icon');
    expect(dom.root.getAttribute('data-default-mode')).toBe('light');
  });

  it('is idempotent and a second call replaces the first theme entirely', () => {
    const dom = fakeDocument();
    applyServedThemeCss(acme, { document: dom.document });
    applyServedThemeCss(acme, { document: dom.document });
    expect(dom.head.children.filter((child) => child.tag === 'style')).toHaveLength(1);
    expect(dom.head.children.filter((child) => child.tag === 'link')).toHaveLength(1);

    const plain = {
      schema_version: 1,
      id: 'plain',
      product_name: 'Plain',
      default_mode: 'dark',
      tokens: { dark: {}, light: {} },
    } as ResolvedTheme;
    applyServedThemeCss(plain, { document: dom.document });
    expect(dom.style()?.textContent).toBe(toCss(plain, { selector: ':root:root' }));
    expect(dom.style()?.textContent).not.toContain('@font-face');
    expect(dom.icon()).toBeUndefined();
    expect(dom.root.getAttribute('data-default-mode')).toBe('dark');
  });

  it('honours styleId and the css options (the selector defaults to :root:root)', () => {
    const dom = fakeDocument();
    applyServedThemeCss(acme, {
      document: dom.document,
      styleId: 'custom',
      css: { minify: true, assetBase: '/api/v1/theme' },
    });
    expect(dom.style()?.id).toBe('custom');
    expect(dom.style()?.textContent).toContain(':root:root:not([data-mode="light"])');
    expect(dom.style()?.textContent).toContain('url("/api/v1/theme/inter-display-600.woff2")');
  });
});

// SPDX-License-Identifier: Apache-2.0
import type { ApplyServedThemeOptions, Mode, ResolvedTheme } from './api.js';
import { toCss } from './css.js';
import { isResolvedAsset, PATTERNS } from './model.js';

/** Select the brand and the mode on an element (`data-theme`, `data-mode`). Idempotent. */
export function applyTheme(themeId: string, mode: Mode, root?: HTMLElement): void {
  if (!PATTERNS.themeId.test(themeId)) throw new RangeError('applyTheme: invalid theme id');
  if (mode !== 'dark' && mode !== 'light') throw new RangeError('applyTheme: invalid mode');
  const element = root ?? document.documentElement;
  element.dataset['theme'] = themeId;
  element.dataset['mode'] = mode;
}

/** Apply a theme served by an API: its `<style>`, its favicon and its default mode. Idempotent. */
export function applyServedThemeCss(theme: ResolvedTheme, opts: ApplyServedThemeOptions = {}): void {
  const doc = opts.document ?? document;
  const styleId = opts.styleId ?? 'graal-theme';
  const css = toCss(theme, { selector: ':root:root', ...opts.css });

  let style = doc.getElementById(styleId);
  if (!style) {
    style = doc.createElement('style');
    style.id = styleId;
    doc.head.appendChild(style);
  }
  style.textContent = css;

  const link = doc.querySelector('link[rel="icon"]');
  if (isResolvedAsset(theme.favicon)) {
    const icon = link ?? doc.createElement('link');
    icon.setAttribute('rel', 'icon');
    icon.setAttribute('href', theme.favicon);
    if (!link) doc.head.appendChild(icon);
  } else {
    link?.remove();
  }

  const root = doc.documentElement;
  if (theme.default_mode === 'dark' || theme.default_mode === 'light') {
    root.setAttribute('data-default-mode', theme.default_mode);
  } else {
    root.removeAttribute('data-default-mode');
  }
}

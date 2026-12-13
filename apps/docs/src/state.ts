// SPDX-License-Identifier: Apache-2.0
import { useSyncExternalStore } from 'react';
import { applyTheme } from '@graalsystems/theme/dom';
import { THEME_IDS, MODES, loadTheme, type Mode, type ThemeId } from './themes.js';

export const PAGES = ['tokens', 'scales', 'components', 'theming'] as const;
export type PageId = (typeof PAGES)[number];

export interface UrlState {
  theme: ThemeId;
  mode: Mode;
  page: PageId;
  /** No chrome: for screenshots. */
  bare: boolean;
  /** Components page only: render a single section. */
  section: string | null;
  /** Components page only: open the overlays (dialog, menu, tooltip...) at once. */
  open: boolean;
}

function pick<T extends string>(value: string | null, allowed: readonly T[], fallback: T): T {
  return allowed.find((candidate) => candidate === value) ?? fallback;
}

export function parseState(search: string): UrlState {
  const params = new URLSearchParams(search);
  return {
    theme: pick(params.get('theme'), THEME_IDS, 'graal'),
    mode: pick(params.get('mode'), MODES, 'dark'),
    page: pick(params.get('page'), PAGES, 'tokens'),
    bare: params.get('bare') === '1',
    section: params.get('section'),
    open: params.get('open') === '1',
  };
}

export function stateToSearch(state: UrlState): string {
  const params = new URLSearchParams();
  params.set('theme', state.theme);
  params.set('mode', state.mode);
  params.set('page', state.page);
  if (state.bare) params.set('bare', '1');
  if (state.section) params.set('section', state.section);
  if (state.open) params.set('open', '1');
  return `?${params.toString()}`;
}

const CHANGE = 'graal-docs-urlchange';

function subscribe(onChange: () => void): () => void {
  window.addEventListener('popstate', onChange);
  window.addEventListener(CHANGE, onChange);
  return () => {
    window.removeEventListener('popstate', onChange);
    window.removeEventListener(CHANGE, onChange);
  };
}

const snapshot = (): string => window.location.search;

/** The state lives in the URL: this hook reads it, `navigate` writes it. */
export function useUrlState(): UrlState {
  return parseState(useSyncExternalStore(subscribe, snapshot));
}

export function navigate(patch: Partial<UrlState>): void {
  const next = { ...parseState(window.location.search), ...patch };
  window.history.pushState(null, '', stateToSearch(next));
  window.dispatchEvent(new Event(CHANGE));
}

const STYLE_ID = 'graal-docs-themes';

/** Injects the CSS of the three themes once, then selects one with `data-theme` and `data-mode`. */
export function applyState(state: UrlState): void {
  let style = document.getElementById(STYLE_ID);
  if (!style) {
    style = document.createElement('style');
    style.id = STYLE_ID;
    style.textContent = THEME_IDS.map((id) => loadTheme(id).liveCss).join('\n');
    document.head.append(style);
  }
  applyTheme(state.theme, state.mode);
}

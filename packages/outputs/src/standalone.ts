// SPDX-License-Identifier: Apache-2.0
/** standalone.css: the token variables, a small base and the `.g-*` classes, for pages without Tailwind. */
import { readFileSync } from 'node:fs';
import { toCss, type ResolvedTheme } from '@graalsystems/theme';
import { assetPath, dependencyPath } from './assets.js';

const HEADER =
  '/* SPDX-License-Identifier: Apache-2.0 */\n/* @graalsystems/outputs standalone.css: generated, do not edit. Variables from @graalsystems/tokens, then the base and the .g-* classes. */';

/** The declarations of the `[data-mode="light"]` block of tokens.css. */
function lightDeclarations(tokens: string): string {
  const match = /\[data-mode="light"\]\s*\{([\s\S]*?)\n\}/.exec(tokens);
  if (match?.[1] === undefined)
    throw new Error('@graalsystems/outputs: tokens.css has no [data-mode="light"] block');
  return match[1];
}

/**
 * The stylesheet. `auto` adds the light variables under `prefers-color-scheme: light` for a document
 * with no `data-mode` attribute; an explicit `data-mode` always wins.
 */
export function standaloneCss(options: { auto?: boolean } = {}): string {
  const tokens = readFileSync(dependencyPath('@graalsystems/tokens/tokens.css'), 'utf8')
    .replace(/^\/\*[\s\S]*?\*\/\n+(?=\/\*)/, '')
    .trim();
  const classes = readFileSync(assetPath('standalone/classes.css'), 'utf8')
    .replace(/^\/\* SPDX[^\n]*\*\/\n/, '')
    .trim();
  const parts = [HEADER, tokens];
  if (options.auto === true) {
    const body = lightDeclarations(tokens)
      .split('\n')
      .map((line) => (line === '' ? line : `  ${line}`))
      .join('\n');
    parts.push(
      `/* No data-mode attribute: the light mode follows the system preference. */\n@media (prefers-color-scheme: light) {\n  :root:not([data-mode]) {${body}\n  }\n}`,
    );
  }
  parts.push(classes);
  return `${parts.join('\n\n')}\n`;
}

/** standalone.css followed by the theme's own block, for a consumer that embeds a single file. */
export function standaloneWithTheme(
  theme: ResolvedTheme,
  options: { auto?: boolean; selector?: string; assetBase?: string; extends?: string | null } = {},
): string {
  const block = toCss(theme, {
    selector: options.selector ?? ':root',
    ...(options.assetBase === undefined ? {} : { assetBase: options.assetBase }),
    ...(options.extends === undefined || options.extends === null ? {} : { extends: options.extends }),
  });
  return `${standaloneCss({ auto: options.auto === true })}\n${block}${block.endsWith('\n') ? '' : '\n'}`;
}

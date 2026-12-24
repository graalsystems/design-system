// SPDX-License-Identifier: Apache-2.0
/**
 * The Keycloak login theme: the shipped template (keycloak/template/) with its colour block generated
 * from a resolved theme in dark mode, the logo drawn from @graalsystems/brand, the Geist fonts from @graalsystems/fonts
 * and the theme's own font and logo files.
 */
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { basename, join } from 'node:path';
import { LOGO_PARTS, LOGO_VIEWBOX, SUN_GRADIENT } from '@graalsystems/brand';
import { effectiveTokens } from '@graalsystems/theme';
import { assetPath, readDependency } from './assets.js';
import { radii } from './email.js';
import type { FileMap } from './files.js';
import { findThemeFile, OutputsError, themeFonts, type LoadedTheme } from './theme-load.js';

/**
 * Keycloak variable (`--graal-<name>`) to colour role. Same table as the former generator, one entry
 * differs in name only: the `signal` accent is the `primary` role of the contract (same value in dark mode).
 */
export const KEYCLOAK_MAPPING: readonly (readonly [string, string])[] = [
  ['background', 'background'],
  ['surface-1', 'surface-1'],
  ['surface-2', 'surface-2'],
  ['surface-3', 'surface-3'],
  ['border', 'border'],
  ['input', 'input'],
  ['foreground', 'foreground'],
  ['muted', 'muted-foreground'],
  ['primary', 'primary'],
  ['primary-foreground', 'primary-foreground'],
  ['ring', 'ring'],
  ['danger', 'danger-text'],
  ['danger-subtle', 'danger-subtle'],
  ['signal', 'primary'],
  ['agent', 'agent'],
  ['info', 'info'],
  ['magenta', 'ansi-magenta'],
  ['cyan', 'ansi-cyan'],
];

const OPEN = '/* <graal-tokens>';
const CLOSE = '/* </graal-tokens> */';

const GEIST_FILES = ['geist-latin-wght-normal.woff2', 'geist-mono-latin-wght-normal.woff2'] as const;
const SYSTEM_STACK = 'system-ui, -apple-system, "Segoe UI", sans-serif';
const FONT_SELECTOR = ':root,\n.pf-v5-theme-dark,\nbody#keycloak-bg';

export interface KeycloakOptions {
  /** A directory of `messages_<locale>.properties` files, copied as is. */
  messagesDir: string;
  /** Replaces the template's `locales=` line (comma separated). */
  locales?: string;
}

const escapeXml = (text: string): string =>
  text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

/** A value that goes in a CSS string: nothing that could end the string, the rule or the style element. */
function cssString(value: string, what: string): string {
  if (/["\\{};<>\n\r]/.test(value)) throw new OutputsError(`${what}: "${value}" cannot be written in CSS`);
  return value;
}

/** The colour block (declarations only) and the graphite logo, from the dark-mode colours of the theme. */
export function keycloakColours(theme: LoadedTheme['theme']): {
  lines: string[];
  hexOf: (role: string) => string;
} {
  const tokens = effectiveTokens(theme, 'dark');
  const hexOf = (role: string): string => {
    const value = tokens[role];
    if (value === undefined) throw new OutputsError(`the resolved theme has no "${role}" colour`);
    return value.toLowerCase();
  };
  return { lines: KEYCLOAK_MAPPING.map(([name, role]) => `  --graal-${name}: ${hexOf(role)};`), hexOf };
}

/** The themes of graal itself: their logo wears the colours of the brand, whatever their accent. */
const GRAAL_THEMES: readonly string[] = ['graal', 'graal-night'];

/** The wordmark in the foreground colour; the sun in the colours of the brand, or in the accent of another theme. */
export function graphiteLogo(theme: LoadedTheme['theme'], hexOf: (role: string) => string): string {
  const branded = GRAAL_THEMES.includes(theme.id);
  const stops = SUN_GRADIENT.stops.map(
    ({ offset, color }) => `<stop offset="${offset}" stop-color="${color}"/>`,
  );
  const defs = branded
    ? `  <defs><linearGradient id="sun" gradientUnits="userSpaceOnUse" x1="0" y1="${SUN_GRADIENT.y1}" x2="0" y2="${SUN_GRADIENT.y2}">${stops.join('')}</linearGradient></defs>\n`
    : '';
  const sun = branded ? 'url(#sun)' : hexOf('primary');
  const paths = LOGO_PARTS.map(
    (part) =>
      `  <path fill="${part.role === 'accent' ? sun : hexOf('foreground')}" transform="${part.transform}" d="${part.d}"/>`,
  ).join('\n');
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${LOGO_VIEWBOX}" role="img" aria-label="${escapeXml(theme.product_name)}">\n${defs}${paths}\n</svg>\n`;
}

/** Writes the generated colour lines between the markers of the template's stylesheet. */
export function injectColours(css: string, lines: readonly string[]): string {
  const start = css.indexOf(OPEN);
  const headerEnd = css.indexOf('*/', start) + 2;
  const end = css.indexOf(CLOSE);
  if (start === -1 || end === -1 || headerEnd < 2 || end < headerEnd) {
    throw new OutputsError('the template stylesheet has no <graal-tokens> markers');
  }
  return `${css.slice(0, headerEnd)}\n${lines.join('\n')}\n  ${css.slice(end)}`;
}

/**
 * The template is drawn in the direction of `graal-night`: aurora, grain, gradient button in mono, offset
 * shadow, square corners. That look belongs to graal. A theme that does not extend `graal-night` gets the
 * same page without it: flat colours, its own corners.
 */
function plainDirection(loaded: LoadedTheme): string {
  const { control, surface } = radii(loaded);
  return `
/* Plain direction: the theme does not extend graal-night. */
:root,
.pf-v5-theme-dark {
  --pf-v5-global--BorderRadius--sm: ${control}px;
  --pf-v5-global--BorderRadius--lg: ${surface}px;
}

body#keycloak-bg {
  background-image: none;
}
body#keycloak-bg::after {
  content: none;
}

.pf-v5-c-login__main {
  border-color: var(--graal-border);
  border-radius: ${surface}px;
  box-shadow: none;
}

.pf-v5-c-form-control,
.pf-v5-c-form-control > input,
input.pf-v5-c-form-control,
.pf-v5-c-button,
.pf-v5-c-button.pf-m-primary {
  border-radius: ${control}px;
}

.pf-v5-c-button.pf-m-primary {
  background-image: none;
  font-family: var(--pf-v5-global--FontFamily--text);
}
.pf-v5-c-button.pf-m-primary:hover,
.pf-v5-c-button.pf-m-primary:focus {
  background-color: var(--graal-primary-hover);
  background-image: none;
}
`;
}

/** The fonts and the logo of the theme itself: files to copy and CSS to append to the stylesheet. */
function themeAssets(loaded: LoadedTheme, files: FileMap): string {
  const css: string[] = [];
  const faces: string[] = [];
  const families: Partial<Record<'sans' | 'title', string>> = {};
  for (const { slot, font } of themeFonts(loaded.theme)) {
    const family = cssString(font.family, `fonts.${slot}.family`);
    families[slot] = family;
    for (const face of font.faces) {
      const name = basename(face.src);
      const from = findThemeFile(loaded, name);
      if (from === undefined) throw new OutputsError(`fonts.${slot}: ${name} is not next to the theme file`);
      const target = `login/resources/fonts/${name}`;
      if (files.has(target)) throw new OutputsError(`fonts.${slot}: ${name} collides with a shipped font`);
      files.set(target, readFileSync(from));
      faces.push(
        `@font-face {\n  font-family: "${family}";\n  font-style: ${face.style};\n  font-display: swap;\n  font-weight: ${face.weight};\n  src: url("../fonts/${cssString(name, 'font file')}") format("woff2");\n}`,
      );
    }
  }
  if (faces.length > 0) css.push('/* Fonts of the theme. */', ...faces);
  const text = families.sans;
  const heading = families.title ?? families.sans;
  if (text !== undefined || heading !== undefined) {
    const declarations: string[] = [];
    if (text !== undefined)
      declarations.push(`  --pf-v5-global--FontFamily--text: "${text}", ${SYSTEM_STACK};`);
    if (heading !== undefined)
      declarations.push(`  --pf-v5-global--FontFamily--heading: "${heading}", ${SYSTEM_STACK};`);
    css.push(`${FONT_SELECTOR} {\n${declarations.join('\n')}\n}`);
  }
  const logo = loaded.theme.logo_dark ?? loaded.theme.logo;
  if (logo !== undefined) {
    const from = findThemeFile(loaded, logo);
    if (from === undefined) throw new OutputsError(`logo: ${basename(logo)} is not next to the theme file`);
    const name = basename(logo);
    files.set(`login/resources/img/${name}`, readFileSync(from));
    css.push(
      `/* Logo of the theme. */\n#kc-header-wrapper,\n.pf-v5-c-brand {\n  background-image: url("../img/${cssString(name, 'logo file')}");\n}`,
    );
  }
  return css.length === 0 ? '' : `\n${css.join('\n\n')}\n`;
}

/** All the files of the login theme, keyed by path under the theme directory (`login/...`). */
export function buildKeycloak(loaded: LoadedTheme, options: KeycloakOptions): FileMap {
  const files: FileMap = new Map();
  const template = assetPath('keycloak/template/login');
  const { lines, hexOf } = keycloakColours(loaded.theme);

  let properties = readFileSync(join(template, 'theme.properties'), 'utf8');
  if (options.locales !== undefined) {
    if (!/^[A-Za-z]{2,3}(-[A-Za-z0-9]+)*(,[A-Za-z]{2,3}(-[A-Za-z0-9]+)*)*$/.test(options.locales))
      throw new OutputsError(`--locales: "${options.locales}" is not a comma separated list of locales`);
    properties = properties.replace(/^locales=.*$/m, `locales=${options.locales}`);
  }
  files.set('login/theme.properties', properties);

  files.set('login/resources/img/graal-logo-graphite.svg', graphiteLogo(loaded.theme, hexOf));
  files.set('login/resources/img/graal-logo.svg', readDependency('@graalsystems/brand/logos/graal-logo.svg'));
  for (const name of GEIST_FILES)
    files.set(`login/resources/fonts/${name}`, readDependency(`@graalsystems/fonts/files/${name}`));
  files.set('login/resources/fonts/LICENSE-OFL.txt', readDependency('@graalsystems/fonts/LICENSE-OFL.txt'));

  let messages: string[];
  try {
    messages = readdirSync(options.messagesDir).filter((name) =>
      statSync(join(options.messagesDir, name)).isFile(),
    );
  } catch (error) {
    throw new OutputsError(`--messages: cannot read ${options.messagesDir} (${(error as Error).message})`);
  }
  if (messages.length === 0) throw new OutputsError(`--messages: ${options.messagesDir} holds no file`);
  for (const name of messages.sort())
    files.set(`login/messages/${name}`, readFileSync(join(options.messagesDir, name)));

  const stylesheet = injectColours(readFileSync(join(template, 'resources/css/graal.css'), 'utf8'), lines);
  const direction = loaded.night ? '' : plainDirection(loaded);
  files.set('login/resources/css/graal.css', stylesheet + direction + themeAssets(loaded, files));
  return files;
}

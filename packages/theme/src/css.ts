// SPDX-License-Identifier: Apache-2.0
/**
 * The stylesheet of a resolved theme (docs/contract.md section 10). It is the "second wall": every
 * value is checked again against the schema regexes and anything that does not match is dropped, so a
 * theme that slipped past validation (or a hand-written one) can never inject CSS.
 */
import { formulaToCss, type Formula } from '@graalsystems/tokens/derive';
import type { Mode, ResolvedTheme, ToCssOptions, VariableGroup } from './api.js';
import {
  CSS_VALUES,
  DERIVATIONS,
  isPlainObject,
  isResolvedAsset,
  MODE_LIST,
  OVERRIDABLE,
  PATTERNS,
  RESET_ROLES,
  ROLE_NAMES,
  SCALE_DEFAULTS,
} from './model.js';
import { dependentRoles } from './effective.js';
import { VERSION } from './version.js';

/** No braces, semicolons, slashes (so no comment), backslashes or angle brackets: a selector, nothing else. */
const SELECTOR = /^[A-Za-z0-9 _:.[\]="'#>*()+,~^$|-]{1,200}$/;
/** A path or a URL prefix. */
const ASSET_BASE = /^[A-Za-z0-9/_.:~@%+-]{0,300}$/;
/** What may follow `(extends ` in the header comment. */
const EXTENDS_LABEL = /^[A-Za-z0-9 ._/-]{1,100}$/;

const RADIUS_BOUNDS: [string, number][] = [
  ['control', 8],
  ['surface', 12],
  ['pill', 999],
];

interface Font {
  family: string;
  weight: number;
  faces: { src: string; weight: number; style: 'normal' | 'italic' }[];
}

const isWeight = (value: unknown): value is number =>
  Number.isInteger(value) && (value as number) >= 100 && (value as number) <= 900;

/** The font as a plain, checked object; `undefined` (the font is dropped entirely) when anything is off. */
function checkedFont(value: unknown): Font | undefined {
  if (!isPlainObject(value)) return undefined;
  const { family, weight, faces } = value;
  if (typeof family !== 'string' || !PATTERNS.family.test(family) || !isWeight(weight)) return undefined;
  if (!Array.isArray(faces) || faces.length > 8) return undefined;
  const checked: Font['faces'] = [];
  for (const face of faces as unknown[]) {
    if (!isPlainObject(face)) return undefined;
    const { src, weight: faceWeight, style } = face;
    if (!isResolvedAsset(src) || !src.endsWith('.woff2') || !isWeight(faceWeight)) return undefined;
    if (style !== 'normal' && style !== 'italic') return undefined;
    checked.push({ src, weight: faceWeight, style });
  }
  return { family, weight, faces: checked };
}

interface Collected {
  modes: Record<Mode, [string, string][]>;
  /** What `toCss` writes: every resettable role of each mode, the overrides in place of the defaults. */
  full: Record<Mode, [string, string][]>;
  /** The same for the scales: all the ones a theme can set, the theme's value or the default. */
  fullScales: [string, string][];
  scales: [string, string][];
  fontFaces: { font: Font; faces: Font['faces'] }[];
}

function collect(theme: ResolvedTheme): Collected {
  const source: Record<string, unknown> = isPlainObject(theme) ? theme : {};
  const tokens = isPlainObject(source['tokens']) ? source['tokens'] : {};
  const modes: Collected['modes'] = { dark: [], light: [] };
  const full: Collected['full'] = { dark: [], light: [] };
  for (const mode of MODE_LIST) {
    const raw = isPlainObject(tokens[mode]) ? tokens[mode] : {};
    const overrides = new Map<string, string>();
    for (const [role, colour] of Object.entries(raw)) {
      if (OVERRIDABLE.has(role) && typeof colour === 'string' && PATTERNS.colour.test(colour))
        overrides.set(role, colour);
    }
    for (const role of RESET_ROLES) {
      full[mode].push([`--g-${role}`, overrides.get(role) ?? (CSS_VALUES[mode][role] as string)]);
    }
    if (overrides.size === 0) continue;
    const dirty = dependentRoles(mode, new Set(overrides.keys()));
    for (const role of ROLE_NAMES) {
      const colour = overrides.get(role);
      if (colour !== undefined) modes[mode].push([`--g-${role}`, colour]);
      else if (dirty.has(role))
        modes[mode].push([`--g-${role}`, formulaToCss(DERIVATIONS[mode][role] as Formula)]);
    }
  }

  const scales: [string, string][] = [];
  const radius = isPlainObject(source['radius']) ? source['radius'] : {};
  for (const [name, max] of RADIUS_BOUNDS) {
    const value = radius[name];
    if (Number.isInteger(value) && (value as number) >= 0 && (value as number) <= max) {
      scales.push([`--g-radius-${name}`, `${value as number}px`]);
    }
  }
  const fonts = isPlainObject(source['fonts']) ? source['fonts'] : {};
  const sans = checkedFont(fonts['sans']);
  const title = checkedFont(fonts['title']);
  if (sans) scales.push(['--g-font-sans', `"${sans.family}",ui-sans-serif,system-ui,sans-serif`]);
  if (title) {
    scales.push(['--g-font-title', `"${title.family}",var(--g-font-sans)`]);
    scales.push(['--g-font-title-weight', String(title.weight)]);
  }
  const fontFaces = [title, sans]
    .filter((font): font is Font => font !== undefined)
    .map((font) => ({ font, faces: font.faces }));
  const given = new Map(scales);
  const fullScales: [string, string][] = Object.entries(SCALE_DEFAULTS).map(([name, fallback]) => [
    name,
    given.get(name) ?? fallback,
  ]);
  return { modes, full, scales, fullScales, fontFaces };
}

/** See api.ts. */
export function toCssVariables(theme: ResolvedTheme, group: VariableGroup): Record<string, string> {
  const collected = collect(theme);
  return Object.fromEntries(group === 'scales' ? collected.scales : collected.modes[group]);
}

const FORMAT = 'woff2';

const declarations = (pairs: readonly [string, string][]): string =>
  pairs.map(([name, value]) => `${name}:${value}`).join(';');

/** See api.ts. */
export function toCss(theme: ResolvedTheme, opts: ToCssOptions = {}): string {
  const id = isPlainObject(theme) ? theme['id'] : undefined;
  const validId = typeof id === 'string' && PATTERNS.themeId.test(id);
  let selector = opts.selector;
  if (selector === undefined) {
    if (!validId) throw new RangeError('toCss: the default selector needs a valid theme id');
    selector = `[data-theme="${id}"]`;
  } else if (!SELECTOR.test(selector)) {
    throw new RangeError('toCss: the selector contains characters a selector never needs');
  }
  const assetBase = opts.assetBase?.replace(/\/+$/, '');
  if (assetBase !== undefined && !ASSET_BASE.test(assetBase)) {
    throw new RangeError('toCss: the asset base contains characters a URL prefix never needs');
  }

  const collected = collect(theme);
  const rules: string[] = [];
  if (opts.fonts !== false) {
    for (const { font, faces } of collected.fontFaces) {
      for (const face of faces) {
        const file = face.src.slice(face.src.lastIndexOf('/') + 1);
        const url = assetBase === undefined ? face.src : `${assetBase}/${file}`;
        rules.push(
          `@font-face{font-family:"${font.family}";src:url("${url}") format("${FORMAT}");font-weight:${face.weight};font-style:${face.style};font-display:swap}`,
        );
      }
    }
  }
  // Every theme states its whole palette, the overrides in place of the defaults: a theme nested in another
  // one then starts again from its own values instead of keeping what the outer theme overrode. Own-element
  // rules (`S...`) and descendant rules (`S [data-mode]`) both write all of it, and a descendant rule skips
  // an element that carries its own `data-theme`, so the nearest theme wins whatever the order of the
  // stylesheets. A theme element with no `data-mode` of its own inside a light element is light.
  rules.push(
    `${selector}:not([data-mode="light"]),${selector} [data-mode="dark"]:not([data-theme]){${declarations(collected.full.dark)}}`,
    `${selector}[data-mode="light"],${selector} [data-mode="light"]:not([data-theme]),[data-mode="light"] ${selector}:not([data-mode]){${declarations(collected.full.light)}}`,
    `${selector}{${declarations(collected.fullScales)}}`,
  );

  if (opts.minify) return rules.join('');
  const parent =
    opts.extends !== undefined && EXTENDS_LABEL.test(opts.extends) ? ` (extends ${opts.extends})` : '';
  const header = `/* @graalsystems/theme ${VERSION} — theme "${validId ? id : '?'}"${parent} — generated, do not edit */`;
  return `${[header, ...rules].join('\n')}\n`;
}

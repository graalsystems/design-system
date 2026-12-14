// SPDX-License-Identifier: Apache-2.0
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { build, generated } from '../scripts/css-utils.mjs';
import { loadRoles } from '../scripts/gen-css.mjs';

export const packageRoot = fileURLToPath(new URL('..', import.meta.url));
export const roles = loadRoles();

/** Stylesheet entry points, as a product writes them. */
export const entry = {
  preset: '@import "tailwindcss";\n@import "./preset.css";\n',
  lacydon: '@import "tailwindcss";\n@import "./preset.css";\n@import "./compat/lacydon.css";\n',
  tranibor: '@import "tailwindcss";\n@import "./preset.css";\n@import "./compat/tranibor.css";\n',
} as const;

export interface Fixture {
  source: string;
  colors: string[];
  text: string[];
  radius: string[];
  fonts: string[];
  shadow: string[];
  motion: string[];
  vars: string[];
}

export function fixture(name: 'lacydon' | 'tranibor'): Fixture {
  return JSON.parse(readFileSync(`${packageRoot}test/fixtures/${name}-classes.json`, 'utf8')) as Fixture;
}

export const read = (file: string): string => readFileSync(`${packageRoot}${file}`, 'utf8');

/** The classes of `candidates` that the stylesheet generates. */
export const generates = (css: string, candidates: string[]): Promise<Set<string>> =>
  generated(css, packageRoot, candidates);

/** The compiled stylesheet for `candidates` (plus raw CSS appended to the entry). */
export async function compiled(css: string, candidates: string[] = []): Promise<string> {
  return (await build(css, packageRoot, candidates)).css;
}

const COLOR_PREFIX =
  /^(bg|text|border(?:-[xytblrse])?|ring-offset|ring|outline|fill|stroke|from|via|to|divide|decoration|shadow|accent|caret|placeholder)-(.+?)(?:\/[0-9]+)?$/;

/** The colour name of a colour utility (`bg-surface-1/50` gives `surface-1`). */
export function colorName(cls: string): string | undefined {
  return COLOR_PREFIX.exec(cls)?.[2];
}

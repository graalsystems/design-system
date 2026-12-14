// SPDX-License-Identifier: Apache-2.0
/** Loads a theme by shipped id or from a theme.json file and resolves it (docs/contract.md sections 7 and 11). */
import { existsSync, readFileSync, statSync } from 'node:fs';
import { createRequire } from 'node:module';
import { basename, dirname, join, resolve as resolvePath } from 'node:path';
import {
  hasErrors,
  resolve,
  shippedThemes,
  type ResolveOptions,
  type ResolvedTheme,
  type SourceTheme,
  type ThemeFont,
  type Violation,
} from '@graalsystems/theme';

const require = createRequire(import.meta.url);

/** The shipped theme that carries the "electric night" direction (its `direction.css` in @graalsystems/themes). */
const NIGHT = 'graal-night';

export interface LoadedTheme {
  /** The resolved theme. */
  theme: ResolvedTheme;
  /** Where the theme's own files (fonts, logo) may be found: the theme file's directory first, then its parents'. */
  dirs: string[];
  /** The theme is `graal-night` or extends it, at any depth: it wants the "electric night" direction. */
  night: boolean;
  /** Non-fatal violations (warnings). */
  warnings: Violation[];
}

/** A usage-level failure: the message is printed as is. */
export class OutputsError extends Error {}

const render = (violations: readonly Violation[]): string =>
  violations.map((v) => `  ${v.path} ${v.id} ${v.message}`).join('\n');

function readTheme(file: string): SourceTheme {
  let text: string;
  try {
    text = readFileSync(file, 'utf8');
  } catch (error) {
    throw new OutputsError(`${file}: cannot read the file (${(error as Error).message})`);
  }
  try {
    return JSON.parse(text) as SourceTheme;
  } catch (error) {
    throw new OutputsError(`${file}: not valid JSON (${(error as Error).message})`);
  }
}

/** A shipped theme by id: the registry of @graalsystems/theme, then `@graalsystems/themes/<id>.json` when installed. */
function shippedSource(id: string): { source: SourceTheme; dir?: string } | undefined {
  const registered = shippedThemes[id];
  if (registered !== undefined) return { source: registered };
  try {
    const file = require.resolve(`@graalsystems/themes/${id}.json`);
    return { source: readTheme(file), dir: dirname(file) };
  } catch {
    return undefined;
  }
}

/** `spec` is a theme file (an existing path) or the id of a shipped theme. */
export function loadTheme(spec: string): LoadedTheme {
  const isFile = existsSync(spec) && statSync(spec).isFile();
  let source: SourceTheme;
  const dirs: string[] = [];
  const options: ResolveOptions = {};
  let night = spec === NIGHT;
  if (isFile) {
    const entry = resolvePath(spec);
    const entryDir = dirname(entry);
    dirs.push(entryDir);
    source = readTheme(entry);
    options.loadFile = (relative, fromPath) => {
      const target = resolvePath(entryDir, dirname(fromPath ?? '.'), relative);
      const dir = dirname(target);
      if (!dirs.includes(dir)) dirs.push(dir);
      const parent = readTheme(target);
      night ||= parent.extends === NIGHT;
      return parent;
    };
  } else {
    const shipped = shippedSource(spec);
    if (shipped === undefined) throw new OutputsError(`${spec}: neither a theme file nor a shipped theme id`);
    source = shipped.source;
    if (shipped.dir !== undefined) dirs.push(shipped.dir);
  }
  night ||= source.extends === NIGHT;
  const result = resolve([{ theme: source }], options);
  if (hasErrors(result.violations)) {
    throw new OutputsError(`${spec}: the theme is refused:\n${render(result.violations)}`);
  }
  return { theme: result.theme, dirs, night, warnings: result.violations };
}

/** The file called `name` in the first of `dirs` that has it. */
export function findThemeFile(loaded: LoadedTheme, name: string): string | undefined {
  const file = basename(name);
  const dir = loaded.dirs.find((candidate) => existsSync(join(candidate, file)));
  return dir === undefined ? undefined : join(dir, file);
}

/** The theme's own fonts, in a stable order (sans, then title). */
export function themeFonts(theme: ResolvedTheme): { slot: 'sans' | 'title'; font: ThemeFont }[] {
  const out: { slot: 'sans' | 'title'; font: ThemeFont }[] = [];
  for (const slot of ['sans', 'title'] as const) {
    const font = theme.fonts?.[slot];
    if (font !== undefined) out.push({ slot, font });
  }
  return out;
}

#!/usr/bin/env node
// SPDX-License-Identifier: Apache-2.0
/**
 * The `graal-theme` command (docs/contract.md section 11): validate, build, folder, data.
 * Exit code 1 on any error violation and on a usage error; messages go to stderr, results to stdout.
 */
import { copyFileSync, existsSync, mkdirSync, readFileSync, realpathSync, writeFileSync } from 'node:fs';
import { basename, dirname, join, resolve as resolvePath } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';
import {
  hasErrors,
  type ResolveOptions,
  type ResolvedTheme,
  type SourceTheme,
  type ThemeFont,
  type Violation,
} from './api.js';
import { toCss } from './css.js';
import { writeDataFiles } from './data-files.js';
import { isPlainObject } from './model.js';
import { flatten, resolve } from './resolve.js';
import { validate } from './validate.js';
import { violation } from './violations.js';

const USAGE = `Usage:
  graal-theme validate <theme.json...> [--strict] [--format text|json]
  graal-theme build <theme.json> --out <dir> [--selector <css selector>] [--asset-base <url prefix>]
  graal-theme folder <theme.json> --out <dir> [--selector <css selector>] [--asset-base <url prefix>]
  graal-theme data --out <dir>
`;

export interface Io {
  out: (text: string) => void;
  err: (text: string) => void;
}

const processIo: Io = {
  out: (text) => process.stdout.write(text),
  err: (text) => process.stderr.write(text),
};

class UsageError extends Error {}

/** A theme file and the directories its files may live in (the file's own first, then its parents'). */
interface Loaded {
  theme: SourceTheme;
  dirs: string[];
  resolveOptions: ResolveOptions;
}

function readTheme(file: string): SourceTheme {
  let text: string;
  try {
    text = readFileSync(file, 'utf8');
  } catch (error) {
    throw new UsageError(`${file}: cannot read the file (${(error as Error).message})`);
  }
  try {
    return JSON.parse(text) as SourceTheme;
  } catch (error) {
    throw new UsageError(`${file}: not valid JSON (${(error as Error).message})`);
  }
}

/** Reads a theme file; a relative `extends` is read relative to the file that holds it. */
function load(file: string, validateOptions: ResolveOptions['validate']): Loaded {
  const entry = resolvePath(file);
  const entryDir = dirname(entry);
  const dirs = [entryDir];
  const resolveOptions: ResolveOptions = {
    loadFile: (relative, fromPath) => {
      const target = resolvePath(entryDir, dirname(fromPath ?? '.'), relative);
      const dir = dirname(target);
      if (!dirs.includes(dir)) dirs.push(dir);
      return readTheme(target);
    },
  };
  if (validateOptions !== undefined) resolveOptions.validate = validateOptions;
  return { theme: readTheme(entry), dirs, resolveOptions };
}

const render = (violations: readonly Violation[]): string =>
  violations
    .map(
      (item) => `${item.path} ${item.id} ${item.message}${item.severity === 'warning' ? ' (warning)' : ''}\n`,
    )
    .join('');

function cmdValidate(args: string[], io: Io): number {
  const { values, positionals } = parseArgs({
    args,
    allowPositionals: true,
    options: { strict: { type: 'boolean' }, format: { type: 'string' } },
  });
  const format = values.format ?? 'text';
  if (format !== 'text' && format !== 'json') throw new UsageError('--format is text or json');
  if (positionals.length === 0) throw new UsageError('validate needs at least one theme file');

  let failed = false;
  const report: { file: string; violations: Violation[] }[] = [];
  for (const file of positionals) {
    const loaded = load(file, { strict: values.strict === true });
    const result = resolve([{ theme: loaded.theme }], loaded.resolveOptions);
    report.push({ file, violations: result.violations });
    if (hasErrors(result.violations)) failed = true;
  }
  if (format === 'json') {
    io.out(`${JSON.stringify(report, null, 2)}\n`);
  } else {
    for (const { file, violations } of report) {
      io.out(violations.length === 0 ? `${file}: ok\n` : `${file}:\n${render(violations)}`);
    }
  }
  return failed ? 1 : 0;
}

/** The resolved theme of a file, or the violations that refuse it. */
function resolveFile(file: string): { loaded: Loaded; theme: ResolvedTheme; violations: Violation[] } {
  const loaded = load(file, undefined);
  const result = resolve([{ theme: loaded.theme }], loaded.resolveOptions);
  return { loaded, theme: result.theme, violations: result.violations };
}

/** Where each bare file name of the resolved theme comes from. Missing files are violations. */
function findFiles(
  theme: ResolvedTheme,
  dirs: string[],
): { files: Map<string, string>; missing: Violation[] } {
  const wanted: [string, string][] = [];
  for (const key of ['logo', 'logo_dark', 'favicon'] as const) {
    const value = theme[key];
    if (typeof value === 'string') wanted.push([key, value]);
  }
  const fonts = (theme.fonts ?? {}) as Record<string, ThemeFont | undefined>;
  for (const [name, font] of Object.entries(fonts)) {
    (font?.faces ?? []).forEach((face, index) =>
      wanted.push([`fonts.${name}.faces[${index}].src`, face.src]),
    );
  }
  const files = new Map<string, string>();
  const missing: Violation[] = [];
  for (const [path, value] of wanted) {
    const name = basename(value);
    if (files.has(name)) continue;
    const dir = dirs.find((candidate) => existsSync(join(candidate, name)));
    if (dir === undefined)
      missing.push(violation('asset.missing', path, `${name} is not next to the theme file`));
    else files.set(name, join(dir, name));
  }
  return { files, missing };
}

const copyFiles = (files: Map<string, string>, outDir: string): void => {
  for (const [name, from] of files) copyFileSync(from, join(outDir, name));
};

function writeJson(path: string, value: unknown): void {
  writeFileSync(path, `${JSON.stringify(value, null, 2)}\n`);
}

/** The theme with its asset paths under `assetBase` (unchanged without one), or the message that refuses them. */
function withAssetBase(theme: ResolvedTheme, assetBase: string | undefined): ResolvedTheme | string {
  if (assetBase === undefined) return theme;
  const rewrite = (path: string): string => `${assetBase}/${basename(path)}`;
  const served = structuredClone(theme);
  for (const key of ['logo', 'logo_dark', 'favicon'] as const) {
    const value = served[key];
    if (typeof value === 'string') served[key] = rewrite(value);
  }
  const servedFonts = (served.fonts ?? {}) as Record<string, ThemeFont | undefined>;
  for (const font of Object.values(servedFonts))
    for (const face of font?.faces ?? []) face.src = rewrite(face.src);
  const again = validate(served, { skipBudget: true });
  return hasErrors(again) ? `--asset-base: the rewritten paths are refused:\n${render(again)}` : served;
}

function cmdBuild(args: string[], io: Io): number {
  const { values, positionals } = parseArgs({
    args,
    allowPositionals: true,
    options: { out: { type: 'string' }, selector: { type: 'string' }, 'asset-base': { type: 'string' } },
  });
  if (positionals.length !== 1) throw new UsageError('build takes exactly one theme file');
  if (values.out === undefined) throw new UsageError('build needs --out <dir>');
  const { loaded, theme, violations } = resolveFile(positionals[0] as string);
  const { files, missing } = findFiles(theme, loaded.dirs);
  const all = [...violations, ...missing];
  if (hasErrors(all)) {
    io.err(`${positionals[0]}:\n${render(all)}`);
    return 1;
  }

  const assetBase = values['asset-base']?.replace(/\/+$/, '');
  const rewritten = withAssetBase(theme, assetBase);
  if (typeof rewritten === 'string') {
    io.err(rewritten);
    return 1;
  }
  const served = rewritten;
  const parent = loaded.theme.extends === undefined ? 'graal' : loaded.theme.extends;
  const css = toCss(theme, {
    ...(values.selector === undefined ? {} : { selector: values.selector }),
    ...(assetBase === undefined ? {} : { assetBase }),
    ...(parent === null ? {} : { extends: parent }),
  });
  mkdirSync(values.out, { recursive: true });
  writeFileSync(join(values.out, `${theme.id}.css`), css);
  writeJson(join(values.out, `${theme.id}.resolved.json`), served);
  copyFiles(files, values.out);
  io.out(
    `${theme.id}.css, ${theme.id}.resolved.json${files.size > 0 ? ` and ${files.size} file(s)` : ''} written to ${values.out}\n`,
  );
  if (violations.length > 0) io.err(render(violations));
  return 0;
}

function cmdFolder(args: string[], io: Io): number {
  const { values, positionals } = parseArgs({
    args,
    allowPositionals: true,
    options: { out: { type: 'string' }, selector: { type: 'string' }, 'asset-base': { type: 'string' } },
  });
  if (positionals.length !== 1) throw new UsageError('folder takes exactly one theme file');
  if (values.out === undefined) throw new UsageError('folder needs --out <dir>');
  const { loaded, theme, violations } = resolveFile(positionals[0] as string);
  const { files, missing } = findFiles(theme, loaded.dirs);
  const all = [...violations, ...missing];
  if (hasErrors(all)) {
    io.err(`${positionals[0]}:\n${render(all)}`);
    return 1;
  }
  // The flattened SOURCE form: bare file names, no `extends` (the parent is merged in), colours lower-cased.
  const flat = flatten(loaded.theme, loaded.resolveOptions).theme;
  const ordered: Record<string, unknown> = {};
  for (const key of [
    'schema_version',
    'id',
    'product_name',
    'default_mode',
    'tokens',
    'radius',
    'fonts',
    'logo',
    'logo_dark',
    'favicon',
    'footer',
  ]) {
    const value = (flat as Record<string, unknown>)[key];
    if (value !== undefined && !(isPlainObject(value) && Object.keys(value).length === 0))
      ordered[key] = value;
  }
  // Next to the source form, what a consumer that mounts the folder reads without resolving anything: the
  // resolved theme and its stylesheet. Assets are `/<file>` in the JSON (the resolved schema wants an absolute
  // path) unless --asset-base says where the folder is served, and `./<file>` in the CSS (relative to the
  // stylesheet, so to the folder) unless --asset-base is given.
  const assetBase = values['asset-base']?.replace(/\/+$/, '');
  const rewritten = withAssetBase(theme, assetBase);
  if (typeof rewritten === 'string') {
    io.err(rewritten);
    return 1;
  }
  const parent = loaded.theme.extends === undefined ? 'graal' : loaded.theme.extends;
  const css = toCss(theme, {
    ...(values.selector === undefined ? {} : { selector: values.selector }),
    assetBase: assetBase ?? '.',
    ...(parent === null ? {} : { extends: parent }),
  });
  mkdirSync(values.out, { recursive: true });
  writeJson(join(values.out, 'theme.json'), ordered);
  writeJson(join(values.out, 'theme.resolved.json'), rewritten);
  writeFileSync(join(values.out, 'theme.css'), css);
  copyFiles(files, values.out);
  io.out(
    `theme.json, theme.resolved.json, theme.css${files.size > 0 ? ` and ${files.size} file(s)` : ''} written to ${values.out}\n`,
  );
  if (violations.length > 0) io.err(render(violations));
  return 0;
}

function cmdData(args: string[], io: Io): number {
  const { values, positionals } = parseArgs({
    args,
    allowPositionals: true,
    options: { out: { type: 'string' } },
  });
  if (positionals.length > 0) throw new UsageError('data takes no file');
  if (values.out === undefined) throw new UsageError('data needs --out <dir>');
  const written = writeDataFiles(values.out);
  io.out(`${written.length} files written to ${values.out}\n`);
  return 0;
}

/** Runs the CLI; returns the exit code. Never throws. */
export function run(argv: string[], io: Io = processIo): number {
  const [command, ...rest] = argv;
  try {
    if (command === undefined || command === '--help' || command === '-h' || command === 'help') {
      (command === undefined ? io.err : io.out)(USAGE);
      return command === undefined ? 1 : 0;
    }
    switch (command) {
      case 'validate':
        return cmdValidate(rest, io);
      case 'build':
        return cmdBuild(rest, io);
      case 'folder':
        return cmdFolder(rest, io);
      case 'data':
        return cmdData(rest, io);
      default:
        throw new UsageError(`unknown command "${command}"`);
    }
  } catch (error) {
    const usage =
      error instanceof UsageError || (error as { code?: string }).code?.startsWith('ERR_PARSE_ARGS') === true;
    io.err(`graal-theme: ${(error as Error).message}\n`);
    if (usage) io.err(USAGE);
    return 1;
  }
}

/** True when this module is the entry point (also through the symlink of a package manager's bin). */
const isMain = (): boolean => {
  const entry = process.argv[1];
  if (entry === undefined) return false;
  try {
    return realpathSync(entry) === realpathSync(fileURLToPath(import.meta.url));
  } catch {
    return false;
  }
};

if (isMain()) process.exitCode = run(process.argv.slice(2));

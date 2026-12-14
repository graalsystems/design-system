#!/usr/bin/env node
// SPDX-License-Identifier: Apache-2.0
/**
 * The `graal-outputs` command: keycloak, email, standalone. Exit code 1 on any failure and on a usage
 * error; messages go to stderr, results to stdout.
 */
import { mkdirSync, readFileSync, realpathSync, writeFileSync } from 'node:fs';
import { basename, dirname, join, resolve as resolvePath } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';
import type { Mode } from '@graalsystems/theme';
import { buildEmailTheme, buildMjHead, compileMjml } from './email.js';
import { diffFileMap, writeFileMap } from './files.js';
import { buildKeycloak } from './keycloak.js';
import { standaloneWithTheme } from './standalone.js';
import { loadTheme, OutputsError } from './theme-load.js';

const USAGE = `Usage:
  graal-outputs keycloak --theme <id|file> --name <dir name> --messages <dir> --out <dir> [--locales <list>] [--check]
  graal-outputs email --theme <id|file> --out <dir> [--mode light|dark] [--compile <src.mjml...>]
  graal-outputs standalone --theme <id|file> --out <file> [--selector <css selector>] [--asset-base <url prefix>]
`;

export interface Io {
  out: (text: string) => void;
  err: (text: string) => void;
}

const processIo: Io = {
  out: (text) => process.stdout.write(text),
  err: (text) => process.stderr.write(text),
};

const need = (value: string | undefined, flag: string, command: string): string => {
  if (value === undefined) throw new OutputsError(`${command} needs ${flag}`);
  return value;
};

function cmdKeycloak(args: string[], io: Io): number {
  const { values, positionals } = parseArgs({
    args,
    allowPositionals: true,
    options: {
      theme: { type: 'string' },
      name: { type: 'string' },
      messages: { type: 'string' },
      out: { type: 'string' },
      locales: { type: 'string' },
      check: { type: 'boolean' },
    },
  });
  if (positionals.length > 0) throw new OutputsError('keycloak takes no positional argument');
  const name = need(values.name, '--name <dir name>', 'keycloak');
  if (!/^[A-Za-z0-9][A-Za-z0-9._-]*$/.test(name))
    throw new OutputsError('--name is a plain directory name (letters, digits, ".", "_", "-")');
  const loaded = loadTheme(need(values.theme, '--theme <id|file>', 'keycloak'));
  const files = buildKeycloak(loaded, {
    messagesDir: need(values.messages, '--messages <dir>', 'keycloak'),
    ...(values.locales === undefined ? {} : { locales: values.locales }),
  });
  const themeDir = join(need(values.out, '--out <dir>', 'keycloak'), name);
  const loginDir = join(themeDir, 'login');
  // Paths of `files` start with `login/`.
  const relative = new Map([...files].map(([path, content]) => [path.slice('login/'.length), content]));
  for (const warning of loaded.warnings) io.err(`${warning.path} ${warning.id} ${warning.message}\n`);
  if (values.check === true) {
    const problems = diffFileMap(loginDir, relative);
    if (problems.length > 0) {
      io.err(
        `keycloak theme ${loginDir} diverges from the generator:\n${problems.map((p) => `  ${p}\n`).join('')}`,
      );
      return 1;
    }
    io.out(`keycloak theme ${loginDir}: ${relative.size} files up to date\n`);
    return 0;
  }
  writeFileMap(loginDir, relative);
  io.out(`keycloak theme "${name}" (${loaded.theme.id}): ${relative.size} files written to ${loginDir}\n`);
  return 0;
}

async function cmdEmail(args: string[], io: Io): Promise<number> {
  const { values, positionals } = parseArgs({
    args,
    allowPositionals: true,
    options: {
      theme: { type: 'string' },
      out: { type: 'string' },
      mode: { type: 'string' },
      compile: { type: 'string', multiple: true },
    },
  });
  const mode = values.mode ?? 'light';
  if (mode !== 'light' && mode !== 'dark') throw new OutputsError('--mode is light or dark');
  const sources = [...(values.compile ?? []), ...(values.compile === undefined ? [] : positionals)];
  if (values.compile === undefined && positionals.length > 0)
    throw new OutputsError('email takes no positional argument (sources follow --compile)');
  const loaded = loadTheme(need(values.theme, '--theme <id|file>', 'email'));
  const out = need(values.out, '--out <dir>', 'email');
  for (const warning of loaded.warnings) io.err(`${warning.path} ${warning.id} ${warning.message}\n`);

  const email = buildEmailTheme(loaded, mode as Mode);
  const head = buildMjHead(email);
  mkdirSync(out, { recursive: true });
  writeFileSync(join(out, 'email-theme.json'), `${JSON.stringify(email, null, 2)}\n`);
  writeFileSync(join(out, 'mj-head.mjml'), head);
  const written = ['email-theme.json', 'mj-head.mjml'];

  for (const source of sources) {
    const text = (() => {
      try {
        return readFileSync(source, 'utf8');
      } catch (error) {
        throw new OutputsError(`${source}: cannot read the file (${(error as Error).message})`);
      }
    })();
    const compiled = await compileMjml(text, head, source);
    for (const warning of compiled.warnings) io.err(`${warning}\n`);
    const name = `${basename(source).replace(/\.mjml$/, '')}.html`;
    writeFileSync(join(out, name), compiled.html);
    written.push(name);
  }
  io.out(`${written.join(', ')} written to ${out}\n`);
  return 0;
}

function cmdStandalone(args: string[], io: Io): number {
  const { values, positionals } = parseArgs({
    args,
    allowPositionals: true,
    options: {
      theme: { type: 'string' },
      out: { type: 'string' },
      selector: { type: 'string' },
      'asset-base': { type: 'string' },
    },
  });
  if (positionals.length > 0) throw new OutputsError('standalone takes no positional argument');
  const loaded = loadTheme(need(values.theme, '--theme <id|file>', 'standalone'));
  const out = resolvePath(need(values.out, '--out <file>', 'standalone'));
  for (const warning of loaded.warnings) io.err(`${warning.path} ${warning.id} ${warning.message}\n`);
  const assetBase = values['asset-base']?.replace(/\/+$/, '');
  const css = standaloneWithTheme(loaded.theme, {
    ...(values.selector === undefined ? {} : { selector: values.selector }),
    ...(assetBase === undefined ? {} : { assetBase }),
  });
  mkdirSync(dirname(out), { recursive: true });
  writeFileSync(out, css);
  io.out(`${out}: standalone.css and the "${loaded.theme.id}" theme block written\n`);
  return 0;
}

/** Runs the CLI; resolves to the exit code. Never throws. */
export async function run(argv: string[], io: Io = processIo): Promise<number> {
  const [command, ...rest] = argv;
  try {
    if (command === undefined || command === '--help' || command === '-h' || command === 'help') {
      (command === undefined ? io.err : io.out)(USAGE);
      return command === undefined ? 1 : 0;
    }
    switch (command) {
      case 'keycloak':
        return cmdKeycloak(rest, io);
      case 'email':
        return await cmdEmail(rest, io);
      case 'standalone':
        return cmdStandalone(rest, io);
      default:
        throw new OutputsError(`unknown command "${command}"`);
    }
  } catch (error) {
    const code = (error as { code?: string }).code;
    const usage = error instanceof OutputsError || code?.startsWith('ERR_PARSE_ARGS') === true;
    io.err(`graal-outputs: ${(error as Error).message}\n`);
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

if (isMain()) process.exitCode = await run(process.argv.slice(2));

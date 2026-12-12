// SPDX-License-Identifier: Apache-2.0
import { mkdirSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join, relative, sep } from 'node:path';

/** Generated files, by path relative to the directory they are written to (always `/` separated). */
export type FileMap = Map<string, string | Buffer>;

const asBuffer = (content: string | Buffer): Buffer =>
  typeof content === 'string' ? Buffer.from(content, 'utf8') : content;

/** Every regular file under `dir`, as `/` separated relative paths, sorted. Empty when `dir` does not exist. */
export function listFiles(dir: string): string[] {
  const found: string[] = [];
  const visit = (current: string): void => {
    let entries: string[];
    try {
      entries = readdirSync(current);
    } catch {
      return;
    }
    for (const entry of entries) {
      const full = join(current, entry);
      if (statSync(full).isDirectory()) visit(full);
      else found.push(relative(dir, full).split(sep).join('/'));
    }
  };
  visit(dir);
  return found.sort();
}

/** Writes `files` under `dir` and removes the files of `dir` that are not part of `files`. */
export function writeFileMap(dir: string, files: FileMap): void {
  for (const stale of listFiles(dir)) if (!files.has(stale)) rmSync(join(dir, stale));
  for (const [path, content] of files) {
    const target = join(dir, path);
    mkdirSync(dirname(target), { recursive: true });
    writeFileSync(target, asBuffer(content));
  }
}

/** The files that differ between `files` and what is on disk under `dir`: one message per file. */
export function diffFileMap(dir: string, files: FileMap): string[] {
  const problems: string[] = [];
  const onDisk = new Set(listFiles(dir));
  for (const [path, content] of files) {
    if (!onDisk.has(path)) {
      problems.push(`${path}: missing`);
      continue;
    }
    if (!readFileSync(join(dir, path)).equals(asBuffer(content))) problems.push(`${path}: differs`);
  }
  for (const path of onDisk) if (!files.has(path)) problems.push(`${path}: not generated (stale)`);
  return problems;
}

#!/usr/bin/env node
// SPDX-License-Identifier: Apache-2.0
// Guard: this public repository must not name a customer or a partner organisation.
// Fails when a forbidden word appears in the content or in the path of any tracked file (plus the
// untracked files that are not ignored, so the check also works before `git add`).
//
// The patterns are assembled from fragments so that this script does not contain the words it
// forbids: it is scanned like every other file, with no exemption.
// Usage: node scripts/check-terms.mjs   (exit code 1 when a forbidden word is found)
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');

/** Forbidden words, case-insensitive, as [fragments]. Add a line here to forbid another name. */
const FORBIDDEN = [['dia', 'metral']];
const patterns = FORBIDDEN.map((fragments) => new RegExp(fragments.join(''), 'i'));

const files = execFileSync('git', ['ls-files', '-z', '--cached', '--others', '--exclude-standard'], {
  cwd: root,
  encoding: 'utf8',
  maxBuffer: 256 * 1024 * 1024,
})
  .split('\0')
  .filter(Boolean);

const problems = [];
for (const file of files) {
  for (const pattern of patterns) {
    if (pattern.test(file)) problems.push(`${file}  (file name)`);
  }
  let buffer;
  try {
    buffer = readFileSync(join(root, file));
  } catch {
    continue; // deleted in the working tree, or a dangling symlink
  }
  if (buffer.includes(0)) continue; // binary
  const text = buffer.toString('utf8');
  text.split('\n').forEach((line, index) => {
    for (const pattern of patterns) {
      if (pattern.test(line)) problems.push(`${file}:${index + 1}  ${line.trim().slice(0, 120)}`);
    }
  });
}

if (problems.length > 0) {
  process.stderr.write(
    `Forbidden term in the repository (${problems.length}). Customer and partner names do not belong here:\n${problems.map((p) => `  ${p}`).join('\n')}\n`,
  );
  process.exit(1);
}
process.stdout.write(`check-terms: no forbidden term in ${files.length} files.\n`);

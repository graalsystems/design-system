// SPDX-License-Identifier: Apache-2.0
// Helpers shared by the class extraction script and the tests: compile with Tailwind, and read back
// which of a list of class names a compiled stylesheet actually generates.
import { compile } from '@tailwindcss/node';

/** Compiles `css` (resolving imports from `base`) and builds the utilities for `candidates`. */
export async function build(css, base, candidates = []) {
  const compiler = await compile(css, { base, onDependency() {} });
  return { compiler, css: compiler.build(candidates) };
}

/** The class names that appear in a selector of the compiled CSS. */
export function selectorClasses(compiledCss) {
  const found = new Set();
  for (const raw of compiledCss.split('\n')) {
    const match = /^\s*(.+?)\s*\{$/.exec(raw);
    if (!match || match[1].startsWith('@')) continue;
    for (const cls of match[1].matchAll(/\.((?:\\.|[A-Za-z0-9_-])+)/g)) {
      found.add(cls[1].replace(/\\(.)/g, '$1'));
    }
  }
  return found;
}

/** Which of `candidates` the stylesheet generates. */
export async function generated(css, base, candidates) {
  const { css: out } = await build(css, base, candidates);
  const present = selectorClasses(out);
  return new Set(candidates.filter((c) => present.has(c)));
}

// SPDX-License-Identifier: Apache-2.0
/**
 * Test oracle: an independent reading of the former console's `tokens.css` (the fixture
 * `test/fixtures/lacydon-tokens.css`). It rebuilds, for a mode, the table `name -> oklch(...)` that the
 * cascade applies (the `@theme static` defaults, then `@theme inline`, then `[data-mode]`), resolving
 * `var()` and `color-mix(in oklab, ...)` the way a browser does, and serialising the result as the
 * console's own test did (four decimals). It deliberately shares no code with the graal colour module,
 * so that the parity test compares two implementations.
 */
import { readFileSync } from 'node:fs';

type Declarations = Map<string, string>;

const stripComments = (css: string): string => css.replace(/\/\*[\s\S]*?\*\//g, '');

/** The content between the opening brace at `openIndex` and its closing brace. */
function blockAt(css: string, openIndex: number): { body: string; end: number } {
  let depth = 0;
  for (let i = openIndex; i < css.length; i++) {
    if (css[i] === '{') depth++;
    else if (css[i] === '}') {
      depth--;
      if (depth === 0) return { body: css.slice(openIndex + 1, i), end: i };
    }
  }
  throw new Error('Unclosed brace in the fixture');
}

function topLevelDeclarations(body: string): Declarations {
  const decls: Declarations = new Map();
  let depth = 0;
  let flat = '';
  for (const ch of body) {
    if (ch === '{') depth++;
    if (depth === 0) flat += ch;
    if (ch === '}') depth--;
  }
  for (const match of flat.matchAll(/--color-([a-z0-9-]+)\s*:\s*([^;]+);/g)) {
    const [, name, value] = match;
    if (name && value) decls.set(name, value.trim());
  }
  return decls;
}

export interface ParsedFixture {
  /** `@theme static` then `@theme inline`: what holds when no selector applies (dark). */
  defaults: Declarations;
  /** Declarations of `[data-mode="light"]`. */
  light: Declarations;
}

export function parseFixture(source: string): ParsedFixture {
  const css = stripComments(source);
  const defaults = topLevelDeclarations(blockAt(css, css.indexOf('{', css.indexOf('@theme static'))).body);
  const inline = css.indexOf('@theme inline');
  for (const [name, value] of topLevelDeclarations(blockAt(css, css.indexOf('{', inline)).body)) {
    defaults.set(name, value);
  }
  const layer = css.indexOf('@layer base');
  const layerBody = blockAt(css, css.indexOf('{', layer)).body;
  const lightAt = layerBody.indexOf('[data-mode="light"]');
  const light = topLevelDeclarations(blockAt(layerBody, layerBody.indexOf('{', lightAt)).body);
  return { defaults, light };
}

const VAR_RE = /^var\(--color-([a-z0-9-]+)\)$/;
const OKLCH_RE = /^oklch\(\s*([\d.]+)\s+([\d.]+)\s+([\d.]+)\s*\)$/;
const MIX_RE =
  /^color-mix\(\s*in\s+oklab\s*,\s*var\(--color-([a-z0-9-]+)\)\s+([\d.]+)%\s*,\s*var\(--color-([a-z0-9-]+)\)\s*\)$/;

const round = (value: number): number => Number(value.toFixed(4));

function mix(first: string, second: string, share: number): string {
  const lab = (value: string): [number, number, number] => {
    const match = OKLCH_RE.exec(value);
    if (!match) throw new Error(`color-mix operand is not an opaque oklch(): ${value}`);
    const h = (Number(match[3]) * Math.PI) / 180;
    return [Number(match[1]), Number(match[2]) * Math.cos(h), Number(match[2]) * Math.sin(h)];
  };
  const [l1, a1, b1] = lab(first);
  const [l2, a2, b2] = lab(second);
  const l = l1 * share + l2 * (1 - share);
  const a = a1 * share + a2 * (1 - share);
  const b = b1 * share + b2 * (1 - share);
  const c = Math.hypot(a, b);
  const h = c < 1e-6 ? 0 : ((Math.atan2(b, a) * 180) / Math.PI + 360) % 360;
  return `oklch(${round(l)} ${round(c)} ${round(h)})`;
}

function resolve(value: string, table: Declarations, depth = 0): string {
  if (depth > 8) throw new Error(`Circular reference: ${value}`);
  const ref = VAR_RE.exec(value);
  if (ref) {
    const target = table.get(ref[1] ?? '');
    if (target === undefined) throw new Error(`Unknown token: ${ref[1]}`);
    return resolve(target, table, depth + 1);
  }
  const m = MIX_RE.exec(value);
  if (m) {
    const operand = (name: string): string => resolve(`var(--color-${name})`, table, depth + 1);
    return mix(operand(m[1] ?? ''), operand(m[3] ?? ''), Number(m[2]) / 100);
  }
  if (value.startsWith('color-mix(')) throw new Error(`Unsupported color-mix: ${value}`);
  return value;
}

/** The effective `name -> oklch(...)` table (names without the `--color-` prefix) for a mode. */
export function effectiveColors(parsed: ParsedFixture, mode: 'dark' | 'light'): Map<string, string> {
  const table: Declarations = new Map(parsed.defaults);
  if (mode === 'light') for (const [name, value] of parsed.light) table.set(name, value);
  return new Map([...table].map(([name, value]) => [name, resolve(value, table)]));
}

export const readFixture = (): ParsedFixture =>
  parseFixture(readFileSync(new URL('../fixtures/lacydon-tokens.css', import.meta.url), 'utf8'));

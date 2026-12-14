// SPDX-License-Identifier: Apache-2.0
// A small CSS reader for the tests: the rules of a stylesheet with their declarations normalised, so two
// stylesheets written with different line breaks can be compared declaration by declaration.
import { compile } from '@tailwindcss/node';

export interface Rule {
  selector: string;
  declarations: string[];
}

const collapse = (text: string): string =>
  text.replace(/\s+/g, ' ').replace(/\( /g, '(').replace(/ \)/g, ')').replace(/ ,/g, ',').trim();

/** Splits on `;` outside parentheses and quotes. */
function splitDeclarations(body: string): string[] {
  const out: string[] = [];
  let depth = 0;
  let quote = '';
  let start = 0;
  for (let i = 0; i < body.length; i += 1) {
    const ch = body[i] as string;
    if (quote !== '') {
      if (ch === quote) quote = '';
    } else if (ch === '"' || ch === "'") quote = ch;
    else if (ch === '(') depth += 1;
    else if (ch === ')') depth -= 1;
    else if (ch === ';' && depth === 0) {
      out.push(body.slice(start, i));
      start = i + 1;
    }
  }
  out.push(body.slice(start));
  return out.map(collapse).filter((item) => item !== '');
}

function walk(text: string, out: Rule[]): void {
  let start = 0;
  let depth = 0;
  let quote = '';
  for (let i = 0; i < text.length; i += 1) {
    const ch = text[i] as string;
    if (quote !== '') {
      if (ch === quote) quote = '';
    } else if (ch === '"' || ch === "'") quote = ch;
    else if (ch === '(') depth += 1;
    else if (ch === ')') depth -= 1;
    else if (ch === ';' && depth === 0) start = i + 1;
    else if (ch === '{' && depth === 0) {
      let close = i + 1;
      let nesting = 1;
      let inQuote = '';
      for (; close < text.length && nesting > 0; close += 1) {
        const c = text[close] as string;
        if (inQuote !== '') {
          if (c === inQuote) inQuote = '';
        } else if (c === '"' || c === "'") inQuote = c;
        else if (c === '{') nesting += 1;
        else if (c === '}') nesting -= 1;
      }
      const body = text.slice(i + 1, close - 1);
      const prelude = collapse(text.slice(start, i));
      if (prelude.startsWith('@') && !prelude.startsWith('@theme')) walk(body, out);
      else out.push({ selector: prelude, declarations: splitDeclarations(body) });
      i = close - 1;
      start = close;
    }
  }
}

/** Every rule of `css` (at-rules other than `@theme` are looked through), comments dropped. */
export function parseRules(css: string): Rule[] {
  const out: Rule[] = [];
  walk(css.replace(/\/\*[\s\S]*?\*\//g, ''), out);
  return out;
}

/** The declarations of the first rule whose selector is `selector`. */
export function declarationsOf(rules: Rule[], selector: string): string[] | undefined {
  return rules.find((rule) => rule.selector === selector)?.declarations;
}

/** Compiles `css` with Tailwind (imports resolved from `base`) and builds the given utilities. */
export async function compileCss(css: string, base: string, candidates: string[] = []): Promise<string> {
  const compiler = await compile(css, { base, onDependency() {} });
  return compiler.build(candidates);
}

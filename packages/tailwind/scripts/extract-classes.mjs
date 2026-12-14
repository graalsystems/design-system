#!/usr/bin/env node
// SPDX-License-Identifier: Apache-2.0
// Extracts, from the source of the two products, the utility classes that depend on their theme, and
// writes them to test/fixtures/{lacydon,tranibor}-classes.json. The fixtures are committed; run this only
// to refresh them (it needs the product checkouts).
//
//   node scripts/extract-classes.mjs --console <dir of the console's src> --console-tokens <tokens.css>
//        --tranibor <dir of the web app's src>
//
// A class counts as theme-dependent when the product's own theme generates it and a bare
// `@import "tailwindcss"` does not (`bg-surface-1`, `text-signal-text`), or when it is a radius, font,
// text-size, shadow or motion utility the product's theme redefines. Variants are stripped
// (`hover:data-[x]:bg-card/50` yields `bg-card/50`).
import { readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { generated } from './css-utils.mjs';

const packageRoot = fileURLToPath(new URL('..', import.meta.url));
const args = Object.fromEntries(
  process.argv
    .slice(2)
    .reduce(
      (acc, v, i, all) => (v.startsWith('--') ? [...acc, [v.slice(2), all[i + 1]]] : acc),
      /** @type {[string, string][]} */ ([]),
    ),
);

function* walk(dir) {
  for (const entry of readdirSync(dir)) {
    const full = join(dir, entry);
    if (statSync(full).isDirectory()) yield* walk(full);
    else if (/\.(tsx?|css)$/.test(entry)) yield full;
  }
}

/** The `@theme ... { }` blocks of a stylesheet (brace matched). */
function themeBlocks(css) {
  const blocks = [];
  const re = /@theme\b[^{]*\{/g;
  for (let m = re.exec(css); m; m = re.exec(css)) {
    let depth = 1;
    let i = re.lastIndex;
    while (depth > 0 && i < css.length) {
      if (css[i] === '{') depth++;
      else if (css[i] === '}') depth--;
      i++;
    }
    blocks.push(css.slice(m.index, i));
  }
  return blocks;
}

function candidates(dir) {
  const set = new Set();
  const vars = new Set();
  for (const file of walk(dir)) {
    const text = readFileSync(file, 'utf8');
    for (const v of text.matchAll(/var\((--[a-z0-9-]+)/g)) vars.add(v[1]);
    for (const raw of text.split(/[\s"'`<>{}(),;=]+/)) {
      const token = raw
        .slice(Math.max(raw.lastIndexOf(':'), raw.lastIndexOf(']')) + 1)
        .replace(/^!/, '')
        .replace(/^-/, '');
      if (/^[a-z][a-z0-9.-]*(\/[0-9]+)?$/.test(token) && token.length < 60) set.add(token);
    }
  }
  return { classes: [...set].sort(), vars: [...vars].sort() };
}

const GROUPS = {
  text: /^text-(2xs|table|control|body|caption)$/,
  radius:
    /^rounded(-(t|b|l|r|s|e|tl|tr|bl|br|ss|se|es|ee))?(-(xs|sm|md|lg|xl|2xl|3xl|4xl|control|card|pill|panel|nav-item|tile))?$/,
  fonts: /^font-(sans|mono|title)$/,
  shadow: /^shadow-(xs|sm|md|lg|raised)$/,
  motion: /^(ease-[a-z-]+|duration-(fast|base|slow)|animate-pulse-dot)$/,
};

async function extract(name, sourceDir, themeCss, varPrefixes, skipVarFiles) {
  const { classes, vars } = candidates(sourceDir);
  const reference = await generated(themeCss, packageRoot, classes);
  const bare = await generated('@import "tailwindcss";', packageRoot, classes);
  const out = { source: name, colors: [], text: [], radius: [], fonts: [], shadow: [], motion: [], vars: [] };
  for (const cls of reference) {
    const group = Object.entries(GROUPS).find(([, re]) => re.test(cls))?.[0];
    if (group) out[group].push(cls);
    else if (!bare.has(cls)) out.colors.push(cls);
  }
  for (const key of Object.keys(out)) if (Array.isArray(out[key])) out[key].sort();
  out.vars = vars.filter((v) => varPrefixes.some((p) => v.startsWith(p)));
  void skipVarFiles;
  writeFileSync(
    join(packageRoot, 'test/fixtures', `${name}-classes.json`),
    `${JSON.stringify(out, null, 2)}\n`,
  );
  console.log(
    name,
    Object.fromEntries(Object.entries(out).map(([k, v]) => [k, Array.isArray(v) ? v.length : v])),
  );
}

if (args.console) {
  const tokens = readFileSync(args['console-tokens'], 'utf8');
  const appCss = readFileSync(join(args.console, 'styles/app.css'), 'utf8');
  const css = `@import "tailwindcss";\n${tokens}\n${themeBlocks(appCss).join('\n')}`;
  await extract(
    'lacydon',
    args.console,
    css,
    ['--color-', '--font-', '--text-', '--radius', '--ease-', '--duration-', '--shadow-'],
    [],
  );
}
if (args.tranibor) {
  const globals = readFileSync(join(args.tranibor, 'app/globals.css'), 'utf8');
  const css = `@import "tailwindcss";\n${themeBlocks(globals).join('\n')}`;
  await extract(
    'tranibor',
    args.tranibor,
    css,
    ['--tranibor-', '--color-', '--font-', '--radius', '--ease-'],
    [],
  );
}

// The React package: the string literals that sit in a class position (an argument of `cn`, `cva`, `clsx`,
// a `className` attribute, a variable or property whose name says class, base or variant). The test
// compiles their tokens and lists those that produce no CSS.
if (args.react) {
  const ts = (await import('typescript')).default;
  const set = new Set();
  const CALLS = new Set(['cn', 'cva', 'clsx', 'twMerge']);
  const NAME = /class|base|variant|style|size|tone/i;
  const inClassPosition = (node) => {
    for (let n = node.parent; n; n = n.parent) {
      if (ts.isCallExpression(n) && ts.isIdentifier(n.expression) && CALLS.has(n.expression.text))
        return true;
      if (ts.isJsxAttribute(n) && /class/i.test(n.name.getText())) return true;
      if (ts.isVariableDeclaration(n) && NAME.test(n.name.getText())) return true;
      if (ts.isPropertyAssignment(n) && /class/i.test(n.name.getText())) return true;
    }
    return false;
  };
  for (const file of walk(args.react)) {
    if (!file.endsWith('.tsx') || /\.test\./.test(file)) continue;
    const source = ts.createSourceFile(
      file,
      readFileSync(file, 'utf8'),
      ts.ScriptTarget.Latest,
      true,
      ts.ScriptKind.TSX,
    );
    const visit = (node) => {
      if (
        ts.isStringLiteral(node) ||
        ts.isNoSubstitutionTemplateLiteral(node) ||
        ts.isTemplateHead(node) ||
        ts.isTemplateMiddle(node) ||
        ts.isTemplateTail(node)
      ) {
        if (inClassPosition(node)) for (const t of node.text.split(/\s+/)) if (t) set.add(t);
      }
      ts.forEachChild(node, visit);
    };
    visit(source);
  }
  const out = { source: 'react', classes: [...set].sort() };
  writeFileSync(join(packageRoot, 'test/fixtures/react-classes.json'), `${JSON.stringify(out, null, 2)}\n`);
  console.log('react', out.classes.length);
}

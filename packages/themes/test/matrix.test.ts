// SPDX-License-Identifier: Apache-2.0
// The matrix of the shipped themes: every theme validates in strict mode in both modes, the files agree
// with the registry of @graalsystems/theme, and the direction reproduces the console and the website formulas.
import { existsSync, readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import roles from '@graalsystems/tokens/roles.json' with { type: 'json' };
import {
  hasErrors,
  resolve,
  shippedThemes,
  toCss,
  validate,
  type ResolvedTheme,
  type SourceTheme,
} from '@graalsystems/theme';
import { describe, expect, it } from 'vitest';
import { compileCss, declarationsOf, parseRules } from './css.js';

const packageRoot = fileURLToPath(new URL('..', import.meta.url));
const themesRoot = join(packageRoot, '..', '..', 'themes');
const require = createRequire(import.meta.url);

const readText = (path: string): string => readFileSync(path, 'utf8');
const readJson = <T>(path: string): T => JSON.parse(readText(path)) as T;
const source = (id: string): SourceTheme => readJson<SourceTheme>(join(themesRoot, id, 'theme.json'));

const IDS = ['graal', 'graal-night', '_example'] as const;
const direction = readText(join(themesRoot, 'graal-night', 'direction.css'));
/** The surfaces the build appends to the shipped direction (aurora, grain, offset card). */
const surfaces = readText(require.resolve('@graalsystems/tailwind/surfaces.css'));
/** What every night rule's selector carries: off under `<html data-direction="plain">`, no specificity. */
const NIGHT = ':where(:root:not([data-direction="plain"]) *)';
const dist = (file: string): string => join(packageRoot, 'dist', file);

/** The shipped themes as the files of this repository say them, for `extends`. */
const shipped = { graal: source('graal'), 'graal-night': source('graal-night') };

describe('every theme validates in strict mode', () => {
  for (const id of IDS) {
    it(`${id}: no violation at all, both modes`, () => {
      const result = resolve([{ theme: source(id) }], { shipped, validate: { strict: true } });
      expect(result.violations).toEqual([]);
      expect(Object.keys(result.theme.tokens).sort()).toEqual(['dark', 'light']);
    });
  }

  // Controls: the matrix would catch a theme that breaks the budget in one mode only.
  const broken = (mode: 'dark' | 'light', colour: string): ResolvedTheme =>
    resolve([{ theme: { ...source('_example'), tokens: { [mode]: { 'primary-text': colour } } } }], {
      shipped,
      validate: false,
    }).theme;

  it('control: an unreadable accent text in dark is refused', () => {
    const theme = broken('dark', '#101010');
    expect(hasErrors(validate(theme, { strict: true }))).toBe(true);
  });

  it('control: an unreadable accent text in light is refused', () => {
    const theme = broken('light', '#f4f4f4');
    expect(hasErrors(validate(theme, { strict: true }))).toBe(true);
  });
});

describe('the files agree with the registry of @graalsystems/theme', () => {
  it('graal and graal-night are the shipped themes the library knows', () => {
    expect(source('graal')).toEqual(shippedThemes['graal']);
    expect(source('graal-night')).toEqual(shippedThemes['graal-night']);
  });

  it('and the ones its data files give to Python', () => {
    const data = readJson<Record<string, SourceTheme>>(
      require.resolve('@graalsystems/theme/data/shipped-themes.json'),
    );
    expect(Object.keys(data).sort()).toEqual(['graal', 'graal-night']);
    expect(source('graal')).toEqual(data['graal']);
    expect(source('graal-night')).toEqual(data['graal-night']);
  });

  it('graal has no override and graal-night squares both radii', () => {
    expect(source('graal')).toEqual({ schema_version: 1, id: 'graal', extends: null });
    expect(source('graal-night').radius).toEqual({ control: 0, surface: 0 });
  });
});

describe('dist/ (run `pnpm -C packages/themes build` first)', () => {
  const built = existsSync(dist('graal-night.css'));

  it.skipIf(built)('has been built', () => {
    expect.fail('dist/ is missing: run `pnpm -C packages/themes build`');
  });

  it.skipIf(!built)('graal-night.css sets both radii to 0', () => {
    const css = readText(dist('graal-night.css'));
    expect(css).toContain('[data-theme="graal-night"]');
    expect(css).toMatch(/--g-radius-control:0px/);
    expect(css).toMatch(/--g-radius-surface:0px/);
    expect(css).toBe(
      toCss(resolve([{ theme: source('graal-night') }], { shipped }).theme, { extends: 'graal' }),
    );
  });

  // graal-night changes no colour: every declaration of its blocks is the one tokens.css makes, character for
  // character, so a page whose root is graal-night computes what it computed before the blocks existed.
  it.skipIf(!built)(
    'graal-night.css repeats the tokens of tokens.css, and sets nothing else but the radii',
    () => {
      const tokens = readText(require.resolve('@graalsystems/tokens/tokens.css'));
      const declarationsIn = (css: string, opener: string): Map<string, string> => {
        const start = css.indexOf(opener);
        const body = css.slice(css.indexOf('{', start) + 1, css.indexOf('}', start));
        return new Map(
          body
            .split(/;(?=\s*--g-)/)
            .map((part) => part.trim().replace(/;$/, ''))
            .filter((part) => part.startsWith('--g-'))
            .map((part) => [part.slice(0, part.indexOf(':')), part.slice(part.indexOf(':') + 1).trim()]),
        );
      };
      const css = readText(dist('graal-night.css'));
      const blocks: [string, string][] = [
        ['[data-theme="graal-night"]:not([data-mode="light"])', ':root,\n[data-mode="dark"] {'],
        ['[data-theme="graal-night"][data-mode="light"]', '[data-mode="light"] {'],
      ];
      for (const [ours, theirs] of blocks) {
        const base = declarationsIn(tokens, theirs);
        const night = declarationsIn(css, ours);
        expect(night.size).toBeGreaterThan(100);
        for (const [name, value] of night) expect(base.get(name), `${ours} ${name}`).toBe(value);
      }
      const scales = declarationsIn(css, '[data-theme="graal-night"]{');
      const base = declarationsIn(tokens, ':root {');
      for (const [name, value] of scales) {
        if (name === '--g-radius-control' || name === '--g-radius-surface') expect(value).toBe('0px');
        else expect(base.get(name), name).toBe(value);
      }
    },
  );

  it.skipIf(!built)('the resolved JSON files are the resolved themes', () => {
    for (const id of ['graal', 'graal-night']) {
      expect(readJson(dist(`${id}.json`))).toEqual({
        ...resolve([{ theme: source(id) }], { shipped }).theme,
      });
    }
    const example = readJson<ResolvedTheme>(dist('example.json'));
    expect(example.id).toBe('acme');
    expect(example.logo).toBe('/acme-logo.svg');
    expect(readJson(dist('example/acme.resolved.json'))).toEqual(example);
  });

  it.skipIf(!built)('the example comes with its CSS, its assets and its deployment folder', () => {
    for (const file of ['acme.css', 'acme-logo.svg', 'acme-logo-dark.svg', 'favicon.svg']) {
      expect(existsSync(dist(`example/${file}`)), file).toBe(true);
      if (file !== 'acme.css')
        expect(existsSync(dist(`example/folder/${file}`)), `folder/${file}`).toBe(true);
    }
    const folder = readJson<SourceTheme>(dist('example/folder/theme.json'));
    expect(folder.id).toBe('acme');
    expect(folder.extends).toBeUndefined();
    // Next to the source form: the resolved theme and the stylesheet a mounted folder is read with.
    expect(readJson(dist('example/folder/theme.resolved.json'))).toEqual(readJson(dist('example.json')));
    expect(readText(dist('example/folder/theme.css'))).toContain('[data-theme="acme"]');
    // The font is the customer's own: never shipped, never an empty stand-in.
    expect(existsSync(dist('example/inter-display-600.woff2'))).toBe(false);
    expect(existsSync(dist('example/folder/inter-display-600.woff2'))).toBe(false);
  });

  it.skipIf(!built)('direction.css is shipped as written, followed by the surfaces', () => {
    const shipped = readText(dist('graal-night/direction.css'));
    expect(shipped.startsWith(direction)).toBe(true);
    expect(shipped.endsWith(surfaces)).toBe(true);
    expect(shipped.length).toBeLessThan(direction.length + surfaces.length + 200);
  });

  // The console imports the shipped direction and nothing else: it keeps these classes without a new import.
  it.skipIf(!built)('a product that imports only the direction still gets the surfaces', async () => {
    const css = await compileCss(
      '@tailwind utilities;\n@import "@graalsystems/themes/graal-night/direction.css";\n',
      packageRoot,
    );
    const rules = parseRules(css);
    for (const selector of [
      '.aurora',
      '[data-mode="light"] .aurora',
      '.aurora-soft',
      '.grain',
      '.card-offset',
    ]) {
      expect(declarationsOf(rules, selector), selector).toBeDefined();
    }
    expect(css).toMatch(/\.grain::?after/);
  });
});

// ---- the direction ------------------------------------------------------------------------------

/** The console's former `--color-*` names, read as the graal roles they stand for. */
const legacy = roles.legacy.lacydon as Record<string, string>;
const toRoles = (declaration: string): string =>
  declaration
    .replace(/var\(--color-([a-z0-9-]+)\)/g, (_all, name: string) => `var(--g-${legacy[name] ?? name})`)
    .replace(/var\(--font-mono\)/g, 'var(--g-font-mono)');

/** `calc(<x> * var(--name, 1))` read as `<x>`: a multiplier at its default. */
const atOne = (text: string, name: string): string =>
  text.replace(new RegExp(String.raw`calc\(((?:[^()]|\([^()]*\))*?) \* var\(${name}, 1\)\)`, 'g'), '$1');

/** The tuning variables at their defaults, so that the formula reads as the fixture does. */
const withDefaults = (declaration: string, tint = 'var(--g-primary)', line = '26%', strong = '55%'): string =>
  atOne(declaration, '--night-direction')
    .replaceAll(' * var(--aurora-scale, 1)', '')
    .replaceAll('var(--g-surface-tint, var(--g-night-tint, var(--g-primary)))', tint)
    .replaceAll('var(--card-offset-distance, 6px)', '6px')
    .replaceAll('var(--g-night-tint, var(--g-primary))', tint)
    .replaceAll('var(--g-night-line-mix, 26%)', line)
    .replaceAll('var(--g-night-line-strong-mix, 55%)', strong);

const fixtureRules = parseRules(readText(join(packageRoot, 'test/fixtures/console-direction.css')));
const directionRules = parseRules(direction);

/**
 * The direction and the surfaces as the console gets them, read back in the console's terms: the night
 * switch dropped from the selectors, and the offset shadow's custom property inlined into `box-shadow`.
 */
const shippedRules = parseRules(direction + surfaces).map((rule) => {
  const declarations = rule.declarations;
  const shadow = declarations.find((d) => d.startsWith('--card-offset-shadow:'));
  return {
    selector: rule.selector.replaceAll(NIGHT, ''),
    declarations:
      shadow === undefined
        ? declarations
        : declarations
            .filter((d) => d !== shadow)
            .map((d) =>
              d.replace('var(--card-offset-shadow)', shadow.slice('--card-offset-shadow:'.length).trim()),
            ),
  };
});

// The rules of the console's stylesheet that the direction carries. They are compared declaration by
// declaration (exact equality after the substitutions above): the formulas, the percentages and the
// operands are the console's, character for character. What the console keeps for itself is listed in
// CONSOLE_ONLY and asserted absent from the direction.
const SHARED = [
  '[data-slot="button"][data-variant="default"]',
  '[data-slot="button"][data-variant="default"]:hover',
  '[data-mode="light"] [data-slot="button"][data-variant="default"]',
  '[data-mode="light"] [data-slot="button"][data-variant="default"]:hover',
  '[data-slot="button"], [data-slot="tabs-trigger"], [data-slot="toggle-group-item"], [data-slot="sidebar-menu-button"]',
  '[data-slot="table-head"], [data-slot="sidebar-group-label"]',
  '.eyebrow',
  '.rule-aurora',
  '.rule-aurora::after',
  '.aurora',
  '[data-mode="light"] .aurora',
  '.grain',
  '.grain::after',
  '.card-offset',
];
const CONSOLE_ONLY = [
  '*, ::before, ::after',
  'h1, h2',
  ':root',
  '[data-slot="sidebar-menu-button"][data-active="true"]',
];

describe('the direction reproduces the console formulas (zero drift)', () => {
  for (const selector of SHARED) {
    it(`${selector}`, () => {
      const expected = declarationsOf(fixtureRules, selector);
      const actual = declarationsOf(shippedRules, selector);
      expect(expected, 'the fixture has the rule').toBeDefined();
      expect(actual, 'the direction or the surfaces have the rule').toBeDefined();
      expect((actual ?? []).map((d) => withDefaults(d))).toEqual((expected ?? []).map(toRoles));
    });
  }

  it('the derived colours, as the utilities Tailwind generates', async () => {
    const candidates = ['border-line', 'border-line-strong', 'bg-panel'];
    const entry = (file: string): string => `@tailwind utilities;\n@import "${file}";\n`;
    const fromDirection = parseRules(
      await compileCss(entry('../../themes/graal-night/direction.css'), packageRoot, candidates),
    );
    const fromFixture = parseRules(
      await compileCss(entry('./test/fixtures/console-direction.css'), packageRoot, candidates),
    );
    for (const selector of ['.border-line', '.border-line-strong', '.bg-panel']) {
      const expected = declarationsOf(fromFixture, selector);
      const actual = declarationsOf(fromDirection, selector);
      expect(expected, `${selector} in the fixture`).toBeDefined();
      expect((actual ?? []).map((d) => withDefaults(d))).toEqual((expected ?? []).map(toRoles));
    }
    // The console's own percentages, stated.
    expect(declarationsOf(fromDirection, '.border-line')?.join(' ')).toContain(
      'var(--g-night-line-mix, 26%)',
    );
    expect(declarationsOf(fromDirection, '.border-line-strong')?.join(' ')).toContain(
      'var(--g-night-line-strong-mix, 55%)',
    );
  });

  it('what the console keeps for itself is not in the direction', () => {
    for (const selector of CONSOLE_ONLY) {
      expect(declarationsOf(fixtureRules, selector), `${selector} in the fixture`).toBeDefined();
      expect(declarationsOf(shippedRules, selector), `${selector} in the direction`).toBeUndefined();
    }
  });
});

// ---- the plain switch ---------------------------------------------------------------------------

describe('<html data-direction="plain"> switches the night rules off, and only them', () => {
  const nightRules = directionRules.filter((rule) => !rule.selector.startsWith('@theme'));
  const SWITCH = ':root[data-direction="plain"]';

  it('the switch sets --night-direction to 0 on the root, and nothing else', () => {
    expect(declarationsOf(directionRules, SWITCH)).toEqual(['--night-direction: 0']);
    expect(direction.replace(/\/\*[\s\S]*?\*\//g, '').match(/--night-direction\s*:/g)).toHaveLength(1);
  });

  it('every night rule carries the condition in :where(), on every selector of its list', () => {
    const rules = nightRules.filter((rule) => rule.selector !== SWITCH);
    expect(rules.map((rule) => rule.selector.replaceAll(NIGHT, ''))).toEqual([
      '[data-slot="button"][data-variant="default"]',
      '[data-slot="button"][data-variant="default"]:hover',
      '[data-mode="light"] [data-slot="button"][data-variant="default"]',
      '[data-mode="light"] [data-slot="button"][data-variant="default"]:hover',
      '[data-slot="button"], [data-slot="tabs-trigger"], [data-slot="toggle-group-item"], [data-slot="sidebar-menu-button"]',
      '[data-slot="table-head"], [data-slot="sidebar-group-label"]',
      '.eyebrow',
      '.rule-aurora',
      '.rule-aurora::after',
    ]);
    for (const rule of rules) {
      for (const part of rule.selector.split(', ')) {
        // At the end of the compound, before a state or a pseudo-element.
        expect(part, rule.selector).toMatch(
          /:where\(:root:not\(\[data-direction="plain"\]\) \*\)(:hover|::after)?$/,
        );
      }
    }
  });

  it('the tinted colours scale their share of the tint by the switch', () => {
    const theme = declarationsOf(directionRules, '@theme inline') ?? [];
    expect(theme).toHaveLength(3);
    for (const declaration of theme) {
      expect(declaration).toMatch(/calc\([^;]* \* var\(--night-direction, 1\)\)/);
    }
  });

  it('the surfaces do not listen to the switch', () => {
    const code = surfaces.replace(/\/\*[\s\S]*?\*\//g, '');
    expect(code).not.toContain('data-direction');
    expect(code).not.toContain('--night-direction');
    expect(direction.replace(/\/\*[\s\S]*?\*\//g, '')).not.toMatch(/\.aurora\b|\.grain\b|\.card-offset\b/);
  });

  it('Tailwind keeps the condition as written (no specificity added)', async () => {
    const compiled = await compileCss(
      '@tailwind utilities;\n@import "../../themes/graal-night/direction.css";\n',
      packageRoot,
    );
    const selectors = parseRules(compiled).map((rule) => rule.selector);
    expect(selectors).toContain(`.eyebrow${NIGHT}`);
    expect(selectors).toContain(`.rule-aurora${NIGHT}::after`);
    expect(selectors).toContain(SWITCH);
  });
});

describe('the tuning variables reproduce the website formulas', () => {
  const site = parseRules(readText(join(packageRoot, 'test/fixtures/website-direction.css')));
  it('--g-night-tint: var(--g-agent) at 30% and 62%', () => {
    const [line, strong, panel] = ['--color-line', '--color-line-strong', '--color-panel'].map((name) => {
      const found = declarationsOf(site, '@theme inline')?.find((d) => d.startsWith(`${name}:`));
      return toRoles(found ?? '');
    });
    const ours = declarationsOf(directionRules, '@theme inline') ?? [];
    const tuned = (name: string): string | undefined =>
      atOne(ours.find((d) => d.startsWith(`${name}:`)) ?? '', '--night-direction')
        .replaceAll('var(--g-night-tint, var(--g-primary))', 'var(--g-agent)')
        .replaceAll('var(--g-night-line-mix, 26%)', '30%')
        .replaceAll('var(--g-night-line-strong-mix, 55%)', '62%');
    expect(tuned('--color-line')).toBe(line);
    expect(tuned('--color-line-strong')).toBe(strong);
    expect(tuned('--color-panel')).toBe(panel);
  });

  it('the defaults are fallbacks: nothing is declared on :root', () => {
    expect(direction.replace(/\/\*[\s\S]*?\*\//g, '')).not.toMatch(/--g-night-[a-z-]+\s*:/);
  });
});

describe('the compiled direction holds no colour literal', () => {
  const fragments = [
    String.raw`\b(?:rgba?|hsla?|hwb|lab|lch|oklab|oklch)\(`,
    String.raw`#[0-9a-fA-F]{3,8}\b`,
  ];
  it('neither the source nor what Tailwind compiles from it (surfaces included)', async () => {
    const compiled = await compileCss(
      '@tailwind utilities;\n@import "../../themes/graal-night/direction.css";\n',
      packageRoot,
      ['border-line', 'border-line-strong', 'bg-panel'],
    );
    expect(compiled).toContain('color-mix(');
    for (const text of [direction, surfaces, compiled]) {
      for (const fragment of fragments) expect(text).not.toMatch(new RegExp(fragment));
    }
  });

  it('is not scoped by a theme: a theme that extends graal-night keeps the direction', () => {
    expect(direction.replace(/\/\*[\s\S]*?\*\//g, '')).not.toContain('data-theme');
    expect(surfaces.replace(/\/\*[\s\S]*?\*\//g, '')).not.toContain('data-theme');
  });
});

describe('radii: the preset multiplies from control and surface, graal-night zeroes them', () => {
  it('no rounded utility reads anything but the two scale variables', async () => {
    const css = await compileCss(
      '@import "tailwindcss";\n@import "@graalsystems/tailwind/preset.css";\n',
      packageRoot,
      ['rounded-xs', 'rounded-md', 'rounded-lg', 'rounded-xl', 'rounded-3xl'],
    );
    const rules = parseRules(css).filter((rule) => rule.selector.startsWith('.rounded-'));
    expect(rules.length).toBe(5);
    for (const rule of rules) {
      for (const declaration of rule.declarations) {
        expect(declaration).toMatch(/--g-radius-(control|surface)/);
      }
    }
  });
});

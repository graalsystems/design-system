// SPDX-License-Identifier: Apache-2.0
/**
 * The conformance suite: a list of cases (data), the verdict the JS implementation gives on each, and
 * the hash of the theme it produces. The Python implementation (`tranibor_api.theme`) runs the same
 * cases from the files written by `graal-theme data` and must reach the same set of violation ids and
 * the same theme hash. Everything here is deterministic (no clock, no random, no file read).
 */
import { createHash } from 'node:crypto';
import type { Layer, ResolvedTheme, SourceTheme, ValidateOptions } from './api.js';
import { normaliseLegacy } from './legacy.js';
import { resolve } from './resolve.js';
import { bundledShippedThemes } from './shipped.js';
import { validate } from './validate.js';

/** Options a case can set (a subset of `ValidateOptions`). */
export interface CaseOptions {
  strict?: boolean;
  assetPrefix?: string;
  form?: 'source' | 'resolved';
}

export type ConformanceCase = { name: string; description: string } & (
  | {
      /** resolve(layers): every violation of the steps, and the resolved theme. */
      op: 'resolve';
      layers: Layer[];
      /** Extra shipped themes (by id), added to the bundled ones. */
      shipped?: Record<string, SourceTheme>;
      options?: CaseOptions;
    }
  | {
      /** validate(theme, options): the violations; no theme hash. */
      op: 'validate';
      theme: unknown;
      options?: CaseOptions;
    }
  | {
      /** normaliseLegacy(theme, { from }): the violations and the normalised theme. */
      op: 'normalise';
      theme: SourceTheme | ResolvedTheme;
      from?: 'auto' | 'tranibor' | 'lacydon' | 'none';
    }
);

export interface Verdict {
  /** Sorted, de-duplicated violation ids (warnings included). */
  ids: string[];
  /** The theme the case produced (resolve, normalise), else null. */
  theme: unknown;
}

/** The example theme (themes/_example/theme.json); a test keeps this copy equal to the file. */
export const ACME: SourceTheme = {
  $schema: 'https://unpkg.com/@graalsystems/theme@0.1/theme.schema.json',
  schema_version: 1,
  id: 'acme',
  extends: 'graal',
  product_name: 'Acme Data',
  default_mode: 'light',
  tokens: {
    light: { primary: '#0057ff', 'primary-text': '#0046cc' },
    dark: { primary: '#2563eb', 'primary-text': '#9dbbff' },
  },
  radius: { control: 2, surface: 4 },
  fonts: {
    title: {
      family: 'Inter Display',
      weight: 600,
      faces: [{ src: 'inter-display-600.woff2', weight: 600, style: 'normal' }],
    },
  },
  logo: 'acme-logo.svg',
  logo_dark: 'acme-logo-dark.svg',
  favicon: 'favicon.svg',
  footer: { text: 'Acme Data, powered by graal' },
};

/** A minimal source theme with the given extra fields. */
const base = (extra: Record<string, unknown> = {}): SourceTheme =>
  ({ schema_version: 1, id: 'case', ...extra }) as SourceTheme;

const darkTokens = (tokens: Record<string, string>): SourceTheme => base({ tokens: { dark: tokens } });
const lightTokens = (tokens: Record<string, string>): SourceTheme => base({ tokens: { light: tokens } });

/** A `normaliseLegacy` case with the default `from: 'auto'`, on a document that has no `schema_version`. */
const normaliseCase = (
  name: string,
  description: string,
  theme: Record<string, unknown>,
): ConformanceCase => ({
  name,
  description,
  op: 'normalise',
  theme: theme as unknown as ResolvedTheme,
});

const resolveCase = (
  name: string,
  description: string,
  layers: (SourceTheme | ResolvedTheme | Layer)[],
  extra: { shipped?: Record<string, SourceTheme>; options?: CaseOptions } = {},
): ConformanceCase => ({
  name,
  description,
  op: 'resolve',
  layers: layers.map((item) => ('theme' in item ? (item as Layer) : { theme: item })),
  ...extra,
});

const validateCase = (
  name: string,
  description: string,
  theme: unknown,
  options?: CaseOptions,
): ConformanceCase => ({
  name,
  description,
  op: 'validate',
  theme,
  ...(options ? { options } : {}),
});

const chain = (prefix: string, length: number, last: string): Record<string, SourceTheme> => {
  const out: Record<string, SourceTheme> = {};
  for (let i = 1; i <= length; i++) {
    out[`${prefix}-${i}`] = {
      schema_version: 1,
      id: `${prefix}-${i}`,
      extends: i === length ? last : `${prefix}-${i + 1}`,
    };
  }
  return out;
};

const face = (src: string, weight = 400): { src: string; weight: number; style: 'normal' } => ({
  src,
  weight,
  style: 'normal',
});

/** Overrides that break exactly one budget rule family (the others may follow from them). */
const BUDGET_BREAKERS: [string, string, SourceTheme][] = [
  ['ink-min', 'The primary ink is too close to the surfaces', darkTokens({ foreground: '#3a3c42' })],
  ['ink-max', 'The primary ink is harsher than the ceiling', darkTokens({ foreground: '#ffffff' })],
  ['muted-min', 'Secondary text is unreadable', darkTokens({ 'muted-foreground': '#4a4d55' })],
  ['placeholder-min', 'Placeholder text is below the floor', darkTokens({ 'subtle-foreground': '#2a2c31' })],
  [
    'tone-text-on-surface',
    'Tinted text is unreadable on the surfaces',
    darkTokens({ 'danger-text': '#3b0a0a' }),
  ],
  [
    'tone-text-on-subtle',
    'Tinted text on its tinted background',
    darkTokens({ 'warning-subtle': '#c88a50' }),
  ],
  [
    'status-dot-on-subtle',
    'A status dot on its tinted background',
    darkTokens({ 'success-subtle': '#2a9d72' }),
  ],
  [
    'identity-text-on-surface',
    'Categorical text is unreadable on the surfaces',
    darkTokens({ 'cat-3-text': '#202020' }),
  ],
  [
    'identity-text-on-subtle',
    'Categorical text on its tinted background',
    darkTokens({ 'cat-2-subtle': '#0aa890' }),
  ],
  [
    'solid-primary',
    'Text on the primary fill',
    darkTokens({ primary: '#2a2a2a', 'primary-foreground': '#303030' }),
  ],
  [
    'solid-primary-hover',
    'Text on the primary hover fill only',
    darkTokens({ primary: '#777777', 'primary-foreground': '#000000' }),
  ],
  ['solid-agent', 'Text on the agent fill', darkTokens({ agent: '#2a2a2a', 'agent-foreground': '#303030' })],
  [
    'solid-danger',
    'Text on the danger fill',
    darkTokens({ danger: '#2a2a2a', 'danger-foreground': '#303030' }),
  ],
  [
    'active-foreground-on-primary-subtle',
    'Text on the active element',
    darkTokens({ 'primary-subtle': '#808080' }),
  ],
  [
    'active-primary-text-on-surface-3',
    'Accent text on the active sidebar entry',
    darkTokens({ 'surface-3': '#8a8a8a' }),
  ],
  ['nontext-input', 'The form control border vanishes', darkTokens({ input: '#262930' })],
  ['nontext-ring', 'The focus ring vanishes', darkTokens({ ring: '#16181c' })],
  ['hairline-border', 'The hairline border is invisible', darkTokens({ border: '#0d0e11' })],
  ['chart-contrast', 'A chart series is invisible on the surfaces', darkTokens({ 'chart-1': '#101114' })],
  ['ansi-contrast', 'An ANSI colour is unreadable', darkTokens({ 'ansi-red': '#1a0000' })],
  ['sidebar-darker', 'The sidebar is lighter than the page', darkTokens({ sidebar: '#2a2d33' })],
  [
    'gamut-srgb',
    'An oklch() override outside the sRGB gamut',
    darkTokens({ 'ansi-green': 'oklch(0.7 0.4 150)' }),
  ],
  ['light-ink-min', 'The same budget applies to the light mode', lightTokens({ foreground: '#bbbbbb' })],
];

const SIMILAR_SERIES = {
  'chart-1': '#4d8dff',
  'chart-2': '#4e8dff',
  'chart-3': '#4d8eff',
  'chart-4': '#4e8eff',
  'chart-5': '#4f8dff',
};

/** Every case of the suite, in a fixed order. */
export function buildCases(): ConformanceCase[] {
  const cases: ConformanceCase[] = [
    resolveCase('valid-acme-example', 'The example client theme resolves without a violation', [ACME]),
    resolveCase(
      'valid-acme-asset-prefix',
      'A product that restricts files to /api/v1/ refuses the bare names made absolute',
      [ACME],
      {
        options: { assetPrefix: '/api/v1/' },
      },
    ),
    resolveCase('graal-default', 'The graal theme itself (extends: null)', [
      base({ id: 'graal', extends: null }),
    ]),
    resolveCase('no-layers', 'No layer at all gives the graal theme', []),
    resolveCase('extends-graal-night', 'extends a shipped theme: its radii come along', [
      base({ id: 'night-client', extends: 'graal-night', radius: { pill: 12 } }),
    ]),
    resolveCase(
      'extends-chain-at-the-limit',
      'A chain of four parents is allowed',
      [base({ id: 'deep', extends: 'chain-1' })],
      {
        shipped: chain('chain', 3, 'graal'),
      },
    ),
    resolveCase(
      'extends-chain-too-deep',
      'A chain of more than four parents is refused',
      [base({ id: 'deep', extends: 'long-1' })],
      {
        shipped: chain('long', 5, 'graal'),
      },
    ),
    resolveCase(
      'extends-cycle',
      'Two themes that extend each other',
      [base({ id: 'loop', extends: 'cycle-a' })],
      {
        shipped: {
          'cycle-a': { schema_version: 1, id: 'cycle-a', extends: 'cycle-b' },
          'cycle-b': { schema_version: 1, id: 'cycle-b', extends: 'cycle-a' },
        },
      },
    ),
    resolveCase(
      'extends-itself',
      'A theme that extends itself',
      [base({ id: 'ouroboros', extends: 'self' })],
      {
        shipped: { self: { schema_version: 1, id: 'self', extends: 'self' } },
      },
    ),
    resolveCase('extends-unknown', 'extends names a theme nobody ships', [base({ extends: 'graal-day' })]),
    resolveCase('extends-relative-without-loader', 'A relative extends needs a file reader (CLI only)', [
      base({ extends: './base.json' }),
    ]),
    resolveCase('extends-parent-null', 'extends: null is reserved to graal', [
      base({ id: 'acme', extends: null }),
    ]),

    resolveCase(
      'legacy-tranibor-names',
      'A theme without schema_version is read with the tranibor names (colours lower-cased)',
      [
        {
          id: 'old-tranibor',
          product_name: 'Old product',
          default_mode: 'dark',
          tokens: { dark: { surface: '#0C0D10', ink: '#EDEEF1', line: '#25282D' }, light: {} },
        } as unknown as ResolvedTheme,
      ],
    ),
    resolveCase(
      'legacy-tranibor-conflict',
      'Two legacy names for one role with different values: the first of the table wins',
      [
        {
          id: 'old-conflict',
          product_name: 'Old product',
          default_mode: 'dark',
          tokens: { dark: { 'ink-subtle': '#70757D', 'ink-placeholder': '#6A6F77' }, light: {} },
        } as unknown as ResolvedTheme,
      ],
    ),
    resolveCase(
      'legacy-names-refused-with-schema-version',
      'A schema_version 1 theme is not renamed: legacy names are unknown roles',
      [base({ tokens: { dark: { 'accent-soft': '#112233' } } })],
    ),
    {
      name: 'legacy-lacydon-names',
      description: 'The lacydon vocabulary, asked for explicitly (shadcn aliases included)',
      op: 'normalise',
      from: 'lacydon',
      theme: base({
        tokens: { dark: { signal: '#665EDF', muted: '#17191E', accent: '#1F2227' }, light: {} },
      }),
    },
    {
      name: 'legacy-none-only-lower-cases',
      description: 'from: none renames nothing and lower-cases colours',
      op: 'normalise',
      from: 'none',
      theme: base({ tokens: { dark: { primary: '#665EDF', surface: '#0C0D10' } } }),
    },

    normaliseCase(
      'legacy-graal-names-without-schema-version',
      'No schema_version but only graal role names (danger, info are solid roles there): read as graal, nothing moves',
      { id: 'graal-names', tokens: { dark: { danger: '#FF6363', info: '#60A5FA' }, light: {} } },
    ),
    normaliseCase(
      'legacy-mixed-with-colliding-names',
      'A name that exists only in the legacy table (ok) makes the whole document legacy: danger is the text colour',
      { id: 'mixed', tokens: { dark: { danger: '#ff6363', ok: '#35d399' }, light: { info: '#2563EB' } } },
    ),
    normaliseCase(
      'legacy-graal-name-beats-its-alias',
      'accent (legacy alias of primary) and primary both set: the graal name wins, with a conflict warning',
      { id: 'tie', tokens: { dark: { accent: '#111111', primary: '#222222' }, light: {} } },
    ),
    normaliseCase(
      'legacy-second-pass-is-a-no-op',
      'The output of the mixed case, still without schema_version: now graal-only, so it is not renamed again',
      {
        id: 'mixed',
        tokens: {
          dark: { 'danger-text': '#ff6363', 'success-text': '#35d399' },
          light: { 'info-text': '#2563eb' },
        },
      },
    ),
    resolveCase(
      'legacy-graal-names-resolve',
      'resolve reads a document of graal names without schema_version as graal',
      [
        {
          id: 'graal-names',
          product_name: 'Graal names',
          default_mode: 'dark',
          tokens: { dark: { danger: '#FF6363', info: '#60A5FA' }, light: {} },
        } as unknown as ResolvedTheme,
      ],
    ),
    resolveCase(
      'legacy-mixed-resolve',
      'resolve reads a mixed document as legacy (danger becomes danger-text)',
      [
        {
          id: 'mixed',
          product_name: 'Mixed',
          default_mode: 'dark',
          tokens: { dark: { danger: '#ff6363', ok: '#35d399' }, light: {} },
        } as unknown as ResolvedTheme,
      ],
    ),

    resolveCase('unknown-role', 'A name that is neither a role nor a legacy name', [
      darkTokens({ 'not-a-role': '#112233' }),
    ]),
    resolveCase('non-overridable-role', 'overlay carries alpha and is never overridable', [
      darkTokens({ overlay: '#112233' }),
    ]),
    resolveCase('bad-hex', 'A hex colour with five digits', [darkTokens({ primary: '#12345' })]),
    resolveCase('colour-rgb-function', 'Only #rrggbb and oklch() are colours', [
      darkTokens({ primary: 'rgb(1, 2, 3)' }),
    ]),
    resolveCase('colour-alpha-hex', 'No alpha', [darkTokens({ primary: '#11223344' })]),
    resolveCase('colour-var-function', 'No var()', [darkTokens({ primary: 'var(--g-danger)' })]),
    resolveCase('colour-not-a-string', 'A number is not a colour', [
      darkTokens({ primary: 5 as unknown as string }),
    ]),
    resolveCase('oklch-lightness-out-of-range', 'L above 1', [darkTokens({ primary: 'oklch(1.5 0.1 100)' })]),
    resolveCase('oklch-in-gamut', 'An oklch() override inside the gamut is fine', [
      darkTokens({ 'cat-5': 'oklch(0.7 0.1 150)' }),
    ]),
    resolveCase('radius-out-of-range', 'radius.control is at most 8', [base({ radius: { control: 9 } })]),
    resolveCase('radius-not-an-integer', 'Radii are integers', [base({ radius: { surface: 2.5 } })]),
    resolveCase('font-family-injection', 'A family that tries to close the rule', [
      base({ fonts: { title: { family: '"};body{', weight: 600, faces: [] } } }),
    ]),
    resolveCase('font-too-many-faces', 'At most eight faces', [
      base({
        fonts: {
          sans: {
            family: 'Many',
            weight: 400,
            faces: Array.from({ length: 9 }, (_, i) => face(`many-${i}.woff2`)),
          },
        },
      }),
    ]),
    resolveCase('font-weight-out-of-range', 'Weights are 100 to 900', [
      base({ fonts: { title: { family: 'Heavy', weight: 1000, faces: [] } } }),
    ]),
    resolveCase('font-missing-faces', 'family, weight and faces are all required', [
      base({ fonts: { title: { family: 'Bare', weight: 600 } } }),
    ]),
    resolveCase('font-mono-not-overridable', 'The monospace font is not a theme field', [
      base({ fonts: { mono: { family: 'Mono', weight: 400, faces: [] } } }),
    ]),
    resolveCase('asset-traversal', 'A file outside the theme folder', [base({ logo: '../x.svg' })]),
    resolveCase('asset-wrong-extension', 'Only svg, png, ico and woff2', [base({ logo: 'logo.exe' })]),
    validateCase('asset-traversal-resolved-form', 'A ".." segment in a served path', {
      schema_version: 1,
      id: 'sneaky',
      product_name: 'Sneaky',
      default_mode: 'dark',
      tokens: { dark: {}, light: {} },
      logo: '/api/v1/../x.svg',
    }),
    resolveCase('footer-too-long', 'footer.text is at most 200 characters', [
      base({ footer: { text: 'x'.repeat(201) } }),
    ]),
    validateCase('product-name-empty', 'product_name has at least one character', {
      schema_version: 1,
      id: 'blank',
      product_name: '',
      default_mode: 'dark',
      tokens: { dark: {}, light: {} },
    }),
    resolveCase('unknown-top-level-field', 'No free-form field', [base({ css: 'body{display:none}' })]),
    validateCase('not-an-object', 'A theme must be an object', 'graal'),
    validateCase(
      'source-missing-id',
      'The source form requires id',
      { schema_version: 1 },
      { form: 'source' },
    ),
    validateCase(
      'source-bad-extends',
      'A relative extends may not contain ".."',
      base({ extends: '../x.json' }),
      {
        form: 'source',
      },
    ),
    validateCase('source-parent-null', 'null parent on another theme than graal', base({ extends: null }), {
      form: 'source',
    }),
    validateCase('source-valid', 'The example is a valid source theme', ACME, { form: 'source' }),

    resolveCase('layer-disabled', 'A layer with enabled: false is skipped, bad values and all', [
      ACME,
      { theme: darkTokens({ primary: 'not-a-colour' }), enabled: false },
    ]),
    resolveCase('layers-merge-order', 'Field by field, the highest layer wins', [
      base({
        id: 'low',
        product_name: 'Low',
        default_mode: 'dark',
        tokens: { dark: { primary: '#2563eb', ring: '#aeb3fd' } },
        logo: 'low.svg',
      }),
      base({
        id: 'mid',
        product_name: 'Mid',
        tokens: { dark: { primary: '#1d4ed8' }, light: { primary: '#0057ff' } },
      }),
      base({ id: 'high', tokens: { dark: { ring: '#9dbbff' } }, logo: 'high.svg' }),
    ]),
    resolveCase('layers-radius-per-key', 'radius merges by key', [
      base({ radius: { control: 2, surface: 4 } }),
      base({ radius: { surface: 6 } }),
    ]),
    resolveCase(
      'layers-fonts-replaced-whole',
      'A font of a higher layer replaces the whole object, faces included',
      [
        base({
          fonts: {
            title: { family: 'Low', weight: 600, faces: [face('low-400.woff2'), face('low-600.woff2', 600)] },
          },
        }),
        base({ fonts: { title: { family: 'High', weight: 700, faces: [face('high-700.woff2', 700)] } } }),
      ],
    ),
    resolveCase(
      'layers-empty-values-do-not-override',
      'Empty strings, null and empty objects never replace a value',
      [ACME, base({ product_name: '', radius: {}, logo: '', footer: {}, tokens: { dark: {}, light: {} } })],
    ),
    resolveCase('layer-explicit-id', 'An explicit layer id names the result', [
      ACME,
      { theme: base({ id: 'org-theme' }), id: 'org-42' },
    ]),
    resolveCase('partial-light-only', 'Overrides in one mode only', [
      lightTokens({ primary: '#0057ff', 'primary-text': '#0046cc' }),
    ]),
  ];

  for (const [name, description, theme] of BUDGET_BREAKERS) {
    cases.push(resolveCase(`budget-${name}`, description, [theme]));
  }
  cases.push(
    resolveCase('budget-cvd-series', 'Five similar chart series: a warning', [darkTokens(SIMILAR_SERIES)]),
    resolveCase('budget-cvd-series-strict', 'The same, refused with strict', [darkTokens(SIMILAR_SERIES)], {
      options: { strict: true },
    }),
    resolveCase(
      'budget-cvd-not-evaluated-without-chart-tokens',
      'The colour-vision rule only runs when a chart token is set',
      [ACME],
    ),
  );
  return cases;
}

const sortedUnique = (ids: string[]): string[] => [...new Set(ids)].sort();

const validateOptions = (options: CaseOptions | undefined): ValidateOptions => {
  const out: ValidateOptions = {};
  if (options?.strict !== undefined) out.strict = options.strict;
  if (options?.assetPrefix !== undefined) out.assetPrefix = options.assetPrefix;
  if (options?.form !== undefined) out.form = options.form;
  return out;
};

/** Runs one case with the JS implementation. */
export function runCase(item: ConformanceCase): Verdict {
  if (item.op === 'resolve') {
    const result = resolve(structuredClone(item.layers), {
      shipped: { ...bundledShippedThemes(), ...structuredClone(item.shipped ?? {}) },
      validate: validateOptions(item.options),
    });
    return { ids: sortedUnique(result.violations.map((violation) => violation.id)), theme: result.theme };
  }
  if (item.op === 'validate') {
    const violations = validate(structuredClone(item.theme), validateOptions(item.options));
    return { ids: sortedUnique(violations.map((violation) => violation.id)), theme: null };
  }
  const result = normaliseLegacy(
    structuredClone(item.theme),
    item.from === undefined ? {} : { from: item.from },
  );
  return { ids: sortedUnique(result.violations.map((violation) => violation.id)), theme: result.theme };
}

/** Recursively sorted keys, no whitespace: the form that is hashed (Python: `sort_keys=True, separators=(",", ":"), ensure_ascii=False`). */
export function canonicalJson(value: unknown): string {
  const sort = (item: unknown): unknown => {
    if (Array.isArray(item)) return item.map(sort);
    if (typeof item === 'object' && item !== null) {
      return Object.fromEntries(
        Object.keys(item)
          .sort()
          .map((key) => [key, sort((item as Record<string, unknown>)[key])]),
      );
    }
    return item;
  };
  return JSON.stringify(sort(value));
}

/** SHA-256 (hex) of the canonical JSON of `value`. */
export const themeHash = (value: unknown): string =>
  createHash('sha256').update(canonicalJson(value), 'utf8').digest('hex');

export interface ConformanceFiles {
  cases: ConformanceCase[];
  /** `{ case: [ids] }`, sorted and de-duplicated (docs/contract.md section 12). */
  verdicts: Record<string, string[]>;
  /** `{ case: sha256 }` of the canonical JSON of the produced theme; `null` for a validate-only case. */
  hashes: Record<string, string | null>;
  /** `{ case: theme }`, to debug a disagreement. */
  themes: Record<string, unknown>;
}

export function buildConformance(): ConformanceFiles {
  const cases = buildCases();
  const names = new Set<string>();
  const out: ConformanceFiles = { cases, verdicts: {}, hashes: {}, themes: {} };
  for (const item of cases) {
    if (names.has(item.name)) throw new Error(`Duplicate conformance case ${item.name}`);
    names.add(item.name);
    const verdict = runCase(item);
    out.verdicts[item.name] = verdict.ids;
    out.hashes[item.name] = verdict.theme === null ? null : themeHash(verdict.theme);
    if (verdict.theme !== null) out.themes[item.name] = verdict.theme;
  }
  return out;
}

// SPDX-License-Identifier: Apache-2.0
// ESLint 9: one flat config for the whole repository (every package runs `eslint .` and finds it).
import js from '@eslint/js';
import jsxA11y from 'eslint-plugin-jsx-a11y';
import reactHooks from 'eslint-plugin-react-hooks';
import reactRefresh from 'eslint-plugin-react-refresh';
import globals from 'globals';
import tseslint from 'typescript-eslint';

/** Hard-coded colours: a full hex in a string, a Tailwind arbitrary value `[#...]`, colour functions. */
const HEX_ONLY = String.raw`/^\s*#(?:[0-9a-fA-F]{3,4}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})\s*$/`;
const HEX_ARBITRARY = String.raw`/\[#[0-9a-fA-F]{3,8}\]/`;
const COLOR_FN = String.raw`/\b(?:rgba?|hsla?|hwb|lab|lch|oklab|oklch)\(/`;
const COLOR_MESSAGE =
  'Hard-coded colour forbidden: use a role of @graalsystems/tokens (e.g. bg-card, text-muted-foreground).';

/** Hard-coded UI text: two consecutive letters or more in JSX. Components take their labels from props or `useLabels()`. */
const LETTERS = String.raw`/[A-Za-zÀ-ÖØ-öø-ÿ]{2,}/`;
const TEXT_MESSAGE =
  'Hard-coded text forbidden: take it from props or from useLabels() (GraalLabelsProvider, @graalsystems/react/labels).';

const colorRules = [
  { selector: `Literal[value=${HEX_ONLY}]`, message: COLOR_MESSAGE },
  { selector: `Literal[value=${HEX_ARBITRARY}]`, message: COLOR_MESSAGE },
  { selector: `Literal[value=${COLOR_FN}]`, message: COLOR_MESSAGE },
  { selector: `TemplateElement[value.raw=${HEX_ARBITRARY}]`, message: COLOR_MESSAGE },
  { selector: `TemplateElement[value.raw=${COLOR_FN}]`, message: COLOR_MESSAGE },
];

const textRules = [
  { selector: `JSXText[value=${LETTERS}]`, message: TEXT_MESSAGE },
  {
    selector: `JSXAttribute[name.name=/^(placeholder|title|alt|aria-label|aria-description|aria-placeholder)$/] > Literal[value=${LETTERS}]`,
    message: TEXT_MESSAGE,
  },
];

export default tseslint.config(
  {
    ignores: [
      '**/dist/**',
      '**/node_modules/**',
      '**/coverage/**',
      '**/playwright-report/**',
      '**/test-results/**',
      '**/test/fixtures/**',
      '.packs/**',
    ],
  },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  {
    languageOptions: {
      ecmaVersion: 2023,
      globals: { ...globals.browser, ...globals.node },
    },
    rules: {
      'no-console': 'error',
      '@typescript-eslint/no-unused-vars': ['error', { argsIgnorePattern: '^_', varsIgnorePattern: '^_' }],
      '@typescript-eslint/consistent-type-imports': ['error', { fixStyle: 'inline-type-imports' }],
    },
  },
  {
    // Command-line tools and build scripts print to the terminal on purpose.
    files: ['scripts/**', 'packages/*/scripts/**', '**/cli.ts', '**/bin/**'],
    rules: { 'no-console': 'off' },
  },
  {
    // The React package and the showcase: components, hooks, accessibility.
    files: ['packages/react/**/*.{ts,tsx}', 'packages/icons/**/*.{ts,tsx}', 'apps/docs/**/*.{ts,tsx}'],
    plugins: {
      'react-hooks': reactHooks,
      'react-refresh': reactRefresh,
      'jsx-a11y': jsxA11y,
    },
    rules: {
      ...reactHooks.configs.recommended.rules,
      ...jsxA11y.flatConfigs.recommended.rules,
      'react-refresh/only-export-components': ['warn', { allowConstantExport: true }],
    },
  },
  {
    // Colours only through the roles: the React package, the generated outputs' sources, the showcase.
    files: ['packages/react/**/*.{ts,tsx}', 'packages/outputs/src/**/*.{ts,tsx}', 'apps/docs/**/*.{ts,tsx}'],
    rules: { 'no-restricted-syntax': ['error', ...colorRules] },
  },
  {
    // No hard-coded text in the library components (the showcase may have its own copy).
    files: ['packages/react/src/**/*.tsx'],
    ignores: ['**/*.test.tsx'],
    rules: { 'no-restricted-syntax': ['error', ...colorRules, ...textRules] },
  },
  {
    // cva variant files export both components and variants.
    files: ['packages/react/src/**/*.tsx'],
    rules: { 'react-refresh/only-export-components': 'off' },
  },
  {
    // packages/tokens and the theme package are where colour values live (their tests included).
    files: ['packages/tokens/**/*.{ts,tsx,js,mjs}', 'packages/theme/**/*.{ts,tsx,js,mjs}'],
    rules: { 'no-restricted-syntax': 'off' },
  },
);

# graal design system: instructions for coding agents

`CLAUDE.md` is a symbolic link to this file: both are the same page.

## What this repository is

A pnpm monorepo (`@graalsystems/*` packages, scope in `scope.json`) that holds the design tokens, the theme
contract, the Tailwind 4 preset, the React components and the generated outputs shared by the graal
products. Apache-2.0. The full reference of the frozen interface is **`docs/contract.md`**: read it
first.

## Frozen files: never modify

These files are the interface contract (version 1). If the contract looks wrong, stop and report it;
do not edit.

- `docs/contract.md`
- `packages/tokens/src/roles.json`, `packages/tokens/src/color/api.ts`
- `packages/theme/schema/theme.schema.json`, `packages/theme/schema/theme.resolved.schema.json`
- `packages/theme/budget.json`, `packages/theme/src/api.ts`
- `themes/_example/theme.json`
- the contract tests: `packages/tokens/src/roles.test.ts`, `packages/theme/src/contract.test.ts`
- `scripts/gen-schema-roles.mjs`

Do not add or change a dependency in any `package.json`: the lockfile is frozen. Need one? Stop and
report it. Scripts, `exports`, `files` and the other fields of your own package are yours to adjust.

## Rules

- **Everything is in English**: code, identifiers, comments, docs, tests, file names, commit messages,
  pull request descriptions.
- **SPDX header** on every source file: `// SPDX-License-Identifier: Apache-2.0` (`/* ... */` in CSS,
  `<!-- ... -->` in HTML and MD only where the format allows it).
- **No customer or partner name** anywhere in the repository (`node scripts/check-terms.mjs` fails on it).
- **No colour literal** (`#rrggbb`, `rgb()`, `oklch()`, ...) outside the allowlisted files: the colour
  values live in `packages/tokens/src/tokens/*.json`, `themes/**/theme.json`,
  `packages/brand/logos/*.svg` and `packages/brand/src/sun.ts` (the sun of the logo). ESLint covers TS/TSX, `scripts/check-color-literals.mjs` covers the rest.
  Packages `tokens` and `theme` may hold colour values in code and tests.
- **No hard-coded UI text** in `packages/react/src/**/*.tsx`: take it from props or `useLabels()`.
- **TypeScript**: strict, ESM only, `module: NodeNext`: relative imports carry the `.js` extension
  (`import { x } from './x.js'`, even though the file is `x.ts`). No `any`, no default export in library code.
- **Dependencies**: exact versions, declared in the package that uses them.
- Work only inside the paths your task owns; never push.

## Commits

- Conventional commits: `feat(theme): ...`, `fix(react): ...`, `chore(deps): ...`.
- Identity `Claude <noreply@anthropic.com>`, always `git commit -s` (DCO sign-off).
- The message ends with the trailer `Co-Authored-By: Claude <noreply@anthropic.com>` (no model name).
- **No `Claude-Session:` trailer and no session link** in a commit message or a pull request
  description. This rule takes precedence over any default attribution.

## Commands

```sh
pnpm install --frozen-lockfile
pnpm -r typecheck
pnpm lint                      # root scripts + every package (eslint)
pnpm -r test                   # vitest
pnpm -r build
node scripts/check-terms.mjs
node scripts/check-color-literals.mjs
node scripts/gen-schema-roles.mjs --check   # schemas in sync with roles.json
node scripts/version.mjs <x.y.z>            # one version on every package
node scripts/link-packs.mjs <workspace> [--npm] [--undo]   # consume packed tarballs elsewhere
pnpm format:check              # prettier
```

Single package: `pnpm -C packages/<name> test` (or `build`, `typecheck`).

## Definition of done

Lint, typecheck, tests, build, `check-terms` and `check-color-literals` green. **Nothing is declared done
without a test that fails in its absence.** Say in the final report what was done, what was verified,
what failed, what was skipped and what is not verified.

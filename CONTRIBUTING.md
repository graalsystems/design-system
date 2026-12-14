# Contributing to the graal design system

Issues and pull requests are welcome. Everything in this repository is written in **English**:
code, comments, documentation, commit messages and pull request descriptions.

## Developer Certificate of Origin

Every commit must be signed off. A `Signed-off-by:` line certifies the
[Developer Certificate of Origin](DCO): that you wrote the change, or have the right to submit it under
the project's license.

```sh
git commit -s
```

There is no CLA. What you contribute is licensed under Apache 2.0, the license of the project
(inbound = outbound).

## Set up

Node >= 24.21.0 and pnpm 12.4.2 (`packageManager` in `package.json`).

```sh
pnpm install --frozen-lockfile
pnpm lint && pnpm typecheck && pnpm test && pnpm build
node scripts/check-terms.mjs
node scripts/check-color-literals.mjs
```

## Rules a pull request must keep

1. **The contract is frozen.** `docs/contract.md`, `packages/tokens/src/roles.json`,
   `packages/tokens/src/color/api.ts`, `packages/theme/schema/*.json`, `packages/theme/budget.json` and
   `packages/theme/src/api.ts` change only in a dedicated `contract-change` pull request.
2. **No colour literal** outside the allowlisted files (`scripts/check-color-literals.mjs`): components
   use roles, never `#rrggbb` or `oklch(...)`.
3. **No hard-coded UI text** in components: labels come from props or `useLabels()`.
4. **No customer or partner name** in the repository (`scripts/check-terms.mjs`).
5. **Every source file starts with an SPDX header** (`SPDX-License-Identifier: Apache-2.0`).
6. **Dependencies are pinned exactly** (no `^`, no `~`) and declared in the package that uses them.
7. **Tests come with the change**: nothing is done without a test that fails in its absence.

## Commits

Conventional commits (`feat(theme): ...`, `fix(react): ...`, `contract(schema): ...`), each with a
`Signed-off-by:` line. One change = one pull request = one squash.

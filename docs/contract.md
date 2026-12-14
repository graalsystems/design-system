# graal theme contract, version 1

This page is the self-contained reference of the interface that every package of the design system
implements. It is **frozen**: do not edit it, nor the files listed in section 1. If something here looks
wrong, stop and report it (a `contract-change` pull request is the only way to change it). Amended on
2026-12-13, still version 1: see section 15.

Contents: 1 Frozen files, 2 CSS conventions, 3 Roles, 4 Colour API, 5 Derivation formulas, 6 Theme
schemas, 7 `resolve`, 8 Violations, 9 Budget, 10 `toCss`, 11 CLI, 12 Generated data files, 13 Python
parity, 14 Choices made where the plan was silent, 15 Amendments.

## 1. What is frozen

| File                                                                       | Content                                                       |
| -------------------------------------------------------------------------- | ------------------------------------------------------------- |
| `docs/contract.md`                                                         | this page                                                     |
| `packages/tokens/src/roles.json`                                           | the roles, their derivations and legacy names                 |
| `packages/tokens/src/color/api.ts`                                         | colour API signatures                                         |
| `packages/theme/schema/theme.schema.json`, `theme.resolved.schema.json`    | the two theme schemas (JSON Schema 2020-12)                   |
| `packages/theme/budget.json`                                               | the contrast budget                                           |
| `packages/theme/src/api.ts`                                                | theme API types and signatures                                |
| `themes/_example/theme.json`                                               | the fictitious customer theme "acme", a fixture for everybody |
| `scripts/gen-schema-roles.mjs`                                             | keeps the role enum of the schemas equal to `roles.json`      |
| `packages/tokens/src/roles.test.ts`, `packages/theme/src/contract.test.ts` | contract tests                                                |

Rules for implementers: do not edit a frozen file; add no dependency (the lockfile is frozen); keep
relative imports with the `.js` extension (`module: NodeNext`); an implementation module must be
assignable to the signature in `api.ts` (`const _check: typeof api.resolve = resolve`). In `api.ts`
every body calls a private helper that throws `new Error("not implemented")`.

Packages: `@graalsystems/tokens` (roles, scales, colour science), `@graalsystems/theme` (schemas, validate, resolve,
toCss, budget, CLI), `@graalsystems/tailwind`, `@graalsystems/fonts`, `@graalsystems/brand`, `@graalsystems/react`, `@graalsystems/themes`
(shipped themes), `@graalsystems/outputs`, `@graalsystems/icons`, and the private `apps/docs`. All versions advance
together. The npm scope is written only in `scope.json`.

## 2. CSS conventions

- Every runtime variable is `--g-<role>`: `--g-background`, `--g-primary-subtle`, `--g-radius-control`,
  `--g-font-title`. It is the only runtime source. Tailwind utilities read `var(--g-*)`.
- `data-theme="<id>"` selects the brand, `data-mode="dark|light"` selects the mode. **Without
  `data-mode` the mode is dark.**
- `@graalsystems/tokens/tokens.css` declares `:root` (dark, with `color-scheme: dark`), `[data-mode="dark"]`
  (so that a dark island works inside a light page) and `[data-mode="light"]` (`color-scheme: light`).
  Every role is declared in each mode block; derived roles are `var()` / `color-mix()` expressions, so
  an override of `primary` recomputes `primary-subtle`, `ring`, and so on, on the element that carries
  the attribute.
- Tailwind variant: `@custom-variant dark (&:where([data-mode="dark"], [data-mode="dark"] *));`.
- Tailwind theme blocks that map roles to utilities use `@theme inline` (each utility resolves
  `var(--g-*)` on the element that carries it, so nested `data-mode` / `data-theme` work).
- Scales (not colours): `--g-radius-control` 6px, `--g-radius-surface` 8px, `--g-radius-pill` 9999px,
  `--g-font-sans`, `--g-font-mono`, `--g-font-title` (= sans), `--g-font-title-weight` 600. Radius
  utilities are multiplicative from control and surface (a theme with radii 0 cancels the whole scale).
  Text sizes (`2xs`, `table`, `control`, `body`, `caption`) and motion tokens (`--ease-out`, durations
  120/150/180 ms, `pulse-dot`) are fixed and not overridable.
- The CSS emitted by `toCss` always repeats derived roles inside each theme block (section 10).

## 3. Roles

`packages/tokens/src/roles.json` is the source of truth. Shape:

```jsonc
{
  "schema_version": 1,
  "families": [{ "id": "surface", "label": "Surfaces" }, ...],
  "roles": [{
    "name": "primary-subtle",          // CSS variable --g-primary-subtle; also the key in a theme's tokens
    "family": "accent",                // surface line text accent agent status identity series ansi elevation
    "overridable": true,               // may appear in theme.tokens
    "derived": true,                   // has a derivation in at least one mode
    "alpha": true,                     // only on non-overridable elevation roles (colour with alpha)
    "hue": "primary", "variant": "subtle",   // status, identity, accent and agent roles only
    "derivation": { "dark": { "mix": ["primary", "background"], "p": 0.2 }, "light": { ... } },
    "legacy": { "lacydon": ["primary-subtle", "signal-subtle"], "tranibor": ["accent-soft"] },
    "description": "..."
  }],
  "scales": [{ "name": "radius-control", "css": "--g-radius-control", "default": "6px", "overridable": true,
               "theme_field": "radius.control", "min": 0, "max": 8 }, ...],
  "legacy": { "lacydon": { "<old name>": "<role>" }, "tranibor": { "<old name>": "<role>" } }
}
```

- **106 colour roles: 101 overridable, 5 fixed** (`overlay`, `highlight`, `shadow`, `shadow-soft`,
  `scroll-hint`: they carry alpha and are never overridable). The 101 break down as: surfaces 6, lines
  3, text 3, accent 6, agent 5, statuses 25, identity hues 32, chart series 5, ANSI 16.
- Statuses: `success`, `info`, `warning`, `danger`, `scheduled` each as `<s>`, `<s>-text`, `<s>-subtle`,
  `<s>-line` (20), plus `danger-foreground`, plus `neutral`, `neutral-text`, `neutral-subtle`,
  `neutral-line` (all four derived). Identity hues: `cat-1` .. `cat-8` each as `cat-N`, `cat-N-text`,
  `cat-N-subtle`, `cat-N-line`. Charts: `chart-1` .. `chart-5`. ANSI: `ansi-<colour>` and
  `ansi-bright-<colour>` for black red green yellow blue magenta cyan white.
- `derivation` is per mode. A mode without a derivation entry has a literal colour in
  `defaults.json` (for instance `success-text` is `ref success` in dark and a darker literal in light).
  **Overriding a derived role replaces its formula by the literal for that mode.**
- `legacy.<source>` on a role lists every old name that maps to it, **in priority order** (the first
  wins when several are present with different values). The top-level `legacy` maps are the inverse
  index (old name to role) and are covered by a test. `legacy.lacydon` covers every `--color-*` name of
  lacydon's `tokens.css` (82, identity names included, and the shadcn aliases: `card`, `muted`,
  `accent`, `destructive`, `sidebar-*`, `signal*`). `legacy.tranibor` covers the 87 roles of tranibor's
  `theme_defaults.json`, plus the CSS-only `scroll-hint`. Names are without any prefix
  (`--color-`, `--tranibor-`).

The complete table (generated from `roles.json`; "literal" = no derivation in that mode):

| Role (`--g-<role>`)   | Family    | Overridable | Dark derivation                  | Light derivation                 | lacydon names (other than the same name)                                                                | tranibor names                |
| --------------------- | --------- | ----------- | -------------------------------- | -------------------------------- | ------------------------------------------------------------------------------------------------------- | ----------------------------- |
| `background`          | surface   | yes         |                                  |                                  |                                                                                                         | surface                       |
| `surface-1`           | surface   | yes         |                                  |                                  | card                                                                                                    | raised                        |
| `surface-2`           | surface   | yes         |                                  |                                  | muted, secondary                                                                                        | surface-muted, surface-sunken |
| `surface-3`           | surface   | yes         |                                  |                                  | accent, sidebar-accent                                                                                  |                               |
| `sidebar`             | surface   | yes         |                                  |                                  |                                                                                                         | sidebar                       |
| `popover`             | surface   | yes         | ref surface-2                    | ref surface-1                    |                                                                                                         |                               |
| `border`              | line      | yes         |                                  |                                  | sidebar-border                                                                                          | line                          |
| `input`               | line      | yes         |                                  |                                  |                                                                                                         | line-strong                   |
| `ring`                | line      | yes         | ref primary-text                 | ref primary                      | sidebar-ring                                                                                            | focus                         |
| `foreground`          | text      | yes         |                                  |                                  | accent-foreground, card-foreground, popover-foreground, secondary-foreground, sidebar-accent-foreground | ink                           |
| `muted-foreground`    | text      | yes         |                                  |                                  | sidebar-foreground                                                                                      | ink-muted                     |
| `subtle-foreground`   | text      | yes         |                                  |                                  |                                                                                                         | ink-subtle, ink-placeholder   |
| `primary`             | accent    | yes         |                                  |                                  | sidebar-primary, signal                                                                                 | accent, inverse               |
| `primary-foreground`  | accent    | yes         |                                  |                                  | sidebar-primary-foreground, signal-foreground                                                           | accent-ink, inverse-ink       |
| `primary-text`        | accent    | yes         |                                  |                                  | signal-text                                                                                             | accent-strong                 |
| `primary-subtle`      | accent    | yes         | mix primary / background 20%     | mix primary / background 10%     | signal-subtle                                                                                           | accent-soft                   |
| `primary-line`        | accent    | yes         | mix primary / background 40%     | mix primary / background 40%     |                                                                                                         | accent-line                   |
| `primary-hover`       | accent    | yes         | mix primary / #000 85%           | mix primary / #000 85%           |                                                                                                         | accent-hover, inverse-hover   |
| `agent`               | agent     | yes         |                                  |                                  |                                                                                                         | agent-solid                   |
| `agent-foreground`    | agent     | yes         | ref background                   | literal                          |                                                                                                         |                               |
| `agent-text`          | agent     | yes         | ref agent                        | ref agent                        |                                                                                                         | agent-ink                     |
| `agent-subtle`        | agent     | yes         | mix agent / background 14%       | mix agent / background 14%       |                                                                                                         | agent-soft                    |
| `agent-line`          | agent     | yes         | mix agent / background 35%       | mix agent / background 35%       |                                                                                                         | agent-line                    |
| `success`             | status    | yes         |                                  |                                  |                                                                                                         | succeeded-solid               |
| `success-text`        | status    | yes         | ref success                      | literal                          |                                                                                                         | ok, succeeded-ink             |
| `success-subtle`      | status    | yes         | mix success / background 14%     | mix success / background 14%     |                                                                                                         | succeeded-soft                |
| `success-line`        | status    | yes         | mix success / background 35%     | mix success / background 35%     |                                                                                                         | succeeded-line                |
| `info`                | status    | yes         |                                  |                                  |                                                                                                         | running-solid                 |
| `info-text`           | status    | yes         | ref info                         | ref info                         |                                                                                                         | info, running-ink             |
| `info-subtle`         | status    | yes         | mix info / background 14%        | mix info / background 14%        |                                                                                                         | info-soft, running-soft       |
| `info-line`           | status    | yes         | mix info / background 35%        | mix info / background 35%        |                                                                                                         | info-line, running-line       |
| `warning`             | status    | yes         |                                  |                                  |                                                                                                         | retrying-solid                |
| `warning-text`        | status    | yes         | ref warning                      | literal                          |                                                                                                         | warn, retrying-ink            |
| `warning-subtle`      | status    | yes         | mix warning / background 14%     | mix warning / background 14%     |                                                                                                         | retrying-soft                 |
| `warning-line`        | status    | yes         | mix warning / background 35%     | mix warning / background 35%     |                                                                                                         | retrying-line                 |
| `danger`              | status    | yes         |                                  |                                  | destructive                                                                                             | failed-solid                  |
| `danger-text`         | status    | yes         | ref danger                       | ref danger                       |                                                                                                         | danger, failed-ink            |
| `danger-subtle`       | status    | yes         | mix danger / background 14%      | mix danger / background 14%      |                                                                                                         | failed-soft                   |
| `danger-line`         | status    | yes         | mix danger / background 35%      | mix danger / background 35%      |                                                                                                         | failed-line                   |
| `danger-foreground`   | status    | yes         | ref background                   | literal                          | destructive-foreground                                                                                  |                               |
| `scheduled`           | status    | yes         |                                  |                                  |                                                                                                         | waiting-solid                 |
| `scheduled-text`      | status    | yes         | ref scheduled                    | literal                          |                                                                                                         | waiting-ink                   |
| `scheduled-subtle`    | status    | yes         | mix scheduled / background 14%   | mix scheduled / background 14%   |                                                                                                         | waiting-soft                  |
| `scheduled-line`      | status    | yes         | mix scheduled / background 35%   | mix scheduled / background 35%   |                                                                                                         | waiting-line                  |
| `neutral`             | status    | yes         | ref subtle-foreground            | ref subtle-foreground            |                                                                                                         | neutral-solid                 |
| `neutral-text`        | status    | yes         | ref muted-foreground             | ref muted-foreground             |                                                                                                         | neutral-ink                   |
| `neutral-subtle`      | status    | yes         | ref surface-2                    | ref surface-2                    |                                                                                                         | neutral-soft                  |
| `neutral-line`        | status    | yes         | ref border                       | ref border                       |                                                                                                         | neutral-line                  |
| `cat-1`               | identity  | yes         |                                  |                                  |                                                                                                         | cat-1-solid                   |
| `cat-1-text`          | identity  | yes         |                                  |                                  |                                                                                                         | cat-1-ink                     |
| `cat-1-subtle`        | identity  | yes         | mix cat-1 / background 14%       | mix cat-1 / background 14%       |                                                                                                         | cat-1-soft                    |
| `cat-1-line`          | identity  | yes         | mix cat-1 / background 35%       | mix cat-1 / background 35%       |                                                                                                         | cat-1-line                    |
| `cat-2`               | identity  | yes         |                                  |                                  |                                                                                                         | cat-2-solid                   |
| `cat-2-text`          | identity  | yes         |                                  |                                  |                                                                                                         | cat-2-ink                     |
| `cat-2-subtle`        | identity  | yes         | mix cat-2 / background 14%       | mix cat-2 / background 14%       |                                                                                                         | cat-2-soft                    |
| `cat-2-line`          | identity  | yes         | mix cat-2 / background 35%       | mix cat-2 / background 35%       |                                                                                                         | cat-2-line                    |
| `cat-3`               | identity  | yes         |                                  |                                  |                                                                                                         | cat-3-solid                   |
| `cat-3-text`          | identity  | yes         |                                  |                                  |                                                                                                         | cat-3-ink                     |
| `cat-3-subtle`        | identity  | yes         | mix cat-3 / background 14%       | mix cat-3 / background 14%       |                                                                                                         | cat-3-soft                    |
| `cat-3-line`          | identity  | yes         | mix cat-3 / background 35%       | mix cat-3 / background 35%       |                                                                                                         | cat-3-line                    |
| `cat-4`               | identity  | yes         |                                  |                                  |                                                                                                         | cat-4-solid                   |
| `cat-4-text`          | identity  | yes         |                                  |                                  |                                                                                                         | cat-4-ink                     |
| `cat-4-subtle`        | identity  | yes         | mix cat-4 / background 14%       | mix cat-4 / background 14%       |                                                                                                         | cat-4-soft                    |
| `cat-4-line`          | identity  | yes         | mix cat-4 / background 35%       | mix cat-4 / background 35%       |                                                                                                         | cat-4-line                    |
| `cat-5`               | identity  | yes         |                                  |                                  |                                                                                                         | cat-5-solid                   |
| `cat-5-text`          | identity  | yes         |                                  |                                  |                                                                                                         | cat-5-ink                     |
| `cat-5-subtle`        | identity  | yes         | mix cat-5 / background 14%       | mix cat-5 / background 14%       |                                                                                                         | cat-5-soft                    |
| `cat-5-line`          | identity  | yes         | mix cat-5 / background 35%       | mix cat-5 / background 35%       |                                                                                                         | cat-5-line                    |
| `cat-6`               | identity  | yes         |                                  |                                  |                                                                                                         | cat-6-solid                   |
| `cat-6-text`          | identity  | yes         |                                  |                                  |                                                                                                         | cat-6-ink                     |
| `cat-6-subtle`        | identity  | yes         | mix cat-6 / background 14%       | mix cat-6 / background 14%       |                                                                                                         | cat-6-soft                    |
| `cat-6-line`          | identity  | yes         | mix cat-6 / background 35%       | mix cat-6 / background 35%       |                                                                                                         | cat-6-line                    |
| `cat-7`               | identity  | yes         |                                  |                                  |                                                                                                         | cat-7-solid                   |
| `cat-7-text`          | identity  | yes         |                                  |                                  |                                                                                                         | cat-7-ink                     |
| `cat-7-subtle`        | identity  | yes         | mix cat-7 / background 14%       | mix cat-7 / background 14%       |                                                                                                         | cat-7-soft                    |
| `cat-7-line`          | identity  | yes         | mix cat-7 / background 35%       | mix cat-7 / background 35%       |                                                                                                         | cat-7-line                    |
| `cat-8`               | identity  | yes         |                                  |                                  |                                                                                                         | cat-8-solid                   |
| `cat-8-text`          | identity  | yes         |                                  |                                  |                                                                                                         | cat-8-ink                     |
| `cat-8-subtle`        | identity  | yes         | mix cat-8 / background 14%       | mix cat-8 / background 14%       |                                                                                                         | cat-8-soft                    |
| `cat-8-line`          | identity  | yes         | mix cat-8 / background 35%       | mix cat-8 / background 35%       |                                                                                                         | cat-8-line                    |
| `chart-1`             | series    | yes         |                                  |                                  |                                                                                                         |                               |
| `chart-2`             | series    | yes         |                                  |                                  |                                                                                                         |                               |
| `chart-3`             | series    | yes         |                                  |                                  |                                                                                                         |                               |
| `chart-4`             | series    | yes         |                                  |                                  |                                                                                                         |                               |
| `chart-5`             | series    | yes         |                                  |                                  |                                                                                                         |                               |
| `ansi-black`          | ansi      | yes         |                                  |                                  |                                                                                                         |                               |
| `ansi-red`            | ansi      | yes         |                                  |                                  |                                                                                                         |                               |
| `ansi-green`          | ansi      | yes         |                                  |                                  |                                                                                                         |                               |
| `ansi-yellow`         | ansi      | yes         |                                  |                                  |                                                                                                         |                               |
| `ansi-blue`           | ansi      | yes         |                                  |                                  |                                                                                                         |                               |
| `ansi-magenta`        | ansi      | yes         |                                  |                                  |                                                                                                         |                               |
| `ansi-cyan`           | ansi      | yes         |                                  |                                  |                                                                                                         |                               |
| `ansi-white`          | ansi      | yes         |                                  |                                  |                                                                                                         |                               |
| `ansi-bright-black`   | ansi      | yes         |                                  |                                  |                                                                                                         |                               |
| `ansi-bright-red`     | ansi      | yes         |                                  |                                  |                                                                                                         |                               |
| `ansi-bright-green`   | ansi      | yes         |                                  |                                  |                                                                                                         |                               |
| `ansi-bright-yellow`  | ansi      | yes         |                                  |                                  |                                                                                                         |                               |
| `ansi-bright-blue`    | ansi      | yes         |                                  |                                  |                                                                                                         |                               |
| `ansi-bright-magenta` | ansi      | yes         |                                  |                                  |                                                                                                         |                               |
| `ansi-bright-cyan`    | ansi      | yes         |                                  |                                  |                                                                                                         |                               |
| `ansi-bright-white`   | ansi      | yes         |                                  |                                  |                                                                                                         |                               |
| `overlay`             | elevation | no          |                                  |                                  |                                                                                                         |                               |
| `highlight`           | elevation | no          |                                  |                                  |                                                                                                         |                               |
| `shadow`              | elevation | no          |                                  |                                  |                                                                                                         |                               |
| `shadow-soft`         | elevation | no          |                                  |                                  |                                                                                                         |                               |
| `scroll-hint`         | elevation | no          | mix foreground / transparent 14% | mix foreground / transparent 14% |                                                                                                         | scroll-hint                   |

## 4. Colour API (`@graalsystems/tokens/color`)

Signatures: `packages/tokens/src/color/api.ts`. Conventions every implementation must follow:

- `Oklch = { l, c, h, alpha }`; `Rgb = [r, g, b]` gamma-encoded sRGB, **not clamped**.
- `parseColor` accepts `#rgb|#rgba|#rrggbb|#rrggbbaa|oklch(L C H [/ A])` and nothing else.
- Matrices and transfer functions are those of lacydon's `contrast.ts` / `cvd.ts` (Ottosson OKLab,
  sRGB threshold 0.04045 for luminance, Machado 2009 severity 1 in linear sRGB). A port must give the
  same digits: the parity test compares against lacydon's `tokens.css`.
- `toHex` returns **lower-case** `#rrggbb` (lacydon's helper upper-cases; graal lower-cases because
  resolved themes carry lower-case colours).
- `mixOklab(a, b, p)` = `color-mix(in oklab, a p%, b)`: `p` is the share of `a`.
- `deltaE` = Euclidean OKLab distance x 100 after simulating the vision on both colours.
- Out-of-gamut tolerance `isInSrgbGamut`: epsilon 0.0005.

## 5. Derivation formulas

A formula is one of:

```json
{ "ref": "surface-2" }
{ "mix": ["primary", "background"], "p": 0.14 }
{ "mix": ["primary", "#000"], "p": 0.85 }
{ "mix": ["foreground", "transparent"], "p": 0.14 }
```

- `ref`: the role takes the value of another role. CSS: `var(--g-surface-2)`.
- `mix`: two operands (a role, a hex literal or `transparent`), `p` = share of the **first** operand in
  [0, 1]. Always in OKLab (`"space"` is not a field in v1). CSS:
  `color-mix(in oklab,var(--g-primary) 14%,var(--g-background))`; a hex operand is written as is
  (`#000`), `transparent` as is. The percentage is `p * 100` without trailing zeros.
- Evaluation order: derivations form a DAG (a test proves it). `effectiveTokens` evaluates from the
  mode's defaults, applies overrides, then re-evaluates every derived role that is not overridden.
- `derivations.json` (generated by `@graalsystems/tokens`) is `{ "schema_version": 1, "dark": { role: formula }, "light": { ... } }`,
  extracted from `roles.json`; no information beyond it.
- Standard recipes: statuses, agent and identity `-subtle` = mix of the hue with `background` at 14 %
  (accent: 20 % dark, 10 % light); `-line` = mix with `background` at 35 % (accent: 40 %);
  `primary-hover` = mix of `primary` with `#000` at 85 %.

## 6. Theme schemas

Two JSON Schemas, draft 2020-12, `additionalProperties: false` everywhere (no free CSS). The role
enum is `$defs.Role.enum`, generated by `node scripts/gen-schema-roles.mjs` (the CI runs it with
`--check`).

`theme.schema.json` (source form: written by a customer, a deployment folder, the CLI):

```
$schema?            string
schema_version      const 1                                   (required)
id                  ^[a-z0-9][a-z0-9_-]{0,63}$                (required)
extends?            null | "graal" | "graal-night" | "./x.json" (relative path, CLI only, no "..")
product_name?       1..40 characters
default_mode?       "dark" | "light"
tokens?             { dark?: Tokens, light?: Tokens }
  Tokens            propertyNames in Role enum; values Colour
  Colour            ^(?:#[0-9a-fA-F]{6}|oklch\((L) (C) (H)\))$   no alpha, no var(), no name
                    L: 0(.dddd)? | 1(.0000)?   C: 0(.dddd)?   H: 0..360 with up to 3 decimals
radius?             { control?: int 0..8, surface?: int 0..12, pill?: int 0..999 }
fonts?              { title?: Font, sans?: Font }              (mono is not overridable)
  Font              { family: ^[A-Za-z0-9 _-]{1,40}$, weight: int 100..900, faces: Face[<=8] }  all required
  Face              { src: Asset, weight: int 100..900, style: "normal"|"italic" }              all required
logo?, logo_dark?, favicon?   Asset
  Asset (source)    ^[A-Za-z0-9][A-Za-z0-9._-]{0,99}\.(svg|png|ico|woff2)$   a bare file name
footer?             { text: string <= 200 }                    (text required)
```

`theme.resolved.schema.json` (served form: output of `resolve`, JSON served by an API): same fields,
except: no `extends`; `required: [id, product_name, default_mode, tokens]`; `schema_version` optional;
`tokens.dark` and `tokens.light` both required (each sparse, possibly `{}`); Asset is an absolute
same-origin path `^/[A-Za-z0-9/_.-]{1,200}$` with no `..` segment (`not: pattern (^|/)\.\.(/|$)`).
Each product may restrict further with `validate(theme, { assetPrefix })` (tranibor: `/api/v1/`).

A legacy-named token is not a role: it fails the schema (`schema.propertyNames`). Legacy names are
accepted only through `normaliseLegacy` (section 7).

## 7. `resolve(layers, opts)`

Layers are ordered **lowest to highest priority**, e.g. `[graal, customer theme, deployment, instance,
organisation]`. Steps:

1. **Flatten `extends`**, per layer: parent first, maximum depth 4 (the theme itself not counted), a
   cycle is refused (`extends.cycle`; too deep: `extends.depth`). `extends` absent = `"graal"`; `null` =
   no parent, allowed only when the theme `id` is `graal` (otherwise `extends.parent-null`). Shipped
   parents come from `opts.shipped` (default: `data/shipped-themes.json` bundled in `@graalsystems/theme`,
   built from `themes/graal` and `themes/graal-night`). A relative path needs `opts.loadFile`
   (otherwise `extends.unknown`). A layer that is already a ResolvedTheme has no `extends`.
2. **Skip** layers with `enabled === false`.
3. **Merge field by field**, the highest layer winning when its field is present and non-empty:
   scalars (`product_name`, `default_mode`, `logo`, `logo_dark`, `favicon`, `footer`) are replaced;
   `radius` merges by key; `fonts.title` and `fonts.sans` replace the whole object (faces are not
   merged); `tokens.dark` and `tokens.light` merge by role. "Non-empty": not `undefined`, not `null`,
   not `""`, and for objects at least one key.
4. **Normalise**: legacy names (section 3), via `normaliseLegacy` applied **to each layer before the
   merge** (so a legacy layer under a graal-named layer merges correctly), then colours lower-cased.
   `normaliseLegacy` with `from: 'auto'`: a layer with `schema_version` is never renamed. A layer
   without it is read with the tranibor vocabulary **only if it holds, in either mode, a name that
   exists only in the tranibor legacy table** (a legacy name that is not also an overridable graal
   role); a layer that holds nothing but graal role names is left as it is, because `danger` and `info`
   are both legacy text names and graal solid roles. In a layer that is renamed, a graal role name set
   explicitly beats a legacy alias of the same role; the other ties keep the order of the role's
   `legacy` list. Normalising twice changes nothing. Warnings `legacy.renamed` and `legacy.conflict`.
5. **`id`** = the `id` given on the highest layer that has an explicit `layer.id`, else the `id` of the
   highest enabled layer.
6. **Result** `{ theme: ResolvedTheme, violations }` with `schema_version: 1` set, `tokens.dark` and
   `tokens.light` always present. `validate(theme, opts.validate)` is run on it (unless `validate:
false`) and its violations are appended. An invalid theme is **never served**: a product that gets an
   error (`hasErrors(violations)`) falls back to the `graal` theme.

## 8. Violations

`Violation = { id, path, message, severity: 'error' | 'warning' }`. The `id` is the language-neutral
part: JS and Python must produce the same ids (the conformance verdicts list them). `path` is dotted
(`tokens.dark.primary`, `fonts.title.faces[0].src`, `theme` for the root). Messages are free text.

| Id                                                                         | Severity                       | When                                                                                                                                                                                                                                                                                                                                                                                              |
| -------------------------------------------------------------------------- | ------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `schema.<keyword>`                                                         | error                          | a JSON Schema keyword failed: `type`, `required`, `additionalProperties`, `enum`, `const`, `pattern`, `minLength`, `maxLength`, `minimum`, `maximum`, `maxItems`, `not`, `propertyNames`. Errors raised inside a `propertyNames` subschema are collapsed to one `schema.propertyNames` at the offending key's path (`tokens.dark.nope`). One violation per failing instance location and keyword. |
| `asset.prefix`                                                             | error                          | resolved form with `assetPrefix`: a file path does not start with it                                                                                                                                                                                                                                                                                                                              |
| `extends.cycle`, `extends.depth`, `extends.unknown`, `extends.parent-null` | error                          | step 1                                                                                                                                                                                                                                                                                                                                                                                            |
| `legacy.renamed`                                                           | warning                        | a legacy token name was renamed (path of the old name)                                                                                                                                                                                                                                                                                                                                            |
| `legacy.conflict`                                                          | warning                        | two legacy names target the same role with different values                                                                                                                                                                                                                                                                                                                                       |
| `budget.<rule id>`                                                         | error (or the rule's severity) | a budget rule failed (section 9)                                                                                                                                                                                                                                                                                                                                                                  |

`strict` turns every warning into an error. Schema violations stop the evaluation of the budget.

## 9. Budget (`packages/theme/budget.json`)

The budget is evaluated per mode (dark, light) on `effectiveTokens(theme, mode)`: defaults of the mode
plus overrides plus re-evaluated derivations. Structure: `{ schema_version, decisions, groups, rules }`.

- `groups`: named lists of roles, referenced as `@group-name` (e.g. `@surfaces.ink`, `@hues.tone`).
- A `contrast` rule has `fg`, `bg` (a role, a list or a `@group`), optional `hues` (a `@group`), optional
  `over`, `min` and/or `max`. Expansion: when `hues` is present, the rule is instantiated once per hue
  with `{hue}` substituted in `fg` and `bg`; then every `fg` x `bg` pair (groups expanded) is checked.
- `over: [roles]`: for each base in `over`, re-evaluate the formula of `bg` with `background` replaced
  by the effective colour of the base, then measure (lacydon's `base`: a tinted badge background is
  translucent in spirit and sits on a surface). A `bg` that is not derived from `background` is used
  as is.
- The ratio is `contrastRatio(effective fg, effective bg)`. Violation when `ratio < min` or `ratio >
max`. Violation id `budget.<rule id>`; message `fg on bg is N:1, at least/at most M:1 is required` with
  the mode. Path `tokens.<mode>`.
- `luminance-order` (`sidebar.darker`): `relativeLuminance(darker) < relativeLuminance(than)` strictly.
- `gamut` (`gamut.srgb`): every **override** written as `oklch(...)` is inside the sRGB gamut
  (`isInSrgbGamut`, epsilon from the rule). Path of the offending token.
- `cvd` (`cvd.series`): when at least one `chart-N` token is present in the resolved theme's
  `tokens[mode]`, every pair of the five series has `deltaE >= min_delta_e` for each vision. Severity
  `warning` at runtime; **an error with `strict`, and for shipped themes** (`@graalsystems/themes` matrix test).
- Decisions: **D-1** ink ceiling 18.5 (17 in the former tranibor budget) and hairline floor 1.2 (1.3);
  **D-2** placeholder floor 3 (4.5).
- The rule set is the union of lacydon's `contrast.test.ts` and tranibor's `theme.py` rules, translated
  to graal roles, and also contains the rules of lacydon not listed in the plan summary (chart series
  3:1, ANSI 4.5:1, accent text on `surface-3`).
- Python reads the same file and must reach the same verdict.

## 10. `toCss(theme, opts)` output

`opts = { selector?, assetBase?, fonts?, minify?, extends? }`. `<S>` is `opts.selector`, default
`[data-theme="<id>"]`. Blocks, in this order, one rule per line, joined by `\n`, with a final `\n`. The
header is omitted with `minify`, the `@font-face` rules exist only for a theme with fonts; the two mode
blocks and the scale block are **always** written, even for a theme that overrides nothing:

```css
/* @graalsystems/theme 0.1.0 — theme "acme" (extends graal) — generated, do not edit */
@font-face{font-family:"Inter Display";src:url("<assetBase>/inter-display-600.woff2") format("woff2");font-weight:600;font-style:normal;font-display:swap}
<S>:not([data-mode="light"]),<S> [data-mode="dark"]:not([data-theme]){--g-background:oklch(0.16 0.006 264);...;--g-primary:#2563eb;...;--g-primary-subtle:color-mix(in oklab,var(--g-primary) 20%,var(--g-background));...}
<S>[data-mode="light"],<S> [data-mode="light"]:not([data-theme]),[data-mode="light"] <S>:not([data-mode]){--g-background:oklch(0.99 0.002 264);...;--g-primary:#0057ff;...}
<S>{--g-radius-control:2px;--g-radius-surface:4px;--g-radius-pill:9999px;--g-font-sans:"Geist Variable", ui-sans-serif, system-ui, sans-serif;--g-font-title:"Inter Display",var(--g-font-sans);--g-font-title-weight:600}
```

- Header: version of `@graalsystems/theme`, the theme `id`, `(extends X)` only when `opts.extends` is given.
  Omitted with `minify`. With `minify` there is no newline between rules.
- `@font-face` rules: title faces first, then sans; `format("woff2")` etc. from the extension;
  `font-display:swap`; the `src` is `<assetBase>/<file name>` when `assetBase` is given (the file name is
  the last segment of `src`), else the `src` itself. Skipped with `fonts: false`.
- Mode blocks: **every theme states its whole palette.** Each block writes, in `roles.json` order,
  every role a theme can override and every derived role (overridable or not, e.g. `scroll-hint`): the
  theme's override when it has one, else the value `tokens.css` declares for that role in that mode,
  as written there (`@graalsystems/tokens/css-values.json`, section 12): an `oklch(...)` literal, a
  `var(--g-x)` or a `color-mix(in oklab,var(--g-a) P%,var(--g-b))` (operands that are roles are
  `var(--g-...)`; `#000` and `transparent` are written as is). A role that is neither overridable nor
  derived is not written. A theme nested in another one therefore starts again from its own values
  instead of keeping what the outer theme overrode.
- Mode selectors. Dark: `<S>:not([data-mode="light"])` (specificity (0,2,0), so a dark value never
  leaks into light) and `<S> [data-mode="dark"]:not([data-theme])`. Light: `<S>[data-mode="light"]`,
  `<S> [data-mode="light"]:not([data-theme])` and `[data-mode="light"] <S>:not([data-mode])` (a theme
  element with no mode of its own inside a light element is light). A descendant rule skips an element
  that carries its own `data-theme`, so the nearest theme wins whatever the order of the stylesheets.
- Scale block `<S>{...}`: every scale a theme can set, the theme's value or the default of
  `roles.json`: `--g-radius-control|surface|pill: Npx`, `--g-font-sans`, `--g-font-title`,
  `--g-font-title-weight`. For `fonts.sans`: `--g-font-sans:"<family>",ui-sans-serif,system-ui,sans-serif`;
  for `fonts.title`: `--g-font-title:"<family>",var(--g-font-sans)` and
  `--g-font-title-weight:<weight>`. A font whose family or faces are invalid is dropped entirely (the
  default is written).
- `toCss` **re-applies the schema regexes** (role in the enum, colour regex, family regex, asset path
  regex without `..`, radius ranges) and silently drops what fails: the second wall.
- With `selector: ':root:root'` the output is the one for a theme served by an API.
- Colour values are emitted as written (lower-cased hex or `oklch(...)`).

## 11. CLI `graal-theme` (package `@graalsystems/theme`, `bin`)

Implemented with `node:util` `parseArgs`. Exit code 1 on any error violation (or on a usage error).

| Command                                                                       | Effect                                                                                                                                                                                                                                                                                                                                                                                                         |
| ----------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `graal-theme validate <theme.json...> [--strict] [--format text\|json]`       | resolves each file (with `extends`, relative paths relative to the file) and validates the result including the budget. `text`: one line per violation `path id message`. `json`: `[{ file, violations }]`.                                                                                                                                                                                                    |
| `graal-theme build <theme.json> --out <dir> [--selector S] [--asset-base B]`  | writes `<id>.css` (`toCss`) and `<id>.resolved.json` (assets rewritten to `<asset-base>/<file>` when given, else the bare name made absolute with `/`), and copies the referenced files                                                                                                                                                                                                                        |
| `graal-theme folder <theme.json> --out <dir> [--selector S] [--asset-base B]` | a normalised deployment folder: `theme.json` (source form, flattened; read by tranibor-ee, `TRANIBOR_EE_THEME_DIR`), `theme.resolved.json` (the resolved theme; assets are `/<file>`, or `<asset-base>/<file>` when given), `theme.css` (`toCss`; assets are `./<file>`, relative to the stylesheet, or `<asset-base>/<file>`) and the referenced files; the lacydon console reads the last two from `/theme/` |
| `graal-theme data --out <dir>`                                                | copies what Python needs: both schemas, `budget.json`, `roles.json`, `defaults.json`, `derivations.json`, `shipped-themes.json`, `conformance/`                                                                                                                                                                                                                                                                |

## 12. Generated data files

- `@graalsystems/tokens/roles.json`: a copy of `src/roles.json`.
- `@graalsystems/tokens/defaults.json`: `{ "schema_version": 1, "dark": { role: "#rrggbb" }, "light": { ... } }`,
  the 101 overridable roles, derived ones evaluated, lower-case hex.
- `@graalsystems/tokens/derivations.json`: section 5.
- `@graalsystems/tokens/css-values.json`: `{ "schema_version": 1, "dark": { role: "<css value>" }, "light": { ... } }`,
  every role, the value `tokens.css` declares for it in that mode, as written there (section 10).
- `@graalsystems/theme/data/shipped-themes.json`: `{ "graal": SourceTheme, "graal-night": SourceTheme }`.
- `@graalsystems/theme/data/conformance/cases/*.json` and `verdicts.json`: `{ "<case>": [violation ids...] }`
  sorted and de-duplicated; at least 30 cases. `hashes.json`: `{ "<case>": "<sha-256 hex>" | null }`, the
  hash of the resolved theme of each case as canonical JSON (keys sorted recursively, no whitespace,
  UTF-8), `null` when the case yields no theme. `themes.json`: the resolved themes themselves, for
  debugging; no implementation has to read it.

Shipped themes: `graal` (`extends: null`, no override) and `graal-night` (radii 0 plus a
non-scoped `direction.css`).

## 13. Python parity

`tranibor_api.theme` implements the same contract from the copied data (`jsonschema` Draft 2020-12 plus
the budget plus `theme_color.py`). The conformance verdicts are produced by the JS implementation and
checked in the Python test suite: same case, same set of violation ids, and the same hash of the
resolved theme (`hashes.json`). Anything that is not an `id` (messages) is free.

## 14. Choices made where the plan was silent

1. **Role count**: the 101 overridable colour roles of the plan are exactly reproduced
   (6+3+3+6+5+25+32+5+16); the fixed ones are the 5 elevation roles.
2. **Tranibor `scroll-hint`** is not one of the 87 themable roles (CSS only); it is mapped anyway so
   that `compat/tranibor.css` has a target. `shadow-raised` (alias of `--shadow-sm`) is not a colour
   and is left to the compat layer.
3. **Legacy collisions** (`accent`, `danger`, `info` mean different things in graal, shadcn and
   tranibor): renaming is never implicit for `schema_version: 1` themes; see `normaliseLegacy`.
4. **Derivations recorded in `roles.json`** follow lacydon's `tokens.css` exactly where lacydon has a
   formula, and the plan's rules for new roles (`*-line` 35 %, `primary-line` 40 %, `primary-hover` 85 %
   with black, `cat-N-subtle` 14 %). `neutral*` are refs, as in plan B.2. Light-mode literals of lacydon
   (e.g. `success-text`, `agent-foreground`, `sidebar`) stay literals.
5. **Violation ids** are defined in section 8 (the plan only requires "identifiers of expected violations").
6. **Budget** additions over the plan's table: `chart.contrast`, `ansi.contrast` and
   `active.primary-text-on-surface-3` (all from lacydon's tests), and `ink` split into `ink.min` and
   `ink.max`. The tone-text rules include the sidebar as the plan says.
7. **`validate` of a source theme** checks the schema and `extends` only; the CLI validates the
   resolved theme.
8. **`toHex` lower-cases**; `schema_version` is optional in the resolved schema and always written by
   `resolve`.
9. **Fonts in the schema**: `family`, `weight` and `faces` are all required (tranibor's model).
   `radius` values are integers.

## 15. Amendments

The contract is still version 1: nothing was published under the former text. Each line is a change of
this page made with its implementation and its tests.

| Date       | Section            | Change                                                                                                                                                                       | Why                                                                                                                                              |
| ---------- | ------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------ |
| 2026-12-13 | 7 (step 4), api.ts | `normaliseLegacy` `auto`: a theme without `schema_version` is legacy only if it holds a name that exists only in the tranibor table; an explicit graal name beats its alias  | `danger` and `info` are legacy text names and graal solid roles: a theme already in graal names was renamed, and a second pass moved its colours |
| 2026-12-13 | 10, 12             | `toCss` always writes both mode blocks and the scale block, each with the whole palette; descendant selectors skip `[data-theme]`; a third light selector; `css-values.json` | a `graal` element nested in a customer theme kept the customer's colours                                                                         |
| 2026-12-13 | 11                 | `graal-theme folder` also writes `theme.resolved.json` and `theme.css`, and takes `--selector` and `--asset-base`                                                            | a consumer that mounts the folder applies the theme without resolving it                                                                         |
| 2026-12-13 | 12, 13             | `conformance/hashes.json` and `themes.json` are described; parity covers the hash of the resolved theme                                                                      | the Python implementation already checks the hashes                                                                                              |

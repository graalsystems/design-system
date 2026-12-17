# @graalsystems/tailwind

The Tailwind 4 preset of the graal design system: the roles of `@graalsystems/tokens` as utilities, base styles,
the helpers the React components rely on, and two compatibility layers for code written against the former
token names.

```css
@import 'tailwindcss';
@import '@graalsystems/tailwind/preset.css';
@import '@graalsystems/tailwind/base.css';
/* during a migration, one of: */
@import '@graalsystems/tailwind/compat/lacydon.css';
@import '@graalsystems/tailwind/compat/tranibor.css';
```

| File                  | Content                                                                                                                                                                                                      |
| --------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `preset.css`          | imports tokens, `shadcn.css`, `animate.css`; `dark` variant on `data-mode`; one `--color-<role>` per role; shadcn aliases; fonts; multiplicative radii; text sizes, shadows, motion                          |
| `base.css`            | border colour, fonts, body, titles, selection, focus ring, scrollbars, reduced motion                                                                                                                        |
| `shadcn.css`          | `data-open`, `data-closed`, `data-checked`, `data-unchecked`, `data-active`, `data-disabled`, `data-selected`, `data-horizontal`, `data-vertical`, `data-inset`, `data-placeholder` variants; `no-scrollbar` |
| `animate.css`         | `animate-in/out`, `fade-in/out-N`, `zoom-in/out-N`, `slide-in-from-*-N`, `slide-out-to-*-N`                                                                                                                  |
| `compat/lacydon.css`  | every former `--color-*` name (`signal*` included) on `:root, [data-mode], [data-theme]`; `signal*` utilities                                                                                                |
| `compat/tranibor.css` | the 88 `--tranibor-*` aliases, font/easing/leading aliases, the non-colliding utility names, console radii                                                                                                   |
| `surfaces.css`        | opt-in: `.aurora`, `.aurora-soft`, `.grain`, `.card-offset` (see below)                                                                                                                                      |

Colour, font and radius utilities are `@theme inline`: they read `var(--g-*)` on the element that carries
them, so a nested `data-mode` or `data-theme` island recolours its own subtree.

The per-role lines are generated from `packages/tokens/src/roles.json` between `gen:` markers
(`pnpm gen`; `pnpm gen:check` and `test/drift.test.ts` fail on drift).

## Surfaces (`surfaces.css`, opt-in)

Three classes shared by the graal products under any theme and in both modes, derived from `--g-*` roles by
`color-mix()`, in `@layer components`:

```css
@import 'tailwindcss';
@import '@graalsystems/tailwind/preset.css';
@import '@graalsystems/tailwind/surfaces.css';
```

| Class          | What                                                                                  |
| -------------- | ------------------------------------------------------------------------------------- |
| `.aurora`      | magenta, cyan and the tint washed over the background (a sign-in page)                |
| `.aurora-soft` | modifier, `class="aurora aurora-soft"`: 40% of the strength (a page-header band)      |
| `.grain`       | fractal noise over the element (an inline SVG: a CSP needs `img-src data:`)           |
| `.card-offset` | a hard drop shadow in the tint, offset right and down; its value is a custom property |

| Variable                 | Default                              | Effect                                              |
| ------------------------ | ------------------------------------ | --------------------------------------------------- |
| `--g-surface-tint`       | `--g-night-tint`, then `--g-primary` | the colour of the washes and of the offset shadow   |
| `--aurora-scale`         | `1` (`.aurora-soft`: `0.4`)          | multiplies every aurora stop (light already at 40%) |
| `--card-offset-distance` | `6px`                                | how far the offset shadow falls                     |
| `--card-offset-shadow`   | set by `.card-offset`, not inherited | read it to compose with a product's own shadow      |

A product whose card class sets an unlayered `box-shadow` (which beats the layered `.card-offset`) composes the
two: `.raised { box-shadow: var(--card-offset-shadow, 0 0 transparent), var(--product-shadow-raised); }`.
`@graalsystems/themes/graal-night/direction.css` already contains this file (the themes build appends it): a
product that imports the direction needs no second import.

## Colliding names (compat/tranibor)

`accent*` (the console's action colour; `accent` is the shadcn highlight in the preset), `danger` and `info`
(the console's text colours; solid colours in the preset) are NOT aliased. A codemod renames them
(`accent` to `primary`, `accent-ink` to `primary-foreground`, `accent-strong` to `primary-text`, `accent-soft`
to `primary-subtle`, `accent-line` to `primary-line`, `accent-hover` to `primary-hover`, `danger` to
`danger-text`, `info` to `info-text`).

## Experiment: `@source` in a stylesheet imported from another package directory

Question: is `@source "./dist"`, written in `node_modules/@graalsystems/react/styles.css` and imported from the
app's stylesheet, resolved relative to that file? Test: `test/source.test.ts`, with a temporary tree that
stands in for `node_modules/@graalsystems/react` (Tailwind 4.3.3, `@tailwindcss/node` `compile()`, and the oxide
`Scanner`).

Result: **yes.** `compile().sources` reports `{ base: <directory of the imported styles.css>, pattern:
"./dist" }`, both when the import is a bare package specifier (`@graalsystems/react/styles.css`, resolved through
`node_modules`) and when it is an absolute path. Fed to the scanner, the classes in `dist/` are found,
whereas the same directory reached by automatic detection (no `@source`) is not scanned, because it sits in
`node_modules`. So `@graalsystems/react/styles.css` can carry `@source "./dist";` and the consumer needs no
`@source` of its own.

## Tests

`pnpm test`: the console's and the web console's utility classes (fixtures extracted by
`scripts/extract-classes.mjs`), the roles drift, the radius scale at 0, `[data-mode]` redeclaration, CSS
snapshots (`test/__snapshots__`), the `@source` experiment, and every class string of `@graalsystems/react`
(`test/react.test.ts` lists what produces no CSS: markers and prop values).

<!-- SPDX-License-Identifier: Apache-2.0 -->

# Example customer theme: "acme"

A fictitious customer, used as a fixture by every package and as the documented way to brand a graal
product. `theme.json` is frozen (it is part of the contract, see `docs/contract.md`); the files next to it
are the assets it names.

| File                                  | What it is                                                                                    |
| ------------------------------------- | --------------------------------------------------------------------------------------------- |
| `theme.json`                          | the source theme: it extends `graal`, overrides two roles per mode, the radii, the title font |
| `acme-logo.svg`, `acme-logo-dark.svg` | placeholder logos, hand-written, `currentColor` only, free of rights                          |
| `favicon.svg`                         | placeholder favicon, same                                                                     |
| `inter-display-600.woff2`             | **not in the repository**: see below                                                          |

## The font file

`theme.json` names `inter-display-600.woff2` for the title font "Inter Display". That file is a third-party
font and is not copied here, and a different font must not be renamed to stand in for it. A customer drops
its own licensed file next to `theme.json` under that name (or changes `fonts.title.faces[].src`).
Without it the theme validates, the CSS and the resolved JSON are built, and the title font falls back to
the sans font; `graal-theme build` and `graal-theme folder` refuse a theme whose file is missing
(`asset.missing`), and the `@graalsystems/themes` build leaves the file out of `dist/example` with a warning.

The logos use `currentColor`: inlined in a page they follow the text colour; served through an `<img>` they
render in the browser's default colour, so a real customer ships coloured files.

## Three ways to integrate a customer theme

All commands are those of `graal-theme` (package `@graalsystems/theme`). Validate first; `--strict` makes the
colour-blindness budget an error.

```sh
graal-theme validate themes/_example/theme.json --strict
```

1. **At build time (private builds only).** Generate the CSS and import it after the preset, then select
   the theme on the root element.

   ```sh
   graal-theme build themes/_example/theme.json --out src/theme/
   ```

   ```css
   @import 'tailwindcss';
   @import '@graalsystems/tailwind/preset.css';
   @import './theme/acme.css';
   ```

   ```html
   <html data-theme="acme" data-mode="light"></html>
   ```

   `build` also writes `acme.resolved.json` and copies the logos and fonts. Never ship it in a public
   image: the public builds stay without a customer brand.

2. **At runtime, through an API.** The product serves the resolved theme (`acme.resolved.json` is its
   shape) and the client applies it. `toCss(resolved, { selector: ':root:root' })` gives the stylesheet
   for a theme served by an API; `--asset-base` rewrites the asset paths to where the API serves them.

   ```sh
   graal-theme build themes/_example/theme.json --out theme/ --selector ':root:root' --asset-base /api/v1/theme/assets
   ```

3. **A mounted folder.** One normalised folder that a deployment mounts, for example as a ConfigMap, where the
   product reads it: `theme.json` (the flattened source form, read by tranibor-ee), `theme.resolved.json` (the
   resolved theme, what a console reads as a `ResolvedTheme`), `theme.css` (the stylesheet, selector
   `[data-theme="<id>"]`, font URLs relative to the folder) and the assets. `--asset-base` and `--selector`
   apply to the last two, as for `build`.

   ```sh
   graal-theme folder themes/_example/theme.json --out folder/
   ```

The folder is the deployment layer common to the products that read one.

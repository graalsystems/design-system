# @graalsystems/outputs

Generated outputs for the places that cannot use Tailwind: a standalone stylesheet, a Keycloak login
theme and an e-mail head. Everything is derived from `@graalsystems/tokens` and from a resolved theme
(`@graalsystems/theme`); no colour is written in this package's sources.

## `standalone.css`

```html
<link rel="stylesheet" href="standalone.css" />
<!-- or standalone-auto.css: with no data-mode attribute, the light mode follows prefers-color-scheme -->
```

`@graalsystems/outputs/standalone.css` and `@graalsystems/outputs/standalone-auto.css`: the token variables, a small base
(body, headings, links, focus ring, tables, code) and the `.g-*` classes (`.g-card`, `.g-btn`,
`.g-btn--primary`, `.g-badge--success`, `.g-table`, `.g-input`, `.g-alert--danger`, `.g-tab`, `.g-stat`, ...),
written with `var(--g-*)` only. Geist is named with a system fallback stack; the font files come from
`@graalsystems/fonts` (`fonts.css`) if the page wants them. `data-mode="dark|light"` on the root element picks the
mode (dark by default).

## `graal-outputs`

```sh
graal-outputs keycloak --theme graal-night --name graal --messages <dir> --out <dir> [--locales fr,en] [--check]
graal-outputs email --theme graal --out <dir> [--mode light|dark] [--compile a.mjml b.mjml]
graal-outputs standalone --theme graal --out graal.css [--selector :root] [--asset-base /fonts]
```

`--theme` is the id of a shipped theme or the path of a `theme.json` (its fonts and logo are read next to
the file).

- **keycloak** writes `<out>/<name>/login/`: `theme.properties`, `resources/css/graal.css` (the structural
  CSS of `keycloak/template/`, its `<graal-tokens>` block generated from the dark-mode colours of the theme),
  the logos (`graal-logo.svg`, and `graal-logo-graphite.svg` drawn with `@graalsystems/brand` in the theme's colours),
  Geist from `@graalsystems/fonts`, the theme's own fonts and logo, and the files of `--messages`. The template is
  drawn in the direction of `graal-night` (aurora, grain, gradient button, offset shadow, square corners); a
  theme that does not extend `graal-night` gets the page without it: flat colours and its own radii. Files of the
  directory that are not generated are removed. `--check` writes nothing and fails when the directory
  differs. The role to variable table is `KEYCLOAK_MAPPING` (`--graal-signal` is the `primary` role).
  The template is exported as `@graalsystems/outputs/keycloak/template/*`.
- **email** writes `email-theme.json` (resolved colours, fonts, radius, product name, logo) and `mj-head.mjml`
  (`<mj-attributes>` and `<mj-style>` only: Geist then a system font stack, no remote font, no image). With
  `--compile`, each MJML source is rendered to `<out>/<name>.html` after its placeholder
  `<!-- graal:mj-head -->`, which goes inside `<mj-head>`, is replaced by that head. A source without the
  placeholder is refused. In a source, `mj-class="g-muted"`, `g-subtle`, `g-mono`, `g-success`, `g-info`,
  `g-warning`, `g-danger`, `g-agent`, `g-surface` and `css-class="g-alert-info"` (and `-success`, `-warning`,
  `-danger`, `-agent`) use the theme's colours.
- **standalone** writes `standalone.css` followed by the theme's `toCss()` block (selector `:root` unless
  `--selector` says otherwise), for a consumer that embeds a single file.

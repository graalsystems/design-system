// SPDX-License-Identifier: Apache-2.0
/**
 * The e-mail theme: the resolved colours, fonts and radius of a theme as `email-theme.json`, and an MJML
 * head (`<mj-attributes>` and `<mj-style>`) to inject into the sources. No remote font, no remote image.
 */
import { readFileSync } from 'node:fs';
import { basename } from 'node:path';
import { createRequire } from 'node:module';
import { effectiveTokens, type Mode } from '@graalsystems/theme';
import mjml2html from 'mjml';
import { OutputsError, type LoadedTheme } from './theme-load.js';

const require = createRequire(import.meta.url);

/** Where `--compile` injects the generated head: inside the `<mj-head>` of each source. */
export const MJ_HEAD_PLACEHOLDER = '<!-- graal:mj-head -->';

/** `email-theme.json` colour name to colour role. */
export const EMAIL_COLOURS: readonly (readonly [string, string])[] = [
  ['background', 'background'],
  ['surface', 'surface-1'],
  ['surface-muted', 'surface-2'],
  ['border', 'border'],
  ['foreground', 'foreground'],
  ['muted', 'muted-foreground'],
  ['subtle', 'subtle-foreground'],
  ['primary', 'primary'],
  ['primary-foreground', 'primary-foreground'],
  ['link', 'primary-text'],
  ['success', 'success-text'],
  ['success-subtle', 'success-subtle'],
  ['info', 'info-text'],
  ['info-subtle', 'info-subtle'],
  ['warning', 'warning-text'],
  ['warning-subtle', 'warning-subtle'],
  ['danger', 'danger-text'],
  ['danger-subtle', 'danger-subtle'],
  ['agent', 'agent-text'],
  ['agent-subtle', 'agent-subtle'],
];

const SANS_FALLBACK = "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif";
const MONO_FALLBACK = "ui-monospace, SFMono-Regular, Menlo, Consolas, 'Liberation Mono', monospace";

export interface EmailTheme {
  schema_version: 1;
  theme: string;
  product_name: string;
  mode: Mode;
  colors: Record<string, string>;
  fonts: { sans: string; mono: string };
  radius: { control: number; surface: number; pill: number };
  /** The theme's logo file name (an e-mail needs a hosted raster image: the consumer provides it), or null. */
  logo: string | null;
}

/** A font-family value that is safe in an XML attribute and in a style element. */
function family(name: string): string {
  if (/["'\\{};<>&\n\r]/.test(name))
    throw new OutputsError(`font family "${name}" cannot be written in MJML`);
  return `'${name}'`;
}

/** The default radii of tokens.css (the single source of the scale), overridden by the theme's `radius`. */
export function radii(loaded: LoadedTheme): EmailTheme['radius'] {
  const tokens = readFileSync(require.resolve('@graalsystems/tokens/tokens.css'), 'utf8');
  const read = (name: string): number => {
    const match = new RegExp(`--g-radius-${name}:\\s*(\\d+)px`).exec(tokens);
    if (match?.[1] === undefined) throw new OutputsError(`tokens.css has no --g-radius-${name} in px`);
    return Number(match[1]);
  };
  const own = loaded.theme.radius ?? {};
  return {
    control: own.control ?? read('control'),
    surface: own.surface ?? read('surface'),
    pill: own.pill ?? read('pill'),
  };
}

export function buildEmailTheme(loaded: LoadedTheme, mode: Mode = 'light'): EmailTheme {
  const tokens = effectiveTokens(loaded.theme, mode);
  const colors: Record<string, string> = {};
  for (const [name, role] of EMAIL_COLOURS) {
    const value = tokens[role];
    if (value === undefined) throw new OutputsError(`the resolved theme has no "${role}" colour`);
    colors[name] = value.toLowerCase();
  }
  const sans = loaded.theme.fonts?.sans?.family;
  const geist = sans === undefined ? 'Geist' : sans;
  const logo = loaded.theme.logo ?? null;
  return {
    schema_version: 1,
    theme: loaded.theme.id,
    product_name: loaded.theme.product_name,
    mode,
    colors,
    fonts: {
      sans: `${family(geist)}, ${SANS_FALLBACK}`,
      mono: `${family('Geist Mono')}, ${MONO_FALLBACK}`,
    },
    radius: radii(loaded),
    logo: logo === null ? null : basename(logo),
  };
}

/** The fragment to put inside `<mj-head>`: attributes and styles only. */
export function buildMjHead(email: EmailTheme): string {
  const c = email.colors;
  const px = (n: number): string => `${n}px`;
  return `<mj-attributes>
  <mj-all font-family="${email.fonts.sans}" />
  <mj-body background-color="${c['background']}" />
  <mj-text color="${c['foreground']}" font-size="15px" line-height="24px" />
  <mj-button background-color="${c['primary']}" color="${c['primary-foreground']}" border="none" border-radius="${px(email.radius.control)}" font-size="15px" font-weight="600" inner-padding="10px 20px" />
  <mj-divider border-color="${c['border']}" border-width="1px" />
  <mj-table color="${c['foreground']}" />
  <mj-class name="g-surface" background-color="${c['surface']}" border="1px solid ${c['border']}" border-radius="${px(email.radius.surface)}" />
  <mj-class name="g-muted" color="${c['muted']}" />
  <mj-class name="g-subtle" color="${c['subtle']}" font-size="13px" />
  <mj-class name="g-mono" font-family="${email.fonts.mono}" />
  <mj-class name="g-success" color="${c['success']}" />
  <mj-class name="g-info" color="${c['info']}" />
  <mj-class name="g-warning" color="${c['warning']}" />
  <mj-class name="g-danger" color="${c['danger']}" />
  <mj-class name="g-agent" color="${c['agent']}" />
</mj-attributes>
<mj-style>
  a { color: ${c['link']}; }
  h1, h2, h3 { color: ${c['foreground']}; font-weight: 600; }
  code, .g-code { font-family: ${email.fonts.mono}; background-color: ${c['surface-muted']}; border-radius: ${px(email.radius.control)}; padding: 1px 4px; }
  .g-alert-info { background-color: ${c['info-subtle']}; }
  .g-alert-success { background-color: ${c['success-subtle']}; }
  .g-alert-warning { background-color: ${c['warning-subtle']}; }
  .g-alert-danger { background-color: ${c['danger-subtle']}; }
  .g-alert-agent { background-color: ${c['agent-subtle']}; }
</mj-style>
`;
}

export interface Compiled {
  html: string;
  warnings: string[];
}

/** Renders one MJML source with the head injected at {@link MJ_HEAD_PLACEHOLDER}. */
export async function compileMjml(source: string, head: string, label = 'source'): Promise<Compiled> {
  if (!source.includes(MJ_HEAD_PLACEHOLDER)) {
    throw new OutputsError(
      `${label}: the placeholder ${MJ_HEAD_PLACEHOLDER} is missing (put it inside <mj-head>)`,
    );
  }
  const injected = source.split(MJ_HEAD_PLACEHOLDER).join(head);
  // `fonts: {}` switches off mjml's built-in Google Fonts links for the families it knows.
  const result = await mjml2html(injected, { fonts: {}, keepComments: false, validationLevel: 'soft' });
  const warnings = result.errors.map((error) => `${label}: line ${error.line}: ${error.message}`);
  return { html: result.html, warnings };
}

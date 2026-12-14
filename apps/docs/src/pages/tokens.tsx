// SPDX-License-Identifier: Apache-2.0
import roles from '@graalsystems/tokens/roles.json';
import { contrastRatio, oklchToSrgb, parseColor } from '@graalsystems/tokens/color';
import { Code, Heading, Lead } from '@graalsystems/react';
import { effective, MODES, type Mode, type ThemeId } from '../themes.js';
import { Block } from '../ui.js';

interface Role {
  name: string;
  family: string;
  overridable: boolean;
  derived: boolean;
  description: string;
}
interface Family {
  id: string;
  label: string;
}

const ROLES = roles.roles as Role[];
const FAMILIES = roles.families as Family[];

const SURFACES = ['background', 'surface-1', 'surface-2', 'surface-3'] as const;

const ratio = (a: string, b: string): number =>
  contrastRatio(oklchToSrgb(parseColor(a)), oklchToSrgb(parseColor(b)));

/** The surfaces a text role is read on: its own subtle tint first when it has one. */
function backgroundsFor(role: string, values: Record<string, string>): { name: string; value: string }[] {
  const pairs: string[] = [];
  if (role === 'primary-foreground') pairs.push('primary');
  else if (role === 'agent-foreground') pairs.push('agent');
  else if (role === 'danger-foreground') pairs.push('danger');
  else {
    pairs.push(...SURFACES);
    const subtle = role.endsWith('-text') ? `${role.slice(0, -5)}-subtle` : null;
    if (subtle && values[subtle]) pairs.push(subtle);
  }
  return pairs.flatMap((name) => {
    const value = values[name];
    return value ? [{ name, value }] : [];
  });
}

const isTextRole = (name: string): boolean =>
  name.endsWith('-text') ||
  name.endsWith('-foreground') ||
  name === 'foreground' ||
  name === 'muted-foreground' ||
  name === 'subtle-foreground';

function Ratio({ value }: { value: number }) {
  const tone = value >= 4.5 ? 'text-success-text' : value >= 3 ? 'text-warning-text' : 'text-danger-text';
  return <span className={`font-mono tabular-nums ${tone}`}>{value.toFixed(2)}</span>;
}

function Swatch({ value, role, mode }: { value: string | undefined; role: string; mode: Mode }) {
  return (
    <span
      data-testid={`swatch-${role}-${mode}`}
      title={value}
      className="inline-block size-6 shrink-0 rounded-md border border-border"
      style={value ? { backgroundColor: value } : undefined}
    />
  );
}

export function TokensPage({ theme, mode }: { theme: ThemeId; mode: Mode }) {
  const values: Record<Mode, Record<string, string>> = {
    dark: effective(theme, 'dark'),
    light: effective(theme, 'light'),
  };
  return (
    <div className="space-y-10" data-page="tokens">
      <div className="space-y-2">
        <Heading as="h1" size="xl">
          Tokens
        </Heading>
        <Lead>
          Every role of the contract with its effective value in each mode (the defaults, overridden by the
          theme, derived roles recomputed). The live swatch reads the CSS variable of the current mode; the
          dark and light swatches are the values computed by <Code>effectiveTokens()</Code>. Contrast is the
          WCAG ratio measured with <Code>@graalsystems/tokens/color</Code> in the mode being shown.
        </Lead>
      </div>
      {FAMILIES.map((family) => {
        const rows = ROLES.filter((role) => role.family === family.id);
        return (
          <Block key={family.id} title={family.label}>
            <div className="overflow-x-auto rounded-xl ring-1 ring-border">
              <table className="w-full text-left text-table">
                <thead className="bg-surface-1 text-caption text-muted-foreground">
                  <tr>
                    <th className="px-3 py-2 font-medium">Role</th>
                    <th className="px-3 py-2 font-medium">Live</th>
                    {MODES.map((m) => (
                      <th key={m} className="px-3 py-2 font-medium">
                        {m}
                      </th>
                    ))}
                    <th className="px-3 py-2 font-medium">Contrast ({mode})</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((role) => {
                    const measured = isTextRole(role.name)
                      ? backgroundsFor(role.name, values[mode]).flatMap(({ name, value }) => {
                          const fg = values[mode][role.name];
                          return fg ? [{ name, ratio: ratio(fg, value) }] : [];
                        })
                      : [];
                    return (
                      <tr key={role.name} data-role={role.name} className="border-t border-border align-top">
                        <td className="px-3 py-2">
                          <div className="font-mono text-foreground">{role.name}</div>
                          <div className="max-w-xs text-2xs text-muted-foreground">{role.description}</div>
                        </td>
                        <td className="px-3 py-2">
                          <span
                            data-testid={`live-${role.name}`}
                            className="inline-block size-6 shrink-0 rounded-md border border-border"
                            style={{ backgroundColor: `var(--g-${role.name})` }}
                          />
                        </td>
                        {MODES.map((m) => (
                          <td key={m} className="px-3 py-2">
                            <div className="flex items-center gap-2">
                              <Swatch value={values[m][role.name]} role={role.name} mode={m} />
                              <span className="font-mono text-2xs text-muted-foreground">
                                {values[m][role.name] ?? (role.overridable ? '' : 'fixed')}
                              </span>
                            </div>
                          </td>
                        ))}
                        <td className="px-3 py-2">
                          <div className="flex flex-wrap gap-x-4 gap-y-1 text-2xs text-muted-foreground">
                            {measured.map((item) => (
                              <span key={item.name}>
                                on {item.name} <Ratio value={item.ratio} />
                              </span>
                            ))}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </Block>
        );
      })}
    </div>
  );
}

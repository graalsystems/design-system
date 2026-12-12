// SPDX-License-Identifier: Apache-2.0
import type { NormaliseOptions, ResolvedTheme, SourceTheme, Violation } from './api.js';
import { isPlainObject, LEGACY_NAMES, LEGACY_PRIORITY, type LegacySource } from './model.js';
import { violation } from './violations.js';

interface Candidate {
  name: string;
  value: unknown;
  rank: number;
}

/**
 * Rename legacy token names to graal roles, per mode, and lower-case every colour. See api.ts.
 * `accent`, `danger` and `info` mean different things in graal, shadcn and tranibor: a theme that
 * carries `schema_version` is already in graal names and is never renamed under `auto`.
 */
export function normaliseLegacy<T extends SourceTheme | ResolvedTheme>(
  theme: T,
  opts: NormaliseOptions = {},
): { theme: T; violations: Violation[] } {
  const violations: Violation[] = [];
  const out = structuredClone(theme);
  const from = opts.from ?? 'auto';
  const vocabulary: LegacySource | undefined =
    from === 'tranibor' || from === 'lacydon'
      ? from
      : from === 'auto' && (theme as { schema_version?: unknown }).schema_version === undefined
        ? 'tranibor'
        : undefined;
  const names: Readonly<Record<string, string>> = vocabulary ? LEGACY_NAMES[vocabulary] : {};
  const tokens = (out as { tokens?: unknown }).tokens;
  if (!isPlainObject(tokens)) return { theme: out, violations };

  for (const mode of ['dark', 'light'] as const) {
    const map = tokens[mode];
    if (!isPlainObject(map)) continue;
    const candidates = new Map<string, Candidate[]>();
    for (const [name, raw] of Object.entries(map)) {
      const renamed = Object.hasOwn(names, name) ? (names[name] as string) : name;
      const list = candidates.get(renamed) ?? [];
      const rank =
        renamed === name || !vocabulary ? -1 : (LEGACY_PRIORITY[vocabulary].get(renamed) ?? []).indexOf(name);
      list.push({ name, value: typeof raw === 'string' ? raw.toLowerCase() : raw, rank });
      candidates.set(renamed, list);
      if (renamed !== name) {
        violations.push(
          violation(
            'legacy.renamed',
            `tokens.${mode}.${name}`,
            `"${name}" is a legacy name, renamed to "${renamed}"`,
            'warning',
          ),
        );
      }
    }
    const merged: Record<string, unknown> = {};
    for (const [target, list] of candidates) {
      const winner = list.reduce((best, item) => (item.rank < best.rank ? item : best));
      merged[target] = winner.value;
      if (list.some((item) => item.value !== winner.value)) {
        violations.push(
          violation(
            'legacy.conflict',
            `tokens.${mode}.${target}`,
            `${list.map((item) => `"${item.name}"`).join(', ')} all set "${target}" to different values; "${winner.name}" wins`,
            'warning',
          ),
        );
      }
    }
    tokens[mode] = merged;
  }
  return { theme: out, violations };
}

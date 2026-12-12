// SPDX-License-Identifier: Apache-2.0
import type { Violation } from './api.js';

export const violation = (
  id: string,
  path: string,
  message: string,
  severity: Violation['severity'] = 'error',
): Violation => ({ id, path, message, severity });

/** Warnings become errors (`strict`). */
export const strictly = (violations: readonly Violation[]): Violation[] =>
  violations.map((item) => (item.severity === 'warning' ? { ...item, severity: 'error' as const } : item));

/** Dotted path with brackets for array indices: `fonts.title.faces[0].src`. `theme` for the root. */
export function toPath(segments: readonly (string | number)[]): string {
  if (segments.length === 0) return 'theme';
  let out = '';
  for (const segment of segments) {
    if (typeof segment === 'number') out += `[${segment}]`;
    else out += out === '' ? segment : `.${segment}`;
  }
  return out;
}

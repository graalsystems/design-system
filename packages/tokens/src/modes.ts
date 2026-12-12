// SPDX-License-Identifier: Apache-2.0
/** The two colour modes. Without a `data-mode` attribute the mode is dark (docs/contract.md section 2). */
export const MODES = ['dark', 'light'] as const;
export type Mode = (typeof MODES)[number];

export const DEFAULT_MODE: Mode = 'dark';

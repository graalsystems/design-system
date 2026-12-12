// SPDX-License-Identifier: Apache-2.0
export const FILES: string[];
export const TRANIBOR_COLLIDING: (name: string) => boolean;
export interface Roles {
  roles: { name: string }[];
  legacy: { lacydon: Record<string, string>; tranibor: Record<string, string> };
  scales: { name: string; css: string; default: string }[];
}
export function loadRoles(): Roles;
export function traniborUtilityName(key: string): string;
export function render(roles?: Roles): Record<string, string>;
export function applySpans(text: string, spans: Record<string, string>): string;
export function expected(file: string, spans?: Record<string, string>): string;

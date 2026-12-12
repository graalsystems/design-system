// SPDX-License-Identifier: Apache-2.0
export interface Built {
  compiler: {
    sources: { base: string; pattern: string; negated: boolean }[];
    build(candidates: string[]): string;
  };
  css: string;
}
export function build(css: string, base: string, candidates?: string[]): Promise<Built>;
export function selectorClasses(compiledCss: string): Set<string>;
export function generated(css: string, base: string, candidates: string[]): Promise<Set<string>>;

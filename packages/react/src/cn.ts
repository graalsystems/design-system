// SPDX-License-Identifier: Apache-2.0
import { clsx, type ClassValue } from 'clsx';
import { extendTailwindMerge } from 'tailwind-merge';

/**
 * tailwind-merge must know the graal scale names: without them `text-table` (a size) would be taken
 * for a colour and dropped by `text-muted-foreground`, and `rounded-pill` would not conflict with
 * `rounded-lg`. Keep this list in step with the preset's `@theme` (packages/tailwind).
 */
const twMerge = extendTailwindMerge({
  extend: {
    theme: {
      text: ['2xs', 'caption', 'table', 'control', 'body'],
      radius: ['control', 'card', 'pill'],
      font: ['title'],
      ease: ['standard'],
    },
  },
});

/** Joins class names (clsx) and resolves Tailwind conflicts, the last one winning (tailwind-merge). */
export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

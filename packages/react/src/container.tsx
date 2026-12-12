// SPDX-License-Identifier: Apache-2.0
import type { HTMLAttributes } from 'react';
import { cn } from './cn.js';

/** The width of a page: centred, 1400 px at most (`wide`), with its side gutter. */
const CONTAINER_WIDTHS = {
  text: 'max-w-3xl',
  page: 'max-w-6xl',
  wide: 'max-w-[1400px]',
} as const;

export function Container({
  size = 'page',
  className,
  ...props
}: HTMLAttributes<HTMLDivElement> & { size?: keyof typeof CONTAINER_WIDTHS }) {
  return (
    <div
      data-slot="container"
      className={cn('mx-auto w-full px-4 sm:px-6', CONTAINER_WIDTHS[size], className)}
      {...props}
    />
  );
}

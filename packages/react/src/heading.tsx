// SPDX-License-Identifier: Apache-2.0
import type { ElementType, HTMLAttributes } from 'react';
import { cn } from './cn.js';

/**
 * The title role (family and weight) belongs to the theme: `--g-font-title` and
 * `--g-font-title-weight`, Geist at 600 unless the theme says otherwise; `lg` stays regular.
 */
const HEADING = {
  hero: 'font-title text-3xl leading-tight font-(weight:--g-font-title-weight) md:text-4xl',
  // A page's title: 24 px, in the title font.
  xl: 'font-title text-2xl leading-tight font-(weight:--g-font-title-weight)',
  lg: 'font-title text-xl leading-snug font-normal',
  md: 'font-title text-base leading-snug font-(weight:--g-font-title-weight)',
  sm: 'font-title text-sm leading-snug font-(weight:--g-font-title-weight)',
} as const;

export type HeadingSize = keyof typeof HEADING;

export function Heading({
  as: Tag = 'h2',
  size = 'lg',
  className,
  ...props
}: HTMLAttributes<HTMLHeadingElement> & {
  as?: ElementType;
  size?: HeadingSize;
}) {
  return (
    <Tag
      data-slot="heading"
      className={cn('tracking-tight text-foreground', HEADING[size], className)}
      {...props}
    />
  );
}

// SPDX-License-Identifier: Apache-2.0
import type { ReactNode } from 'react';
import { cn } from './cn.js';
import { Dot } from './dot.js';
import type { Tone } from './tone.js';

/**
 * The classes of a caption: small, sans, medium weight, muted, in sentence case, never uppercased.
 * For what is not an `Eyebrow`: a group's name, a panel's `h4`, a column's header.
 */
export const legendClasses = 'text-xs font-medium text-muted-foreground';

/** A caption above a title: small, muted, no frame; `tone` adds a dot. */
export function Eyebrow({
  children,
  tone,
  className,
}: {
  children: ReactNode;
  tone?: Tone;
  className?: string;
}) {
  return (
    <span data-slot="eyebrow" className={cn('inline-flex items-center gap-1.5', legendClasses, className)}>
      {tone && <Dot tone={tone} size={4} />}
      {children}
    </span>
  );
}

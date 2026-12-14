// SPDX-License-Identifier: Apache-2.0
import type { LucideIcon } from 'lucide-react';
import { cn } from './cn.js';
import { HUE_CLASSES, type Hue } from './hue.js';

/**
 * An icon on a tint of its hue: what a card, a figure or an empty state is about, seen before it is
 * read. Decorative: the words beside it say the same.
 */
export function IconTile({
  icon: Icon,
  hue,
  size = 'sm',
}: {
  icon: LucideIcon;
  hue?: Hue;
  size?: 'sm' | 'md' | 'lg';
}) {
  const classes = hue ? HUE_CLASSES[hue] : undefined;
  return (
    <span
      aria-hidden
      data-slot="icon-tile"
      data-icon-tile
      className={cn(
        'inline-flex shrink-0 items-center justify-center rounded-md border',
        { sm: 'size-6', md: 'size-8', lg: 'size-11 rounded-full' }[size],
        classes
          ? cn(classes.soft, classes.line, classes.text)
          : 'border-border bg-surface-2 text-muted-foreground',
      )}
    >
      <Icon className={{ sm: 'size-3.5', md: 'size-4', lg: 'size-5' }[size]} strokeWidth={1.75} />
    </span>
  );
}

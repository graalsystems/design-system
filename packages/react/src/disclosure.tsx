// SPDX-License-Identifier: Apache-2.0
'use client';

import type { ReactNode } from 'react';
import { cn } from './cn.js';

/**
 * A section that folds: a native `<details>`, so the keyboard and assistive technology work without
 * a script. The `summary` says the current value in one line, so a closed section still tells what
 * it holds. Closed unless `defaultOpen`; a caller that must open it itself (or know that it was
 * closed) passes `open` and `onToggle`.
 *
 * It is a client component: it builds an event handler for `onToggle`, which a server component
 * cannot hand to a DOM element.
 */
export function Disclosure({
  title,
  summary,
  defaultOpen = false,
  open,
  onToggle,
  children,
  id,
  className,
}: {
  title: ReactNode;
  summary?: ReactNode;
  defaultOpen?: boolean;
  open?: boolean;
  onToggle?: (open: boolean) => void;
  children: ReactNode;
  id?: string;
  className?: string;
}) {
  return (
    <details
      id={id}
      data-slot="disclosure"
      open={open ?? defaultOpen}
      onToggle={onToggle ? (event) => onToggle(event.currentTarget.open) : undefined}
      className={cn('group rounded-md border border-border', className)}
    >
      <summary className="flex cursor-pointer list-none flex-wrap items-baseline gap-x-3 gap-y-0.5 rounded-md px-4 py-3 text-sm marker:hidden pointer-coarse:min-h-11 [&::-webkit-details-marker]:hidden">
        <span
          aria-hidden
          className="text-muted-foreground transition-transform duration-200 group-open:rotate-90"
        >
          ›
        </span>
        <span className="font-semibold text-foreground">{title}</span>
        {summary != null && <span className="min-w-0 text-xs text-muted-foreground">{summary}</span>}
      </summary>
      <div className="space-y-3 border-t border-border p-4">{children}</div>
    </details>
  );
}

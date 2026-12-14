// SPDX-License-Identifier: Apache-2.0
import type { HTMLAttributes } from 'react';
import { cn } from './cn.js';

/** Inline code: an identifier, a path, a command, in mono on a sunken chip. */
export function Code({ className, ...props }: HTMLAttributes<HTMLElement>) {
  return (
    <code
      data-slot="code"
      className={cn('rounded-sm bg-surface-2 px-1 py-0.5 font-mono text-[0.85em] text-foreground', className)}
      {...props}
    />
  );
}

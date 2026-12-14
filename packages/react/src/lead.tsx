// SPDX-License-Identifier: Apache-2.0
import type { HTMLAttributes } from 'react';
import { cn } from './cn.js';

/** What follows a page title: a sentence, discreet. */
export function Lead({ className, ...props }: HTMLAttributes<HTMLParagraphElement>) {
  return (
    <p data-slot="lead" className={cn('max-w-3xl text-sm text-muted-foreground', className)} {...props} />
  );
}

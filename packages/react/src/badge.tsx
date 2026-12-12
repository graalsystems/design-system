// SPDX-License-Identifier: Apache-2.0
'use client';

import * as React from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from './cn.js';
import { Slot } from 'radix-ui';
import { Dot } from './dot.js';
import { TONE_PILL, TONE_TEXT, type Tone } from './tone.js';

const badgeVariants = cva(
  'group/badge inline-flex h-5 w-fit shrink-0 items-center justify-center gap-1 overflow-hidden rounded-full border border-transparent px-2 py-0.5 text-2xs font-medium whitespace-nowrap transition-all focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 has-data-[icon=inline-end]:pr-1.5 has-data-[icon=inline-start]:pl-1.5 aria-invalid:border-destructive aria-invalid:ring-destructive/20 dark:aria-invalid:ring-destructive/40 [&>svg]:pointer-events-none [&>svg]:size-3!',
  {
    variants: {
      variant: {
        default: 'bg-primary-subtle text-primary-text [a]:hover:bg-primary/25',
        secondary: 'bg-surface-2 text-muted-foreground [a]:hover:bg-surface-3',
        destructive: 'bg-danger-subtle text-danger-text focus-visible:ring-danger/30',
        success: 'bg-success-subtle text-success-text',
        info: 'bg-info-subtle text-info-text',
        warning: 'bg-warning-subtle text-warning-text',
        scheduled: 'bg-scheduled-subtle text-scheduled-text',
        agent: 'bg-agent-subtle text-agent-text',
        solid: 'bg-primary text-primary-foreground',
        outline: 'border-border text-muted-foreground [a]:hover:bg-surface-2 [a]:hover:text-foreground',
        ghost: 'text-muted-foreground hover:bg-surface-2',
        link: 'text-primary-text underline-offset-4 hover:underline',
      },
    },
    defaultVariants: {
      variant: 'default',
    },
  },
);

/**
 * `tone` dresses the badge in a tone of the console (a tinted pill with its dot, or text and dot
 * with `variant="ghost"`) and takes precedence over the colour of `variant`.
 */
function Badge({
  className,
  variant = 'default',
  tone,
  dot = true,
  asChild = false,
  children,
  ...props
}: React.ComponentProps<'span'> &
  VariantProps<typeof badgeVariants> & {
    asChild?: boolean;
    tone?: Tone;
    /** With `tone`: show the tone's dot before the content (default true). Ignored with `asChild`. */
    dot?: boolean;
  }) {
  const Comp = asChild ? Slot.Root : 'span';
  const tinted = tone !== undefined;
  const plain = tinted && variant === 'ghost';

  return (
    <Comp
      data-slot="badge"
      data-variant={variant}
      data-tone={tone}
      className={cn(
        badgeVariants({ variant: tinted ? 'outline' : variant }),
        tinted && (plain ? cn('border-transparent', TONE_TEXT[tone]) : TONE_PILL[tone]),
        className,
      )}
      {...props}
    >
      {asChild ? (
        children
      ) : (
        <>
          {tinted && dot && <Dot tone={tone} size={6} />}
          {children}
        </>
      )}
    </Comp>
  );
}

export { Badge, badgeVariants };

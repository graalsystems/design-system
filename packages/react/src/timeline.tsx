// SPDX-License-Identifier: Apache-2.0
import * as React from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from './cn.js';

/**
 * graal (outside the shadcn CLI): a vertical timeline in the manner of a run's "event history": a
 * 1 px rail, a dot coloured by state, the timestamp in mono to the left of the title.
 *
 * Two forms:
 *   - `Timeline` + `TimelineItem`: an ordered list (`<ol>`), self-contained;
 *   - `TimelineMarker`: the marker alone (dot + rail), to put in the first cell of an events table:
 *     the table row stays a `row`, the rail runs on from one row to the next. Put `relative` on the cell.
 *
 * Colour is never alone: the event's title says the state in full words.
 */
const markerDot = cva('relative z-10 inline-flex size-2 shrink-0 rounded-full ring-2', {
  variants: {
    tone: {
      neutral: 'bg-muted-foreground ring-background',
      info: 'bg-info ring-background',
      success: 'bg-success ring-background',
      danger: 'bg-danger ring-background',
      warning: 'bg-warning ring-background',
      scheduled: 'bg-scheduled ring-background',
      accent: 'bg-primary ring-background',
    },
  },
  defaultVariants: { tone: 'neutral' },
});

export type TimelineTone = NonNullable<VariantProps<typeof markerDot>['tone']>;

function Timeline({ className, ...props }: React.ComponentProps<'ol'>) {
  return <ol data-slot="timeline" className={cn('relative flex flex-col', className)} {...props} />;
}

function TimelineItem({
  tone,
  time,
  title,
  meta,
  className,
  children,
  ...props
}: Omit<React.ComponentProps<'li'>, 'title'> & {
  tone?: TimelineTone;
  /** A timestamp, already formatted (rendered in mono). */
  time?: React.ReactNode;
  title: React.ReactNode;
  /** To the right of the title: step, duration, link... */
  meta?: React.ReactNode;
}) {
  return (
    <li
      data-slot="timeline-item"
      className={cn(
        'group/timeline relative grid grid-cols-[5.5rem_1rem_1fr] gap-x-3 pb-3 last:pb-0',
        className,
      )}
      {...props}
    >
      <span className="pt-px text-right font-mono text-2xs leading-5 text-muted-foreground tabular-nums">
        {time}
      </span>
      <span className="relative flex justify-center pt-1.5" aria-hidden>
        <span className="absolute top-0 bottom-[-0.75rem] w-0.5 bg-muted-foreground/25 group-first/timeline:top-2 group-last/timeline:bottom-auto group-last/timeline:h-2" />
        <span className={markerDot({ tone })} />
      </span>
      <div className="min-w-0 space-y-1.5">
        <div className="flex min-w-0 flex-wrap items-baseline gap-x-2 leading-5">
          <span className="text-control font-medium text-foreground">{title}</span>
          {meta && <span className="text-2xs text-muted-foreground">{meta}</span>}
        </div>
        {children}
      </div>
    </li>
  );
}

function TimelineMarker({ tone, className }: { tone?: TimelineTone; className?: string }) {
  return (
    <span
      data-slot="timeline-marker"
      aria-hidden
      className={cn('absolute inset-y-0 left-4 flex w-2 items-center justify-center', className)}
    >
      <span className="absolute inset-y-0 w-0.5 bg-muted-foreground/25" />
      <span className={markerDot({ tone })} />
    </span>
  );
}

export { Timeline, TimelineItem, TimelineMarker };

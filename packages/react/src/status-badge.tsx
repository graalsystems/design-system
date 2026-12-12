// SPDX-License-Identifier: Apache-2.0
'use client';

import { cva } from 'class-variance-authority';
import {
  BanIcon,
  CheckIcon,
  ClockIcon,
  RotateCwIcon,
  SkipForwardIcon,
  XIcon,
  type LucideIcon,
} from 'lucide-react';
import type * as React from 'react';
import { cn } from './cn.js';
import { Dot } from './dot.js';
import { useLabels } from './labels.js';
import type { Tone } from './tone.js';

export const RUN_STATUSES = [
  'queued',
  'pending',
  'running',
  'succeeded',
  'failed',
  'cancelled',
  'retrying',
  'skipped',
] as const;
export type RunStatus = (typeof RUN_STATUSES)[number];

const badge = cva(
  'inline-flex h-5 shrink-0 items-center gap-1 rounded-full border px-2 text-2xs font-medium whitespace-nowrap',
  {
    variants: {
      tone: {
        neutral: 'border-border bg-surface-2 text-muted-foreground',
        info: 'border-info/25 bg-info-subtle text-info-text',
        success: 'border-success/25 bg-success-subtle text-success-text',
        danger: 'border-danger/25 bg-danger-subtle text-danger-text',
        warning: 'border-warning/25 bg-warning-subtle text-warning-text',
        scheduled: 'border-scheduled/25 bg-scheduled-subtle text-scheduled-text',
        agent: 'border-agent/25 bg-agent-subtle text-agent-text',
      },
    },
  },
);

export type StatusTone = 'neutral' | 'info' | 'success' | 'danger' | 'warning' | 'scheduled' | 'agent';

/**
 * The tone of each run status, in the manner of an orchestration console: running = blue, succeeded
 * = green, failed = red, retrying = orange, scheduled (queued, pending) = amber, cancelled / skipped
 * = grey. A product that has its own states (a workflow's, a ticket's) keeps its own table from
 * state to tone and passes the tone.
 */
export const STATUS_TONES: Record<RunStatus, StatusTone> = {
  queued: 'scheduled',
  pending: 'scheduled',
  running: 'info',
  succeeded: 'success',
  failed: 'danger',
  cancelled: 'neutral',
  retrying: 'warning',
  skipped: 'neutral',
};

/** One icon per status: colour is never alone (WCAG 1.4.1). `running` keeps its pulsing dot. */
const ICONS: Record<Exclude<RunStatus, 'running'>, LucideIcon> = {
  queued: ClockIcon,
  pending: ClockIcon,
  succeeded: CheckIcon,
  failed: XIcon,
  cancelled: BanIcon,
  retrying: RotateCwIcon,
  skipped: SkipForwardIcon,
};

/** The dot of a tone-only badge (no run status): the tone's console name. */
const DOT_TONES: Record<StatusTone, Tone> = {
  neutral: 'neutral',
  info: 'info',
  success: 'success',
  danger: 'danger',
  warning: 'warning',
  scheduled: 'scheduled',
  agent: 'agent',
};

type StatusBadgeProps = { className?: string } & (
  | {
      /** A run status: tone, icon and word come with it (the word from `useLabels().status`). */
      status: RunStatus;
      tone?: StatusTone;
      children?: React.ReactNode;
    }
  | {
      status?: undefined;
      /** A state of the product's own: the tone says its colour, `children` its word. */
      tone: StatusTone;
      children: React.ReactNode;
    }
);

/**
 * The only component allowed to show a status. A rounded pill, tinted by tone, with an icon (or a
 * dot) and the word. RUNNING = a pulsing blue dot (animation off under prefers-reduced-motion).
 * Either `status` (a run status) or `tone` + `children` (a state of the product's own).
 */
export function StatusBadge({ status, tone, children, className }: StatusBadgeProps) {
  const labels = useLabels();
  const resolved: StatusTone = tone ?? (status ? STATUS_TONES[status] : 'neutral');
  return (
    <span className={cn(badge({ tone: resolved }), className)} data-status={status} data-tone={resolved}>
      {status === 'running' ? (
        <span className="relative mx-0.5 inline-flex size-1.5 shrink-0 rounded-full bg-info" aria-hidden>
          <span className="absolute inset-0 animate-pulse-dot rounded-full bg-info motion-reduce:hidden" />
        </span>
      ) : status ? (
        <StatusIcon status={status} />
      ) : (
        <Dot tone={DOT_TONES[resolved]} size={6} className="mx-0.5" />
      )}
      {children ?? (status ? labels.status[status] : null)}
    </span>
  );
}

function StatusIcon({ status }: { status: Exclude<RunStatus, 'running'> }) {
  const Icon = ICONS[status];
  return <Icon className="size-3 shrink-0" strokeWidth={2.5} aria-hidden />;
}

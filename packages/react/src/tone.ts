// SPDX-License-Identifier: Apache-2.0

/**
 * The tones of a pill, a dot, a message or a figure: the design system's own and those of an
 * operations console's states. Written out in full, because Tailwind only generates the classes it
 * reads. The names keep the console's vocabulary (`ok`, `warn`, `running`...); the graal status
 * names (`success`, `warning`, `scheduled`) are accepted too.
 */
export type Tone =
  | 'neutral'
  | 'ink'
  | 'accent'
  | 'ok'
  | 'warn'
  | 'danger'
  | 'running'
  | 'waiting'
  | 'succeeded'
  | 'failed'
  | 'retrying'
  | 'agent'
  | 'info'
  | 'success'
  | 'warning'
  | 'scheduled';

const NEUTRAL = 'border-neutral-line bg-neutral-subtle text-neutral-text';
const SUCCESS = 'border-success-line bg-success-subtle text-success-text';
const SCHEDULED = 'border-scheduled-line bg-scheduled-subtle text-scheduled-text';
const DANGER = 'border-danger-line bg-danger-subtle text-danger-text';
const INFO = 'border-info-line bg-info-subtle text-info-text';
const WARNING = 'border-warning-line bg-warning-subtle text-warning-text';

/** A pill: a tinted background, a rule of its hue, its text (4.5:1 at least). */
export const TONE_PILL: Record<Tone, string> = {
  neutral: NEUTRAL,
  ink: 'border-input bg-surface-2 text-foreground',
  accent: 'border-primary-line bg-primary-subtle text-primary-text',
  ok: SUCCESS,
  success: SUCCESS,
  succeeded: SUCCESS,
  warn: SCHEDULED,
  waiting: SCHEDULED,
  scheduled: SCHEDULED,
  danger: DANGER,
  failed: DANGER,
  running: INFO,
  info: INFO,
  retrying: WARNING,
  warning: WARNING,
  agent: 'border-agent-line bg-agent-subtle text-agent-text',
};

/** A tone's dot: round, filled. */
export const TONE_DOT: Record<Tone, string> = {
  neutral: 'bg-neutral',
  ink: 'bg-foreground',
  accent: 'bg-primary',
  ok: 'bg-success',
  success: 'bg-success',
  succeeded: 'bg-success',
  warn: 'bg-scheduled',
  waiting: 'bg-scheduled',
  scheduled: 'bg-scheduled',
  danger: 'bg-danger',
  failed: 'bg-danger',
  running: 'bg-info',
  info: 'bg-info',
  retrying: 'bg-warning',
  warning: 'bg-warning',
  agent: 'bg-agent',
};

/** A tone's text, with no background. */
export const TONE_TEXT: Record<Tone, string> = {
  neutral: 'text-muted-foreground',
  ink: 'text-foreground',
  accent: 'text-primary-text',
  ok: 'text-success-text',
  success: 'text-success-text',
  succeeded: 'text-success-text',
  warn: 'text-scheduled-text',
  waiting: 'text-scheduled-text',
  scheduled: 'text-scheduled-text',
  danger: 'text-danger-text',
  failed: 'text-danger-text',
  running: 'text-info-text',
  info: 'text-info-text',
  retrying: 'text-warning-text',
  warning: 'text-warning-text',
  agent: 'text-agent-text',
};

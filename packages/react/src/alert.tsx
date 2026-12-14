// SPDX-License-Identifier: Apache-2.0
import type { ReactNode } from 'react';
import { cn } from './cn.js';
import { Dot } from './dot.js';
import { TONE_PILL, type Tone } from './tone.js';

/**
 * A message in the page: a tinted panel and its dot; the tone is said by the title, never by the
 * colour alone. `danger` is an `alert` (announced at once), anything else a `status`.
 */
export function Alert({
  tone = 'neutral',
  title,
  children,
  className,
}: {
  tone?: Tone;
  title?: ReactNode;
  children?: ReactNode;
  className?: string;
}) {
  return (
    <div
      data-slot="alert"
      role={tone === 'danger' || tone === 'failed' ? 'alert' : 'status'}
      className={cn('rounded-md border px-3 py-2.5 text-sm', TONE_PILL[tone], className)}
    >
      {title && (
        <p className="mb-0.5 flex items-center gap-2 font-medium">
          <Dot tone={tone} size={6} />
          {title}
        </p>
      )}
      {children && <div className={title ? 'text-muted-foreground' : undefined}>{children}</div>}
    </div>
  );
}

/** An error in the page: an `Alert` in the danger tone. */
export function ErrorNote({ children }: { children: ReactNode }) {
  return <Alert tone="danger">{children}</Alert>;
}

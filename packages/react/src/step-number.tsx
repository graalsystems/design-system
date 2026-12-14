// SPDX-License-Identifier: Apache-2.0
import { cn } from './cn.js';

/** The number of a step in a sequence (1, 2, 3): a round chip, mono digits. */
export function StepNumber({ value, className }: { value: number | string; className?: string }) {
  return (
    <span
      data-slot="step-number"
      className={cn(
        'inline-flex size-6 shrink-0 items-center justify-center rounded-full border border-input font-mono text-xs text-foreground tabular-nums',
        className,
      )}
    >
      {value}
    </span>
  );
}

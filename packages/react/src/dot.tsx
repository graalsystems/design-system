// SPDX-License-Identifier: Apache-2.0
import { cn } from './cn.js';
import { TONE_DOT, type Tone } from './tone.js';

/** A state's dot: round, filled. Decorative: the words beside it say the same. */
export function Dot({
  tone = 'ink',
  size = 6,
  className,
}: {
  tone?: Tone;
  size?: 4 | 6 | 8;
  className?: string;
}) {
  const dimension = { 4: 'size-1', 6: 'size-1.5', 8: 'size-2' }[size];
  return (
    <span
      aria-hidden
      data-slot="dot"
      className={cn('inline-block shrink-0 rounded-full', dimension, TONE_DOT[tone], className)}
    />
  );
}

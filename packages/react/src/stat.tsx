// SPDX-License-Identifier: Apache-2.0
import type { LucideIcon } from 'lucide-react';
import type { ReactNode } from 'react';
import { cn } from './cn.js';
import type { Hue } from './hue.js';
import { IconTile } from './icon-tile.js';
import { TONE_TEXT } from './tone.js';

/** A number put forward: in Geist Mono (a number is compared), aligned; its label below. */
export function Stat({
  value,
  label,
  hint,
  tone = 'ink',
  icon,
  hue,
  className,
}: {
  value: ReactNode;
  label: ReactNode;
  hint?: ReactNode;
  tone?: 'ink' | 'accent' | 'ok' | 'warn' | 'danger';
  /** What the figure measures, as an icon on its hue. */
  icon?: LucideIcon;
  hue?: Hue;
  className?: string;
}) {
  return (
    <div data-slot="stat" className={cn('space-y-1', className)}>
      {icon && (
        <div className="mb-2">
          <IconTile icon={icon} hue={hue} size="md" />
        </div>
      )}
      <div className={cn('font-mono text-2xl leading-none font-light tabular-nums', TONE_TEXT[tone])}>
        {value}
      </div>
      <span className="block text-xs text-muted-foreground">{label}</span>
      {hint != null && <p className="text-xs text-muted-foreground">{hint}</p>}
    </div>
  );
}

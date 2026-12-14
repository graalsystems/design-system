// SPDX-License-Identifier: Apache-2.0
import type { LucideIcon } from 'lucide-react';
import type { ReactNode } from 'react';
import type { Hue } from './hue.js';
import { IconTile } from './icon-tile.js';

/** An empty area that says what to do: a discreet dashed rule, a title, a sentence, an action. */
export function Empty({
  children,
  title,
  action,
  icon,
  hue,
}: {
  children?: ReactNode;
  title?: ReactNode;
  action?: ReactNode;
  /** What is absent, as an icon on its hue above the words. */
  icon?: LucideIcon;
  hue?: Hue;
}) {
  return (
    <div data-slot="empty" className="rounded-md border border-dashed border-border px-6 py-10 text-center">
      {icon && (
        <div className="mb-3 flex justify-center">
          <IconTile icon={icon} hue={hue} size="lg" />
        </div>
      )}
      {title && <p className="text-sm font-medium text-foreground">{title}</p>}
      {children && <p className="mx-auto mt-1 max-w-md text-sm text-muted-foreground">{children}</p>}
      {action && <div className="mt-4 flex justify-center">{action}</div>}
    </div>
  );
}

// SPDX-License-Identifier: Apache-2.0
import type { ReactNode } from 'react';
import { cn } from './cn.js';

/**
 * The standard page header: title, description, actions on the right. The title is light and 24 px:
 * size carries the hierarchy, not weight.
 *
 * The title keeps at least 20rem: when the actions do not fit beside it they wrap below it (an extra
 * button once squeezed the `<h1>` to a zero width, invisible, instead of sending the actions to the
 * next line).
 */
export function PageHeader({
  title,
  description,
  actions,
  meta,
  className,
}: {
  title: ReactNode;
  description?: ReactNode;
  actions?: ReactNode;
  meta?: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn('flex flex-wrap items-start justify-between gap-x-6 gap-y-3', className)}>
      <div className="min-w-0 flex-1 basis-80 space-y-1">
        <div className="flex items-center gap-2.5">
          <h1 className="truncate text-2xl leading-tight font-light text-foreground">{title}</h1>
          {meta}
        </div>
        {description && <p className="text-sm text-muted-foreground">{description}</p>}
      </div>
      {actions && <div className="flex max-w-full flex-wrap items-center justify-end gap-2">{actions}</div>}
    </div>
  );
}

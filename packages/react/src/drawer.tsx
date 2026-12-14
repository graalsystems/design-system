// SPDX-License-Identifier: Apache-2.0
'use client';

import type * as React from 'react';
import { cn } from './cn.js';
import { Sheet, SheetContent, SheetHeader, SheetTitle } from './sheet.js';

/**
 * A drawer: a modal panel on the right edge, for what one opens from a list (a new agent, a
 * catalogue). A `Sheet` underneath: the focus stays inside, Escape closes it, the page behind is
 * inert. The close button and its accessible name come from `SheetContent` and the labels.
 */
function Drawer({
  open,
  onClose,
  title,
  children,
  className,
}: {
  open: boolean;
  onClose: () => void;
  title: React.ReactNode;
  children?: React.ReactNode;
  className?: string;
}) {
  return (
    <Sheet
      open={open}
      onOpenChange={(next) => {
        if (!next) onClose();
      }}
    >
      <SheetContent
        side="right"
        data-slot="drawer"
        // The drawer carries a title and its content, not a separate description.
        aria-describedby={undefined}
        className={cn('w-full overflow-y-auto sm:max-w-2xl', className)}
      >
        <SheetHeader>
          <SheetTitle>{title}</SheetTitle>
        </SheetHeader>
        <div className="space-y-4 px-4 pb-4">{children}</div>
      </SheetContent>
    </Sheet>
  );
}

export { Drawer };

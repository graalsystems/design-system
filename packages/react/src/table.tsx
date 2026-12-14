// SPDX-License-Identifier: Apache-2.0
import * as React from 'react';
import { cn } from './cn.js';

function Table({ className, ...props }: React.ComponentProps<'table'>) {
  return (
    <div data-slot="table-container" className="relative w-full overflow-x-auto">
      <table data-slot="table" className={cn('w-full caption-bottom text-table', className)} {...props} />
    </div>
  );
}

function TableHeader({ className, ...props }: React.ComponentProps<'thead'>) {
  return <thead data-slot="table-header" className={cn('[&_tr]:border-b', className)} {...props} />;
}

function TableBody({ className, ...props }: React.ComponentProps<'tbody'>) {
  return <tbody data-slot="table-body" className={cn('[&_tr:last-child]:border-0', className)} {...props} />;
}

function TableFooter({ className, ...props }: React.ComponentProps<'tfoot'>) {
  return (
    <tfoot
      data-slot="table-footer"
      className={cn('border-t bg-surface-1 font-medium [&>tr]:last:border-b-0', className)}
      {...props}
    />
  );
}

function TableRow({ className, ...props }: React.ComponentProps<'tr'>) {
  return (
    <tr
      data-slot="table-row"
      // graal: a selected row takes `primary-subtle` (the accent carries the selection); a light
      // surface-2 hover at 50 %, no zebra stripes: the 1 px hairline is enough to guide the eye.
      className={cn(
        'border-b transition-colors hover:bg-surface-2/50 has-aria-expanded:bg-surface-2/50 data-[state=selected]:bg-primary-subtle',
        className,
      )}
      {...props}
    />
  );
}

function TableHead({ className, ...props }: React.ComponentProps<'th'>) {
  return (
    <th
      data-slot="table-head"
      className={cn(
        // graal: discreet headers in spaced small caps (`text-caption`), secondary text.
        'h-8 px-3 text-left align-middle text-caption whitespace-nowrap text-muted-foreground uppercase [&:has([role=checkbox])]:pr-0',
        className,
      )}
      {...props}
    />
  );
}

function TableCell({ className, ...props }: React.ComponentProps<'td'>) {
  return (
    <td
      data-slot="table-cell"
      className={cn('h-8 px-3 py-0 align-middle whitespace-nowrap [&:has([role=checkbox])]:pr-0', className)}
      {...props}
    />
  );
}

function TableCaption({ className, ...props }: React.ComponentProps<'caption'>) {
  return (
    <caption
      data-slot="table-caption"
      className={cn('mt-4 text-sm text-muted-foreground', className)}
      {...props}
    />
  );
}

/** The console's former names: `THead`, `TBody`. */
const THead = TableHeader;
const TBody = TableBody;

/** `interactive` strengthens the hover, for a row that opens something. */
function TR({ interactive, className, ...props }: React.ComponentProps<'tr'> & { interactive?: boolean }) {
  return (
    <TableRow className={cn(interactive && 'cursor-pointer hover:bg-surface-2', className)} {...props} />
  );
}

function TH({
  align = 'left',
  className,
  ...props
}: React.ComponentProps<'th'> & { align?: 'left' | 'right' }) {
  return <TableHead className={cn(align === 'right' && 'text-right', className)} {...props} />;
}

function TD({
  align = 'left',
  className,
  ...props
}: React.ComponentProps<'td'> & { align?: 'left' | 'right' }) {
  return <TableCell className={cn(align === 'right' && 'text-right', className)} {...props} />;
}

export {
  THead,
  TBody,
  TR,
  TH,
  TD,
  Table,
  TableHeader,
  TableBody,
  TableFooter,
  TableHead,
  TableRow,
  TableCell,
  TableCaption,
};

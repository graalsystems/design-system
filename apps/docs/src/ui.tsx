// SPDX-License-Identifier: Apache-2.0
import type { ReactNode } from 'react';
import { Heading, cn } from '@graalsystems/react';

/** A titled block of a page. */
export function Block({
  title,
  note,
  children,
  className,
}: {
  title: ReactNode;
  note?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section className={cn('space-y-3', className)}>
      <div className="space-y-1">
        <Heading as="h3" size="md">
          {title}
        </Heading>
        {note && <p className="max-w-3xl text-sm text-muted-foreground">{note}</p>}
      </div>
      {children}
    </section>
  );
}

/** A row of demos that wraps. */
export function Row({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cn('flex flex-wrap items-center gap-3', className)}>{children}</div>;
}

/** A small caption above a demo. */
export function Cap({ children }: { children: ReactNode }) {
  return <span className="block font-mono text-2xs text-subtle-foreground">{children}</span>;
}

/** A demo and its caption. */
export function Demo({ label, children }: { label: ReactNode; children: ReactNode }) {
  return (
    <div className="space-y-1.5">
      <Cap>{label}</Cap>
      <div className="flex flex-wrap items-center gap-2">{children}</div>
    </div>
  );
}

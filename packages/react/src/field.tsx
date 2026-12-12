// SPDX-License-Identifier: Apache-2.0
'use client';

import { useId, type ReactNode } from 'react';
import { cn } from './cn.js';
import { Label } from './label.js';

/**
 * A complete field: label, control, help or error, all tied to the control (`htmlFor`,
 * `aria-describedby`): a screen reader announces them together. The control is a render prop that
 * receives the ids to spread on it.
 */
export function Field({
  label,
  hint,
  error,
  children,
  className,
}: {
  label: ReactNode;
  hint?: ReactNode;
  error?: ReactNode;
  children: (props: { id: string; 'aria-describedby'?: string; 'aria-invalid'?: boolean }) => ReactNode;
  className?: string;
}) {
  const id = useId();
  const messageId = `${id}-message`;
  const message = error ?? hint;
  return (
    <div data-slot="field" className={cn('space-y-1.5', className)}>
      <Label htmlFor={id} className="text-xs font-normal text-muted-foreground">
        {label}
      </Label>
      {children({
        id,
        'aria-describedby': message ? messageId : undefined,
        'aria-invalid': error ? true : undefined,
      })}
      {message && (
        <p id={messageId} className={cn('text-xs', error ? 'text-danger-text' : 'text-muted-foreground')}>
          {message}
        </p>
      )}
    </div>
  );
}

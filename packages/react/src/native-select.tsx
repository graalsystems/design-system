// SPDX-License-Identifier: Apache-2.0
import * as React from 'react';
import { ChevronDownIcon } from 'lucide-react';
import { cn } from './cn.js';
import { inputClasses } from './input.js';

/**
 * A native `<select>` in the look of `Input`: for a short list in a form, where the platform's own
 * picker is the better control (a phone, a long list). For a styled popover use `Select`.
 */
const NativeSelect = React.forwardRef<HTMLSelectElement, React.ComponentProps<'select'>>(
  function NativeSelect({ className, children, ...props }, ref) {
    return (
      <div data-slot="native-select-wrapper" className="relative w-full">
        <select
          ref={ref}
          data-slot="native-select"
          className={cn(inputClasses, 'appearance-none pr-8', className)}
          {...props}
        >
          {children}
        </select>
        <ChevronDownIcon
          aria-hidden
          className="pointer-events-none absolute top-1/2 right-2.5 size-4 -translate-y-1/2 text-muted-foreground"
        />
      </div>
    );
  },
);

export { NativeSelect };

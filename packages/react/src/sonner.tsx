// SPDX-License-Identifier: Apache-2.0
'use client';

import { CircleCheckIcon, InfoIcon, Loader2Icon, OctagonXIcon, TriangleAlertIcon } from 'lucide-react';
import type * as React from 'react';
import { Toaster as Sonner, type ToasterProps } from 'sonner';

// Adapted for graal: the mode comes from the `theme` prop (no next-themes, no theme hook), colours
// are roles. The product passes its current mode; `system` follows the operating system.
const Toaster = ({ theme = 'system', ...props }: ToasterProps) => {
  return (
    <Sonner
      theme={theme}
      className="toaster group"
      icons={{
        success: <CircleCheckIcon className="size-4 text-success" />,
        info: <InfoIcon className="size-4 text-info" />,
        warning: <TriangleAlertIcon className="size-4 text-warning" />,
        error: <OctagonXIcon className="size-4 text-danger" />,
        loading: <Loader2Icon className="size-4 animate-spin" />,
      }}
      style={
        {
          '--normal-bg': 'var(--g-popover)',
          '--normal-text': 'var(--g-foreground)',
          '--normal-border': 'var(--g-border)',
          '--border-radius': 'var(--g-radius-surface)',
        } as React.CSSProperties
      }
      toastOptions={{
        classNames: {
          toast: 'cn-toast shadow-lg! text-sm!',
          description: 'text-muted-foreground!',
        },
      }}
      {...props}
    />
  );
};

export { Toaster };
// The props type, so that a product wraps the Toaster without depending on `sonner` itself.
export type { ToasterProps };
// Re-exported so that an application triggers toasts without depending on `sonner` itself.
export { toast } from 'sonner';

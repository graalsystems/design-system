// SPDX-License-Identifier: Apache-2.0
'use client';

import * as React from 'react';
import { CheckIcon, CopyIcon } from 'lucide-react';
import { toast } from 'sonner';
import { cn } from './cn.js';
import { useLabels } from './labels.js';
import { Button } from './button.js';

/**
 * graal (outside the shadcn CLI): a read-only code block, for a run's input / output, JSON, a
 * Dockerfile, a certificate, a command. A discreet header (small-caps label, Copy button), a body in
 * Geist Mono on surface-1, a 1 px border, no shadow.
 *
 * The remaining props (`data-testid` included) go on the `<pre>`: a test that reads the block's text
 * reads the code only, never the label nor the button.
 */
function CodeBlock({
  code,
  label,
  copyable = true,
  wrap = false,
  maxHeight,
  className,
  ...props
}: Omit<React.ComponentProps<'pre'>, 'children'> & {
  code: string;
  /** Already translated ("Input", "Response", "Dockerfile"...). */
  label?: React.ReactNode;
  copyable?: boolean;
  /** Wrap lines (certificates, long commands) instead of scrolling sideways. */
  wrap?: boolean;
  /** A maximum-height class (`max-h-80`...); the block scrolls beyond it. */
  maxHeight?: string;
}) {
  const labels = useLabels();
  const [copied, setCopied] = React.useState(false);

  const copy = () =>
    void navigator.clipboard.writeText(code).then(
      () => {
        setCopied(true);
        window.setTimeout(() => setCopied(false), 1500);
      },
      () => toast.error(labels.copyFailed),
    );

  const hasHeader = label !== undefined || copyable;

  return (
    <div data-slot="code-block" className="overflow-hidden rounded-lg border bg-surface-1">
      {hasHeader && (
        <div className="flex h-8 items-center justify-between gap-2 border-b bg-surface-2/50 pr-1 pl-3">
          <span className="truncate text-caption text-muted-foreground uppercase">{label}</span>
          {copyable && (
            <Button
              variant="ghost"
              size="icon-xs"
              onClick={copy}
              aria-label={copied ? labels.copied : labels.copy}
            >
              {copied ? <CheckIcon className="text-success-text" /> : <CopyIcon />}
            </Button>
          )}
        </div>
      )}
      <pre
        data-slot="code-block-content"
        className={cn(
          'overflow-auto p-3 font-mono text-xs leading-5 text-foreground',
          wrap ? 'break-all whitespace-pre-wrap' : 'whitespace-pre',
          maxHeight,
          className,
        )}
        {...props}
      >
        {code}
      </pre>
    </div>
  );
}

export { CodeBlock };

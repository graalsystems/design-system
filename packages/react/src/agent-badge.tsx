// SPDX-License-Identifier: Apache-2.0
'use client';

import { SparklesIcon } from 'lucide-react';
import { cn } from './cn.js';
import { useLabels } from './labels.js';
import { Tooltip, TooltipContent, TooltipTrigger } from './tooltip.js';

/** The violet "Agent" badge: marks any resource or action that comes from an AI agent (MCP). */
export function AgentBadge({ className, client }: { className?: string; client?: string }) {
  const labels = useLabels();
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <span
          className={cn(
            'inline-flex h-5 shrink-0 items-center gap-1 rounded-full bg-agent-subtle px-1.5 text-2xs font-medium text-agent-text',
            className,
          )}
        >
          <SparklesIcon className="size-3" aria-hidden />
          {labels.agentBadge}
        </span>
      </TooltipTrigger>
      <TooltipContent>
        {labels.agentCreatedBy}
        {client ? ` · ${labels.agentVia(client)}` : ''}
      </TooltipContent>
    </Tooltip>
  );
}

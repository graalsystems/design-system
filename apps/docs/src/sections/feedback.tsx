// SPDX-License-Identifier: Apache-2.0
/* eslint-disable react-refresh/only-export-components -- a section file exports its demos as data. */
import { useEffect } from 'react';
import { InboxIcon, SearchXIcon, ServerIcon, TimerIcon, UsersIcon } from 'lucide-react';
import { toast } from '@graalsystems/react/sonner';
import {
  Alert,
  Button,
  Empty,
  ErrorNote,
  Skeleton,
  Spinner,
  Stat,
  Tooltip,
  TooltipContent,
  TooltipTrigger,
  type Tone,
} from '@graalsystems/react';
import { useUrlState } from '../state.js';
import { Block, Row } from '../ui.js';
import type { Section } from './types.js';

const ALERT_TONES: Tone[] = ['neutral', 'info', 'success', 'warning', 'scheduled', 'agent', 'danger'];

function AlertSection() {
  return (
    <div className="max-w-2xl space-y-3">
      {ALERT_TONES.map((tone) => (
        <Alert key={tone} tone={tone} title={`A ${tone} message`}>
          The tone is said by the title, never by the colour alone.
        </Alert>
      ))}
      <Alert tone="info">Without a title.</Alert>
      <ErrorNote>An ErrorNote is an alert in the danger tone.</ErrorNote>
    </div>
  );
}

function EmptySection() {
  return (
    <div className="grid max-w-3xl gap-4 sm:grid-cols-2">
      <Empty title="Nothing here yet" action={<Button size="sm">Create one</Button>}>
        Runs appear here as soon as an agent starts one.
      </Empty>
      <Empty icon={InboxIcon} hue={3} title="Inbox is empty">
        An empty state with an icon on its hue.
      </Empty>
      <Empty icon={SearchXIcon} title="No result">
        Without a hue the icon is neutral.
      </Empty>
    </div>
  );
}

function SkeletonSection() {
  return (
    <div className="max-w-sm space-y-3">
      <Skeleton className="h-4 w-3/4" />
      <Skeleton className="h-4 w-1/2" />
      <Skeleton className="h-24 w-full" />
      <Skeleton className="size-10 rounded-full" />
    </div>
  );
}

function SpinnerSection() {
  return (
    <Row>
      <Spinner />
      <Spinner className="size-6" />
      <Spinner className="size-8 text-primary-text" />
    </Row>
  );
}

function StatSection() {
  return (
    <div className="grid max-w-3xl grid-cols-2 gap-6 sm:grid-cols-5">
      <Stat value="1,284" label="Runs" />
      <Stat value="98.2%" label="Success" tone="ok" hint="last 7 days" />
      <Stat value="12" label="Waiting" tone="warn" icon={TimerIcon} hue={4} />
      <Stat value="3" label="Failed" tone="danger" icon={ServerIcon} hue={2} />
      <Stat value="42" label="Agents" tone="accent" icon={UsersIcon} hue={6} />
    </div>
  );
}

function SonnerSection() {
  const { open } = useUrlState();
  useEffect(() => {
    if (!open) return undefined;
    const ids = [
      toast('A plain toast', { description: 'With a description.' }),
      toast.success('Saved'),
      toast.info('Heads up'),
      toast.warning('Careful'),
      toast.error('Something failed'),
    ];
    return () => {
      for (const id of ids) toast.dismiss(id);
    };
  }, [open]);
  return (
    <div className="space-y-3">
      <Row>
        <Button
          variant="outline"
          onClick={() => toast('A plain toast', { description: 'With a description.' })}
        >
          Toast
        </Button>
        <Button variant="outline" onClick={() => toast.success('Saved')}>
          Success
        </Button>
        <Button variant="outline" onClick={() => toast.error('Something failed')}>
          Error
        </Button>
      </Row>
      <p className="text-xs text-muted-foreground">The Toaster is mounted once, at the root of this app.</p>
    </div>
  );
}

function TooltipSection() {
  const { open } = useUrlState();
  return (
    <Block title="Tooltip" note="Hover or focus the buttons.">
      <Row>
        <Tooltip {...(open ? { defaultOpen: true } : {})}>
          <TooltipTrigger asChild>
            <Button variant="outline">Hover me</Button>
          </TooltipTrigger>
          <TooltipContent>A short explanation</TooltipContent>
        </Tooltip>
        <Tooltip>
          <TooltipTrigger asChild>
            <Button variant="outline">Another one</Button>
          </TooltipTrigger>
          <TooltipContent side="bottom">Below</TooltipContent>
        </Tooltip>
      </Row>
    </Block>
  );
}

export const FEEDBACK: Section[] = [
  { id: 'alert', title: 'Alert', group: 'Feedback', render: () => <AlertSection /> },
  { id: 'empty', title: 'Empty', group: 'Feedback', render: () => <EmptySection /> },
  { id: 'skeleton', title: 'Skeleton', group: 'Feedback', render: () => <SkeletonSection /> },
  { id: 'spinner', title: 'Spinner', group: 'Feedback', render: () => <SpinnerSection /> },
  { id: 'stat', title: 'Stat', group: 'Feedback', render: () => <StatSection /> },
  { id: 'sonner', title: 'Toaster', group: 'Feedback', render: () => <SonnerSection /> },
  { id: 'tooltip', title: 'Tooltip', group: 'Feedback', render: () => <TooltipSection /> },
];

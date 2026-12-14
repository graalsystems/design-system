// SPDX-License-Identifier: Apache-2.0
/* eslint-disable react-refresh/only-export-components -- a section file exports its demos as data. */
import { ActivityIcon, DatabaseIcon, UserIcon } from 'lucide-react';
import {
  Avatar,
  AvatarBadge,
  AvatarFallback,
  AvatarGroup,
  AvatarGroupCount,
  Badge,
  Button,
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
  CardWithHeader,
  CodeBlock,
  ScrollArea,
  StatusBadge,
  TBody,
  TD,
  TH,
  THead,
  TR,
  Table,
  TableBody,
  TableCaption,
  TableCell,
  TableFooter,
  TableHead,
  TableHeader,
  TableRow,
  Timeline,
  TimelineItem,
  TimelineMarker,
  type TimelineTone,
} from '@graalsystems/react';
import { Block, Demo } from '../ui.js';
import type { Section } from './types.js';

function AvatarSection() {
  return (
    <div className="space-y-4">
      <Demo label="sizes">
        {(['sm', 'default', 'lg'] as const).map((size) => (
          <Avatar key={size} size={size}>
            <AvatarFallback>AB</AvatarFallback>
          </Avatar>
        ))}
        <Avatar>
          <AvatarFallback>
            <UserIcon className="size-4" />
          </AvatarFallback>
          <AvatarBadge />
        </Avatar>
      </Demo>
      <Demo label="group">
        <AvatarGroup>
          <Avatar>
            <AvatarFallback>AB</AvatarFallback>
          </Avatar>
          <Avatar>
            <AvatarFallback>CD</AvatarFallback>
          </Avatar>
          <AvatarGroupCount>+3</AvatarGroupCount>
        </AvatarGroup>
      </Demo>
    </div>
  );
}

function CardSection() {
  return (
    <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
      <Card>
        <CardHeader>
          <CardTitle>Card</CardTitle>
          <CardDescription>A description under the title.</CardDescription>
          <CardAction>
            <Badge>New</Badge>
          </CardAction>
        </CardHeader>
        <CardContent>The content of the card.</CardContent>
        <CardFooter className="border-t border-border py-3">
          <Button size="sm">Action</Button>
        </CardFooter>
      </Card>
      <Card size="sm">
        <CardHeader>
          <CardTitle>Small card</CardTitle>
          <CardDescription>size sm</CardDescription>
        </CardHeader>
        <CardContent>Tighter spacing.</CardContent>
      </Card>
      <CardWithHeader
        eyebrow="Eyebrow"
        title="CardWithHeader"
        icon={ActivityIcon}
        hue={4}
        action={<Button size="xs">Open</Button>}
      >
        <CardContent>Title, eyebrow, icon and action as props.</CardContent>
      </CardWithHeader>
      <CardWithHeader title="Interactive" interactive icon={DatabaseIcon} hue={7}>
        <CardContent>A card that is a link strengthens its border on hover.</CardContent>
      </CardWithHeader>
      {(['none', 'sm', 'lg'] as const).map((padding) => (
        <CardWithHeader key={padding} title={`padding ${padding}`} padding={padding}>
          <CardContent>Content</CardContent>
        </CardWithHeader>
      ))}
    </div>
  );
}

const ROWS = [
  { id: 'run_01', agent: 'Reviewer', status: 'succeeded', ms: 1240 },
  { id: 'run_02', agent: 'Planner', status: 'running', ms: 310 },
  { id: 'run_03', agent: 'Reviewer', status: 'failed', ms: 8800 },
] as const;

function TableSection() {
  return (
    <div className="space-y-6">
      <Block title="Table">
        <Table>
          <TableCaption>Recent runs</TableCaption>
          <TableHeader>
            <TableRow>
              <TableHead>Run</TableHead>
              <TableHead>Agent</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="text-right">Duration</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {ROWS.map((row) => (
              <TableRow key={row.id}>
                <TableCell className="font-mono">{row.id}</TableCell>
                <TableCell>{row.agent}</TableCell>
                <TableCell>
                  <StatusBadge status={row.status} />
                </TableCell>
                <TableCell className="text-right font-mono">{row.ms} ms</TableCell>
              </TableRow>
            ))}
          </TableBody>
          <TableFooter>
            <TableRow>
              <TableCell colSpan={3}>Total</TableCell>
              <TableCell className="text-right font-mono">10 350 ms</TableCell>
            </TableRow>
          </TableFooter>
        </Table>
      </Block>
      <Block title="THead, TBody, TR, TH, TD" note="The console's names; TR can be interactive.">
        <Table>
          <THead>
            <TR>
              <TH>Run</TH>
              <TH align="right">Duration</TH>
            </TR>
          </THead>
          <TBody>
            {ROWS.map((row) => (
              <TR key={row.id} interactive>
                <TD className="font-mono">{row.id}</TD>
                <TD align="right" className="font-mono">
                  {row.ms} ms
                </TD>
              </TR>
            ))}
          </TBody>
        </Table>
      </Block>
    </div>
  );
}

const EVENTS: { tone: TimelineTone; title: string; time: string }[] = [
  { tone: 'info', title: 'Run started', time: '09:30:00' },
  { tone: 'scheduled', title: 'Waiting for approval', time: '09:30:04' },
  { tone: 'success', title: 'Approved', time: '09:31:12' },
  { tone: 'warning', title: 'Retrying the step', time: '09:31:40' },
  { tone: 'danger', title: 'Step failed', time: '09:32:02' },
  { tone: 'accent', title: 'Handed to an agent', time: '09:32:10' },
  { tone: 'neutral', title: 'Closed', time: '09:32:30' },
];

function TimelineSection() {
  return (
    <div className="max-w-xl space-y-6">
      <Timeline>
        {EVENTS.map((event) => (
          <TimelineItem
            key={event.title}
            tone={event.tone}
            time={event.time}
            title={event.title}
            meta="step 2"
          />
        ))}
      </Timeline>
      <Block title="TimelineMarker" note="The marker alone, in the first cell of a table.">
        <Table>
          <TableBody>
            {EVENTS.slice(0, 3).map((event) => (
              <TableRow key={event.title}>
                <TableCell className="relative w-10">
                  <TimelineMarker tone={event.tone} />
                </TableCell>
                <TableCell>{event.title}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </Block>
    </div>
  );
}

function ScrollAreaSection() {
  return (
    <ScrollArea className="h-48 w-72 rounded-lg border border-border">
      <div className="space-y-2 p-3 text-sm">
        {Array.from({ length: 24 }, (_, index) => (
          <div key={index} className="text-muted-foreground">
            Line {index + 1} of a long list
          </div>
        ))}
      </div>
    </ScrollArea>
  );
}

const SAMPLE = `{
  "run": "run_01",
  "agent": "Reviewer",
  "status": "succeeded"
}`;

function CodeBlockSection() {
  return (
    <div className="max-w-xl space-y-4">
      <CodeBlock label="Response" code={SAMPLE} />
      <CodeBlock
        label="Wrapped"
        wrap
        code="A very long command that is wrapped instead of scrolling sideways, because certificates and long commands read better that way."
      />
      <CodeBlock
        copyable={false}
        maxHeight="max-h-16"
        code={Array.from({ length: 8 }, (_, i) => `line ${i + 1}`).join('\n')}
      />
    </div>
  );
}

export const DATA: Section[] = [
  { id: 'card', title: 'Card', group: 'Data', render: () => <CardSection /> },
  { id: 'table', title: 'Table', group: 'Data', render: () => <TableSection /> },
  { id: 'timeline', title: 'Timeline', group: 'Data', render: () => <TimelineSection /> },
  { id: 'avatar', title: 'Avatar', group: 'Data', render: () => <AvatarSection /> },
  { id: 'scroll-area', title: 'ScrollArea', group: 'Data', render: () => <ScrollAreaSection /> },
  { id: 'code-block', title: 'CodeBlock', group: 'Data', render: () => <CodeBlockSection /> },
];

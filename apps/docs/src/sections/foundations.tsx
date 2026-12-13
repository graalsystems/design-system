// SPDX-License-Identifier: Apache-2.0
/* eslint-disable react-refresh/only-export-components -- a section file exports its demos as data. */
import {
  Code,
  Container,
  DEFAULT_LABELS,
  Eyebrow,
  GraalLabelsProvider,
  HUES,
  HUE_CLASSES,
  Heading,
  Kbd,
  KbdGroup,
  Lead,
  Separator,
  StatusBadge,
  TONE_DOT,
  TONE_PILL,
  TONE_TEXT,
  cn,
  legendClasses,
  useIsMobile,
  useLabels,
  type Tone,
} from '@graalsystems/react';
import { Block, Cap, Row } from '../ui.js';
import type { Section } from './types.js';

const TONES = Object.keys(TONE_PILL) as Tone[];

function ToneSection() {
  return (
    <div className="space-y-6">
      <Block
        title="TONE_PILL, TONE_DOT, TONE_TEXT"
        note="The same sixteen tones as a pill, a dot and a text."
      >
        <div className="grid gap-x-8 gap-y-2 sm:grid-cols-2 lg:grid-cols-4">
          {TONES.map((tone) => (
            <div key={tone} className="flex items-center gap-2" data-tone={tone}>
              <span className={cn('size-2 shrink-0 rounded-full', TONE_DOT[tone])} />
              <span className={cn('rounded-full border px-2 py-0.5 text-2xs', TONE_PILL[tone])}>{tone}</span>
              <span className={cn('text-xs', TONE_TEXT[tone])}>text</span>
            </div>
          ))}
        </div>
      </Block>
    </div>
  );
}

function HueSection() {
  return (
    <Block
      title="HUES, HUE_CLASSES"
      note="Eight categorical hues for identity: solid, soft, line, text, pill and stripe."
    >
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {HUES.map((hue) => {
          const classes = HUE_CLASSES[hue];
          return (
            <div
              key={hue}
              data-hue={hue}
              className={cn(
                'space-y-2 rounded-lg border-t-2 bg-surface-1 p-3 ring-1 ring-border',
                classes.stripe,
              )}
            >
              <div className="flex items-center gap-2">
                <span className={cn('size-3 rounded-full', classes.solid)} />
                <span className={cn('text-sm font-medium', classes.text)}>Hue {hue}</span>
              </div>
              <span className={cn('inline-flex rounded-full border px-2 py-0.5 text-2xs', classes.pill)}>
                pill
              </span>
              <div
                className={cn(
                  'rounded-md border px-2 py-1 text-2xs',
                  classes.soft,
                  classes.line,
                  classes.text,
                )}
              >
                soft, line, text
              </div>
            </div>
          );
        })}
      </div>
    </Block>
  );
}

function CnSection() {
  return (
    <Block
      title="cn()"
      note="clsx plus a tailwind-merge that knows the graal scale: the last conflicting class wins, text-table stays a size."
    >
      <Row>
        <div
          className={cn(
            'rounded-lg bg-surface-2 px-3 py-1.5 text-control text-muted-foreground',
            'text-foreground',
            'rounded-pill',
          )}
        >
          merged: rounded-pill and text-foreground win
        </div>
        <Code>{"cn('rounded-lg', 'rounded-pill')"}</Code>
      </Row>
    </Block>
  );
}

function LabelsProbe() {
  const labels = useLabels();
  return (
    <div className="space-y-2">
      <StatusBadge status="running" />
      <StatusBadge status="succeeded" />
      <Cap>
        close = {labels.close}, loading = {labels.loading}, agent = {labels.agentVia('client')}
      </Cap>
    </div>
  );
}

function LabelsSection() {
  return (
    <div className="space-y-4">
      <Block title="Default English labels">
        <LabelsProbe />
      </Block>
      <Block
        title="GraalLabelsProvider"
        note="A product passes its own translations; any key left out keeps its default."
      >
        <GraalLabelsProvider
          labels={{
            close: 'Dismiss',
            loading: 'Please wait',
            agentVia: (client) => `through ${client}`,
            status: { running: 'In progress', succeeded: 'Done' },
          }}
        >
          <LabelsProbe />
        </GraalLabelsProvider>
      </Block>
      <Cap>{Object.keys(DEFAULT_LABELS).length} label keys</Cap>
    </div>
  );
}

function UseMobileSection() {
  const mobile = useIsMobile();
  return (
    <Block title="useIsMobile()" note="True under 768 px; the sidebar switches to its sheet.">
      <Code data-testid="is-mobile">{String(mobile)}</Code>
    </Block>
  );
}

function TypographySection() {
  return (
    <div className="space-y-6">
      <Block title="Heading">
        <div className="space-y-2">
          {(['hero', 'xl', 'lg', 'md', 'sm'] as const).map((size) => (
            <Heading key={size} size={size}>
              Heading {size}
            </Heading>
          ))}
        </div>
      </Block>
    </div>
  );
}

function LeadSection() {
  return (
    <Block title="Lead" note="What follows a page title.">
      <Lead>
        A sentence under a title, discreet and limited in width so that it stays readable on a wide screen.
      </Lead>
    </Block>
  );
}

function EyebrowSection() {
  return (
    <div className="space-y-4">
      <Block title="Eyebrow">
        <Row>
          <Eyebrow>Plain</Eyebrow>
          {(['success', 'info', 'warning', 'danger', 'agent', 'accent'] as const).map((tone) => (
            <Eyebrow key={tone} tone={tone}>
              {tone}
            </Eyebrow>
          ))}
        </Row>
      </Block>
      <Block title="legendClasses">
        <span className={legendClasses}>A group name, a column header</span>
      </Block>
    </div>
  );
}

function CodeSection() {
  return (
    <Block title="Code" note="Inline code: an identifier, a path, a command.">
      <p className="text-sm">
        Run <Code>pnpm -r build</Code> then open <Code>apps/docs/index.html</Code>.
      </p>
    </Block>
  );
}

function KbdSection() {
  return (
    <Block title="Kbd, KbdGroup">
      <Row>
        <Kbd>Esc</Kbd>
        <KbdGroup>
          <Kbd>Ctrl</Kbd>
          <Kbd>K</Kbd>
        </KbdGroup>
      </Row>
    </Block>
  );
}

function SeparatorSection() {
  return (
    <Block title="Separator">
      <div className="max-w-sm space-y-3">
        <span className="text-sm">Above</span>
        <Separator />
        <div className="flex h-6 items-center gap-3 text-sm">
          <span>Left</span>
          <Separator orientation="vertical" />
          <span>Right</span>
        </div>
      </div>
    </Block>
  );
}

function ContainerSection() {
  return (
    <Block title="Container" note="text, page and wide widths; centred with a gutter.">
      <div className="space-y-2">
        {(['text', 'page', 'wide'] as const).map((width) => (
          <Container key={width} size={width}>
            <div className="rounded-md border border-dashed border-border px-3 py-2 text-2xs text-muted-foreground">
              Container {width}
            </div>
          </Container>
        ))}
      </div>
    </Block>
  );
}

export const FOUNDATIONS: Section[] = [
  { id: 'tone', title: 'Tone', group: 'Foundations', render: () => <ToneSection /> },
  { id: 'hue', title: 'Hue', group: 'Foundations', render: () => <HueSection /> },
  { id: 'cn', title: 'cn', group: 'Foundations', render: () => <CnSection /> },
  { id: 'labels', title: 'Labels', group: 'Foundations', render: () => <LabelsSection /> },
  { id: 'use-mobile', title: 'useIsMobile', group: 'Foundations', render: () => <UseMobileSection /> },
  { id: 'heading', title: 'Heading', group: 'Typography', render: () => <TypographySection /> },
  { id: 'lead', title: 'Lead', group: 'Typography', render: () => <LeadSection /> },
  { id: 'eyebrow', title: 'Eyebrow', group: 'Typography', render: () => <EyebrowSection /> },
  { id: 'code', title: 'Code', group: 'Typography', render: () => <CodeSection /> },
  { id: 'kbd', title: 'Kbd', group: 'Typography', render: () => <KbdSection /> },
  { id: 'separator', title: 'Separator', group: 'Layout', render: () => <SeparatorSection /> },
  { id: 'container', title: 'Container', group: 'Layout', render: () => <ContainerSection /> },
];

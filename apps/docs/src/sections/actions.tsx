// SPDX-License-Identifier: Apache-2.0
/* eslint-disable react-refresh/only-export-components -- a section file exports its demos as data. */
import { ArrowRightIcon, BoldIcon, ItalicIcon, PlusIcon, TrashIcon, UnderlineIcon } from 'lucide-react';
import {
  Badge,
  Button,
  RUN_STATUSES,
  STATUS_TONES,
  StatusBadge,
  Toggle,
  ToggleGroup,
  ToggleGroupItem,
  buttonClasses,
  type StatusTone,
  type Tone,
} from '@graalsystems/react';
import { Block, Demo, Row } from '../ui.js';
import type { Section } from './types.js';

const VARIANTS = [
  'default',
  'primary',
  'accent',
  'outline',
  'secondary',
  'ghost',
  'destructive',
  'danger',
  'agent',
  'link',
] as const;
const SIZES = ['xs', 'sm', 'default', 'md', 'lg'] as const;
const ICON_SIZES = ['icon-xs', 'icon-sm', 'icon', 'icon-lg'] as const;

function ButtonSection() {
  return (
    <div className="space-y-6">
      <Block title="Variants">
        <Row>
          {VARIANTS.map((variant) => (
            <Button key={variant} variant={variant}>
              {variant}
            </Button>
          ))}
        </Row>
      </Block>
      <Block title="Sizes">
        <Row>
          {SIZES.map((size) => (
            <Button key={size} size={size}>
              {size}
            </Button>
          ))}
          {ICON_SIZES.map((size) => (
            <Button key={size} size={size} variant="outline" aria-label={size}>
              <PlusIcon />
            </Button>
          ))}
        </Row>
      </Block>
      <Block title="States and icons">
        <Row>
          <Button disabled>Disabled</Button>
          <Button variant="outline" disabled>
            Disabled
          </Button>
          <Button aria-invalid>Invalid</Button>
          <Button>
            <PlusIcon data-icon="inline-start" />
            Start icon
          </Button>
          <Button variant="outline">
            End icon
            <ArrowRightIcon data-icon="inline-end" />
          </Button>
          <Button variant="destructive">
            <TrashIcon data-icon="inline-start" />
            Delete
          </Button>
          <Button asChild variant="link">
            <a href="#button">As a link</a>
          </Button>
          <a className={buttonClasses('secondary', 'sm')} href="#button">
            buttonClasses()
          </a>
        </Row>
      </Block>
    </div>
  );
}

function ToggleSection() {
  return (
    <div className="space-y-4">
      {(['default', 'outline'] as const).map((variant) => (
        <Demo key={variant} label={`variant ${variant}`}>
          {(['sm', 'default', 'lg'] as const).map((size) => (
            <Toggle key={size} variant={variant} size={size} aria-label={`Bold ${size}`}>
              <BoldIcon />
            </Toggle>
          ))}
          <Toggle variant={variant} defaultPressed aria-label="Pressed">
            <ItalicIcon />
            Pressed
          </Toggle>
          <Toggle variant={variant} disabled>
            Disabled
          </Toggle>
        </Demo>
      ))}
    </div>
  );
}

function ToggleGroupSection() {
  return (
    <div className="space-y-4">
      {(['default', 'outline'] as const).map((variant) => (
        <Demo key={variant} label={`variant ${variant}, multiple`}>
          <ToggleGroup type="multiple" variant={variant} defaultValue={['bold']}>
            <ToggleGroupItem value="bold" aria-label="Bold">
              <BoldIcon />
            </ToggleGroupItem>
            <ToggleGroupItem value="italic" aria-label="Italic">
              <ItalicIcon />
            </ToggleGroupItem>
            <ToggleGroupItem value="underline" aria-label="Underline">
              <UnderlineIcon />
            </ToggleGroupItem>
          </ToggleGroup>
        </Demo>
      ))}
      <Demo label="single, spacing 0, size sm">
        <ToggleGroup type="single" variant="outline" size="sm" spacing={0} defaultValue="day">
          {['day', 'week', 'month'].map((value) => (
            <ToggleGroupItem key={value} value={value}>
              {value}
            </ToggleGroupItem>
          ))}
        </ToggleGroup>
      </Demo>
    </div>
  );
}

const BADGE_VARIANTS = [
  'default',
  'secondary',
  'destructive',
  'success',
  'info',
  'warning',
  'scheduled',
  'agent',
  'solid',
  'outline',
  'ghost',
  'link',
] as const;
const BADGE_TONES: Tone[] = [
  'neutral',
  'ink',
  'accent',
  'ok',
  'warn',
  'danger',
  'running',
  'waiting',
  'succeeded',
  'failed',
  'retrying',
  'agent',
  'info',
  'success',
  'warning',
  'scheduled',
];

function BadgeSection() {
  return (
    <div className="space-y-6">
      <Block title="Variants">
        <Row>
          {BADGE_VARIANTS.map((variant) => (
            <Badge key={variant} variant={variant}>
              {variant}
            </Badge>
          ))}
        </Row>
      </Block>
      <Block
        title="Tones"
        note="A tinted pill with its dot; the ghost variant keeps the text and the dot only."
      >
        <Row>
          {BADGE_TONES.map((tone) => (
            <Badge key={tone} tone={tone}>
              {tone}
            </Badge>
          ))}
        </Row>
        <Row>
          {BADGE_TONES.map((tone) => (
            <Badge key={tone} tone={tone} variant="ghost">
              {tone}
            </Badge>
          ))}
        </Row>
      </Block>
    </div>
  );
}

const STATUS_TONE_LIST: StatusTone[] = Array.from(new Set(Object.values(STATUS_TONES))).concat('agent');

function StatusBadgeSection() {
  return (
    <div className="space-y-6">
      <Block title="Run statuses">
        <Row>
          {RUN_STATUSES.map((status) => (
            <StatusBadge key={status} status={status} />
          ))}
        </Row>
      </Block>
      <Block title="Own states, by tone">
        <Row>
          {STATUS_TONE_LIST.map((tone) => (
            <StatusBadge key={tone} tone={tone}>
              {tone}
            </StatusBadge>
          ))}
        </Row>
      </Block>
    </div>
  );
}

export const ACTIONS: Section[] = [
  { id: 'button', title: 'Button', group: 'Actions', render: () => <ButtonSection /> },
  { id: 'toggle', title: 'Toggle', group: 'Actions', render: () => <ToggleSection /> },
  { id: 'toggle-group', title: 'ToggleGroup', group: 'Actions', render: () => <ToggleGroupSection /> },
  { id: 'badge', title: 'Badge', group: 'Status', render: () => <BadgeSection /> },
  { id: 'status-badge', title: 'StatusBadge', group: 'Status', render: () => <StatusBadgeSection /> },
];

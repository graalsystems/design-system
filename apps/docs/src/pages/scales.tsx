// SPDX-License-Identifier: Apache-2.0
import { useState } from 'react';
import { duration, easeOut } from '@graalsystems/tokens';
import { Button, Code, Heading, Lead, Spinner, cn } from '@graalsystems/react';
import { Block, Cap } from '../ui.js';

const RADII = [
  { cls: 'rounded-xs', name: 'xs', from: 'control / 3' },
  { cls: 'rounded-sm', name: 'sm', from: 'control x 2/3' },
  { cls: 'rounded-md', name: 'md', from: 'control x 5/6' },
  { cls: 'rounded-lg', name: 'lg', from: 'control' },
  { cls: 'rounded-xl', name: 'xl', from: 'surface' },
  { cls: 'rounded-2xl', name: '2xl', from: 'surface x 1.25' },
  { cls: 'rounded-3xl', name: '3xl', from: 'surface x 1.5' },
  { cls: 'rounded-4xl', name: '4xl', from: 'surface x 2' },
  { cls: 'rounded-pill', name: 'pill', from: 'pill' },
] as const;

const TEXT = [
  { cls: 'text-2xs', name: '2xs' },
  { cls: 'text-caption', name: 'caption' },
  { cls: 'text-table', name: 'table' },
  { cls: 'text-control', name: 'control' },
  { cls: 'text-body', name: 'body' },
  { cls: 'text-sm', name: 'sm' },
  { cls: 'text-base', name: 'base' },
  { cls: 'text-xl', name: 'xl' },
  { cls: 'text-2xl', name: '2xl' },
  { cls: 'text-3xl', name: '3xl' },
] as const;

function RadiusSample({ cls, name, from }: { cls: string; name: string; from: string }) {
  const [px, setPx] = useState('');
  // The computed radius is read after layout, so it shows what the theme actually produced.
  const measure = (node: HTMLDivElement | null): void => {
    if (node) setPx(getComputedStyle(node).borderTopLeftRadius);
  };
  return (
    <div className="space-y-2" data-radius={name}>
      <div ref={measure} className={cn('size-20 border border-primary-line bg-primary-subtle', cls)} />
      <div className="font-mono text-2xs text-foreground">{cls}</div>
      <div className="text-2xs text-muted-foreground">{from}</div>
      <div className="font-mono text-2xs text-subtle-foreground" data-testid={`radius-${name}`}>
        {px}
      </div>
    </div>
  );
}

function MotionDemo() {
  const [moved, setMoved] = useState(false);
  const steps = [
    { name: 'fast', ms: duration.fast * 1000 },
    { name: 'base', ms: duration.base * 1000 },
    { name: 'slow', ms: duration.slow * 1000 },
  ];
  return (
    <div className="space-y-4">
      <Button variant="outline" size="sm" onClick={() => setMoved((value) => !value)}>
        Toggle position
      </Button>
      <div className="space-y-3">
        {steps.map((step) => (
          <div key={step.name} className="space-y-1">
            <Cap>
              {step.name}: {step.ms} ms, ease-out [{easeOut.join(', ')}]
            </Cap>
            <div className="relative h-6 rounded-md bg-surface-2">
              <span
                className="absolute top-1 left-1 size-4 rounded-full bg-primary"
                style={{
                  transform: moved ? 'translateX(12rem)' : 'translateX(0)',
                  transitionProperty: 'transform',
                  transitionDuration: `${step.ms}ms`,
                  transitionTimingFunction: 'var(--ease-out)',
                }}
              />
            </div>
          </div>
        ))}
      </div>
      <div className="flex items-center gap-6">
        <div className="flex items-center gap-2">
          <span className="relative inline-flex size-2">
            <span className="absolute inset-0 animate-pulse-dot rounded-full bg-info" />
            <span className="relative size-2 rounded-full bg-info" />
          </span>
          <Cap>pulse-dot, 1.6 s</Cap>
        </div>
        <div className="flex items-center gap-2">
          <Spinner />
          <Cap>spin</Cap>
        </div>
        <div className="flex items-center gap-2">
          <span className="size-3 animate-pulse rounded-full bg-muted-foreground" />
          <Cap>pulse</Cap>
        </div>
      </div>
    </div>
  );
}

export function ScalesPage() {
  return (
    <div className="space-y-10" data-page="scales">
      <div className="space-y-2">
        <Heading as="h1" size="xl">
          Scales
        </Heading>
        <Lead>
          Radii are multiplicative from <Code>--g-radius-control</Code> and <Code>--g-radius-surface</Code>: a
          theme with both at 0 squares everything but the pill. Text sizes and motion are fixed.
        </Lead>
      </div>
      <Block title="Radii" note="The measured value under each sample is the computed border radius.">
        <div className="grid grid-cols-3 gap-6 sm:grid-cols-5 lg:grid-cols-9">
          {RADII.map((radius) => (
            <RadiusSample key={radius.name} {...radius} />
          ))}
        </div>
      </Block>
      <Block
        title="Type"
        note="Interface font: --g-font-sans. Monospace: --g-font-mono. Titles: --g-font-title."
      >
        <div className="space-y-2">
          {TEXT.map((size) => (
            <div key={size.name} className="flex items-baseline gap-4">
              <span className="w-20 shrink-0 font-mono text-2xs text-subtle-foreground">{size.cls}</span>
              <span className={size.cls}>The quick brown fox jumps over the lazy dog</span>
            </div>
          ))}
          <div className="flex items-baseline gap-4">
            <span className="w-20 shrink-0 font-mono text-2xs text-subtle-foreground">font-mono</span>
            <span className="font-mono text-body">run_01HZX 2026-01-12T09:30:00Z 0123456789</span>
          </div>
          <div className="flex items-baseline gap-4">
            <span className="w-20 shrink-0 font-mono text-2xs text-subtle-foreground">font-title</span>
            <span className="font-title text-2xl font-(weight:--g-font-title-weight)">
              Title font and weight
            </span>
          </div>
        </div>
      </Block>
      <Block title="Headings" note="The Heading component, every size.">
        <div className="space-y-2">
          {(['hero', 'xl', 'lg', 'md', 'sm'] as const).map((size) => (
            <Heading key={size} as="p" size={size}>
              Heading {size}
            </Heading>
          ))}
        </div>
      </Block>
      <Block title="Motion" note="120, 150 and 180 ms with the ease-out curve; reduced motion cancels them.">
        <MotionDemo />
      </Block>
    </div>
  );
}

// SPDX-License-Identifier: Apache-2.0
'use client';

import {
  LOGO_COMPACT_PARTS,
  LOGO_COMPACT_VIEWBOX,
  LOGO_PARTS,
  LOGO_VIEWBOX,
  type LogoPart,
  SIGLE_PATH,
  SIGLE_VIEWBOX,
  SUN_GRADIENT,
} from '@graalsystems/brand';
import { useId } from 'react';
import { cn } from './cn.js';
import { useLabels } from './labels.js';

/**
 * `color` (default): the sun in its own gradient, the colours of the brand whatever the theme.
 * `mono`: no colour outside the theme, the sun in `primary-text` (readable in light mode, unlike `primary`).
 */
export type LogoTone = 'color' | 'mono';

/** Ring and sun, the first two parts of every lockup. */
const MARK_PARTS = LOGO_PARTS.slice(0, 2);

/**
 * The parts, ring and letters in `currentColor`. The gradient has one id per instance: a `url(#...)`
 * points at the first match of the page, and the sun would vanish if that one were hidden.
 */
function Parts({ parts, tone }: { parts: readonly LogoPart[]; tone: LogoTone }) {
  const sun = `graal-sun-${useId().replace(/[^\w-]/g, '')}`;
  const color = tone === 'color';
  return (
    <>
      {color && (
        <defs>
          <linearGradient
            id={sun}
            gradientUnits="userSpaceOnUse"
            x1={0}
            y1={SUN_GRADIENT.y1}
            x2={0}
            y2={SUN_GRADIENT.y2}
          >
            {SUN_GRADIENT.stops.map((stop) => (
              <stop key={stop.offset} offset={stop.offset} stopColor={stop.color} />
            ))}
          </linearGradient>
        </defs>
      )}
      {parts.map((part, index) =>
        color && part.role === 'accent' ? (
          <path key={index} d={part.d} transform={part.transform} fill={`url(#${sun})`} />
        ) : (
          <path
            key={index}
            d={part.d}
            transform={part.transform}
            className={part.role === 'accent' ? 'fill-primary-text' : 'fill-current'}
          />
        ),
      )}
    </>
  );
}

/**
 * The graal logo. Without the tagline, the compact lockup: "GRAAL" is centred on the mark.
 * Paths and colours: @graalsystems/brand.
 */
export function Logo({
  className,
  withTagline = false,
  tone = 'color',
}: {
  className?: string;
  withTagline?: boolean;
  tone?: LogoTone;
}) {
  const labels = useLabels();
  return (
    <svg
      viewBox={withTagline ? LOGO_VIEWBOX : LOGO_COMPACT_VIEWBOX}
      className={cn('h-7 w-auto', className)}
      role="img"
      aria-label={labels.logo}
    >
      <Parts parts={withTagline ? LOGO_PARTS : LOGO_COMPACT_PARTS} tone={tone} />
    </svg>
  );
}

/** The sigle alone (collapsed sidebar, app avatars). In the mono tone, ring included, in `primary-text`. */
export function Sigle({ className, tone = 'color' }: { className?: string; tone?: LogoTone }) {
  const labels = useLabels();
  return (
    <svg
      viewBox={SIGLE_VIEWBOX}
      className={cn('h-4 w-auto', tone === 'mono' && 'fill-primary-text', className)}
      role="img"
      aria-label={labels.logo}
    >
      {tone === 'mono' ? (
        <path d={SIGLE_PATH.d} transform={SIGLE_PATH.transform} />
      ) : (
        <Parts parts={MARK_PARTS} tone={tone} />
      )}
    </svg>
  );
}

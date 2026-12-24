// SPDX-License-Identifier: Apache-2.0
'use client';

import {
  LOGO_COMPACT_PARTS,
  LOGO_COMPACT_VIEWBOX,
  LOGO_PARTS,
  LOGO_VIEWBOX,
  SIGLE_PATH,
  SIGLE_VIEWBOX,
} from '@graalsystems/brand';
import { cn } from './cn.js';
import { useLabels } from './labels.js';

/**
 * The graal logo: ring and letters in `currentColor`, the sun of the cup in the primary text colour,
 * the only flat colour of the mark. `primary-text`, not `primary`: it stays readable on the background
 * in light mode. Without the tagline, the compact lockup: "GRAAL" is centred on the mark.
 * Paths: @graalsystems/brand.
 */
export function Logo({ className, withTagline = false }: { className?: string; withTagline?: boolean }) {
  const labels = useLabels();
  const parts = withTagline ? LOGO_PARTS : LOGO_COMPACT_PARTS;
  const viewBox = withTagline ? LOGO_VIEWBOX : LOGO_COMPACT_VIEWBOX;
  return (
    <svg viewBox={viewBox} className={cn('h-7 w-auto', className)} role="img" aria-label={labels.logo}>
      {parts.map((part, index) => (
        <path
          key={index}
          d={part.d}
          transform={part.transform}
          className={part.role === 'accent' ? 'fill-primary-text' : 'fill-current'}
        />
      ))}
    </svg>
  );
}

/** The sigle alone, in one colour (collapsed sidebar, favicon, app avatars). */
export function Sigle({ className }: { className?: string }) {
  const labels = useLabels();
  return (
    <svg
      viewBox={SIGLE_VIEWBOX}
      className={cn('h-4 w-auto fill-primary-text', className)}
      role="img"
      aria-label={labels.logo}
    >
      <path d={SIGLE_PATH.d} transform={SIGLE_PATH.transform} />
    </svg>
  );
}

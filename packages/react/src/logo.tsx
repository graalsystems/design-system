// SPDX-License-Identifier: Apache-2.0
'use client';

import { LOGO_PARTS, LOGO_VIEWBOX, SIGLE_PATH, SIGLE_VIEWBOX } from '@graalsystems/brand';
import { cn } from './cn.js';
import { useLabels } from './labels.js';

/**
 * The graal logo: letters in `currentColor`, the "aa" ligature (the two rings of the sigle) in the
 * primary text colour, the only flat colour of the mark. `primary-text`, not `primary`: it is the
 * same lime in dark mode and a readable olive in light mode, where the lime fill would be 1.3:1 on
 * the background. Paths: @graalsystems/brand.
 */
export function Logo({ className, withTagline = false }: { className?: string; withTagline?: boolean }) {
  const labels = useLabels();
  return (
    <svg viewBox={LOGO_VIEWBOX} className={cn('h-7 w-auto', className)} role="img" aria-label={labels.logo}>
      {LOGO_PARTS.filter((part) => withTagline || part.role !== 'tagline').map((part, index) => (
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

/** The "aa" sigle alone (collapsed sidebar, favicon, app avatars). */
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

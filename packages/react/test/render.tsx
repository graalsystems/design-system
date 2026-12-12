// SPDX-License-Identifier: Apache-2.0
import { render, type RenderOptions } from '@testing-library/react';
import type { ReactElement } from 'react';
import { GraalLabelsProvider, type PartialLabels } from '../src/labels.js';
import { TooltipProvider } from '../src/tooltip.js';

/** Renders with the providers the components expect (labels, tooltip). */
export function renderWithProviders(
  ui: ReactElement,
  { labels = {}, ...options }: { labels?: PartialLabels } & Omit<RenderOptions, 'wrapper'> = {},
) {
  return render(ui, {
    wrapper: ({ children }) => (
      <GraalLabelsProvider labels={labels}>
        <TooltipProvider>{children}</TooltipProvider>
      </GraalLabelsProvider>
    ),
    ...options,
  });
}

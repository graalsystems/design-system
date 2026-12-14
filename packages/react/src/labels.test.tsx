// SPDX-License-Identifier: Apache-2.0
import { render, renderHook, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { DEFAULT_LABELS, GraalLabelsProvider, useLabels } from './labels.js';
import { Spinner } from './spinner.js';
import { RUN_STATUSES } from './status-badge.js';

describe('labels', () => {
  it('has English defaults without a provider', () => {
    const { result } = renderHook(() => useLabels());
    expect(result.current).toBe(DEFAULT_LABELS);
    expect(result.current.close).toBe('Close');
    expect(result.current.agentVia('x')).toBe('via x');
  });

  it('defines a word for every run status', () => {
    for (const status of RUN_STATUSES) expect(DEFAULT_LABELS.status[status]).toBeTruthy();
  });

  it('the provider overrides some keys and keeps the others', () => {
    const { result } = renderHook(() => useLabels(), {
      wrapper: ({ children }) => (
        <GraalLabelsProvider labels={{ close: 'Fermer', status: { running: 'En cours' } }}>
          {children}
        </GraalLabelsProvider>
      ),
    });
    expect(result.current.close).toBe('Fermer');
    expect(result.current.copy).toBe('Copy');
    expect(result.current.status.running).toBe('En cours');
    expect(result.current.status.failed).toBe('Failed');
  });

  it('components read them (the spinner names itself)', () => {
    render(
      <GraalLabelsProvider labels={{ loading: 'Chargement' }}>
        <Spinner />
      </GraalLabelsProvider>,
    );
    expect(screen.getByRole('status', { name: 'Chargement' })).toBeTruthy();
  });
});

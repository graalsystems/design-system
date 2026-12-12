// SPDX-License-Identifier: Apache-2.0
import { describe, expect, it } from 'vitest';
import { renderWithProviders } from '../test/render.js';
import { RUN_STATUSES, STATUS_TONES, StatusBadge } from './status-badge.js';

describe('StatusBadge: one pill per status', () => {
  it.each(RUN_STATUSES)('%s: word, data-status, a non-colour marker (icon or dot)', (status) => {
    const { container } = renderWithProviders(<StatusBadge status={status} />);
    const badge = container.querySelector(`[data-status="${status}"]`);
    expect(badge).not.toBeNull();
    // A single data-status: the end-to-end tests count `[data-status=...]` in a list.
    expect(container.querySelectorAll('[data-status]')).toHaveLength(1);
    // Colour is never alone: an icon (svg) or, for `running`, the pulsing dot.
    const marker =
      status === 'running' ? badge?.querySelector('span[aria-hidden]') : badge?.querySelector('svg');
    expect(marker).not.toBeNull();
    expect(marker?.getAttribute('aria-hidden')).not.toBeNull();
    expect(badge?.textContent?.length).toBeGreaterThan(0);
  });

  it('tone grid: scheduled amber, running blue, failure red, cancelled neutral', () => {
    expect(STATUS_TONES.queued).toBe('scheduled');
    expect(STATUS_TONES.pending).toBe('scheduled');
    expect(STATUS_TONES.running).toBe('info');
    expect(STATUS_TONES.succeeded).toBe('success');
    expect(STATUS_TONES.failed).toBe('danger');
    expect(STATUS_TONES.retrying).toBe('warning');
    expect(STATUS_TONES.cancelled).toBe('neutral');
    expect(STATUS_TONES.skipped).toBe('neutral');
  });

  it('the tint follows the tone role (bg-*-subtle), never a literal colour', () => {
    const { container } = renderWithProviders(<StatusBadge status="queued" />);
    expect(container.querySelector('[data-status="queued"]')?.className).toContain('bg-scheduled-subtle');
  });

  it('the word comes from the labels, and can be translated', () => {
    const { container } = renderWithProviders(<StatusBadge status="failed" />, {
      labels: { status: { failed: 'Echec' } },
    });
    expect(container.textContent).toBe('Echec');
  });

  it('a product state: tone + children, a dot, no data-status', () => {
    const { container } = renderWithProviders(<StatusBadge tone="agent">Draft</StatusBadge>);
    const badge = container.firstElementChild;
    expect(badge?.textContent).toBe('Draft');
    expect(badge?.hasAttribute('data-status')).toBe(false);
    expect(badge?.getAttribute('data-tone')).toBe('agent');
    expect(badge?.className).toContain('bg-agent-subtle');
    expect(badge?.querySelector('[data-slot="dot"]')).not.toBeNull();
  });

  it('an explicit tone overrides the status table', () => {
    const { container } = renderWithProviders(<StatusBadge status="failed" tone="neutral" />);
    expect(container.querySelector('[data-status="failed"]')?.className).toContain('bg-surface-2');
  });
});

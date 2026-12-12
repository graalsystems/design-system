// SPDX-License-Identifier: Apache-2.0
import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { Badge } from './badge.js';
import { Dot } from './dot.js';
import { TONE_DOT, TONE_PILL, TONE_TEXT, type Tone } from './tone.js';

const TONES = Object.keys(TONE_PILL) as Tone[];

describe('Badge', () => {
  it('keeps the shadcn variants', () => {
    render(<Badge variant="success">Ok</Badge>);
    const badge = screen.getByText('Ok');
    expect(badge.getAttribute('data-variant')).toBe('success');
    expect(badge.className).toContain('bg-success-subtle');
    expect(badge.querySelector('[data-slot="dot"]')).toBeNull();
  });

  it('tone gives a tinted pill with its dot', () => {
    render(<Badge tone="running">Running</Badge>);
    const badge = screen.getByText('Running');
    expect(badge.className).toContain('border-info-line');
    expect(badge.className).toContain('bg-info-subtle');
    expect(badge.querySelector('[data-slot="dot"]')?.className).toContain('bg-info');
  });

  it('tone takes precedence over the variant colour', () => {
    render(
      <Badge tone="failed" variant="success">
        Failed
      </Badge>,
    );
    const badge = screen.getByText('Failed');
    expect(badge.className).toContain('bg-danger-subtle');
    expect(badge.className).not.toContain('bg-success-subtle');
  });

  it('dot={false} drops the dot, variant ghost is text only', () => {
    render(
      <Badge tone="ok" dot={false} variant="ghost">
        Fine
      </Badge>,
    );
    const badge = screen.getByText('Fine');
    expect(badge.querySelector('[data-slot="dot"]')).toBeNull();
    expect(badge.className).toContain('text-success-text');
    expect(badge.className).not.toContain('bg-success-subtle');
  });

  it('asChild dresses a link', () => {
    render(
      <Badge asChild tone="info">
        <a href="/x">Link</a>
      </Badge>,
    );
    expect(screen.getByRole('link', { name: 'Link' }).getAttribute('data-slot')).toBe('badge');
  });
});

describe('tones', () => {
  it('every tone has a pill, a dot and a text class', () => {
    for (const tone of TONES) {
      expect(TONE_PILL[tone]).toBeTruthy();
      expect(TONE_DOT[tone]).toMatch(/^bg-/);
      expect(TONE_TEXT[tone]).toMatch(/^text-/);
    }
    expect(TONES).toHaveLength(16);
  });

  it('Dot is decorative and sized', () => {
    const { container } = render(<Dot tone="agent" size={8} />);
    const dot = container.firstElementChild;
    expect(dot?.getAttribute('aria-hidden')).toBe('true');
    expect(dot?.className).toContain('bg-agent');
    expect(dot?.className).toContain('size-2');
  });
});

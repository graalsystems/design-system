// SPDX-License-Identifier: Apache-2.0
import {
  LOGO_COMPACT_PARTS,
  LOGO_COMPACT_VIEWBOX,
  LOGO_PARTS,
  LOGO_VIEWBOX,
  SIGLE_PATH,
} from '@graalsystems/brand';
import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { renderWithProviders } from '../test/render.js';
import { AgentBadge } from './agent-badge.js';
import { Logo, Sigle } from './logo.js';
import { Wordmark } from './wordmark.js';

describe('Logo', () => {
  it('draws the compact lockup by default, the sun in primary-text', () => {
    const { container } = renderWithProviders(<Logo />);
    expect(screen.getByRole('img', { name: 'graal' })).toBeTruthy();
    const paths = [...container.querySelectorAll('path')];
    expect(paths.map((path) => path.getAttribute('d'))).toEqual(LOGO_COMPACT_PARTS.map((part) => part.d));
    expect(container.querySelector('svg')?.getAttribute('viewBox')).toBe(LOGO_COMPACT_VIEWBOX);
    expect(paths.some((path) => path.getAttribute('class') === 'fill-primary-text')).toBe(true);
    expect(
      paths.every((path) => ['fill-primary-text', 'fill-current'].includes(path.getAttribute('class') ?? '')),
    ).toBe(true);
  });

  it('withTagline draws every part; the name is a label', () => {
    const { container } = renderWithProviders(<Logo withTagline />, { labels: { logo: 'Acme' } });
    expect(container.querySelectorAll('path').length).toBe(LOGO_PARTS.length);
    expect(container.querySelector('svg')?.getAttribute('viewBox')).toBe(LOGO_VIEWBOX);
    expect(screen.getByRole('img', { name: 'Acme' })).toBeTruthy();
  });

  it('Sigle draws the sigle path', () => {
    const { container } = renderWithProviders(<Sigle />);
    expect(container.querySelector('path')?.getAttribute('d')).toBe(SIGLE_PATH.d);
  });
});

describe('Wordmark', () => {
  it('without a logo file: the default glyph and the product name (cut, with its title)', () => {
    const { container } = render(<Wordmark theme={{ product_name: 'Orbit' }} />);
    expect(screen.getByText('Orbit').getAttribute('title')).toBe('Orbit');
    expect(container.querySelector('svg circle')?.getAttribute('class')).toBe('fill-primary');
    expect(container.querySelector('img')).toBeNull();
  });

  it('the tile variant fills the glyph with the primary colour', () => {
    render(<Wordmark theme={{ product_name: 'Orbit' }} tile />);
    expect(screen.getByTestId('wordmark-tile').className).toContain('bg-primary');
  });

  it('with logo and logo_dark: one image per mode', () => {
    render(<Wordmark theme={{ product_name: 'Orbit', logo: '/l.svg', logo_dark: '/d.svg' }} />);
    expect(screen.getByTestId('wordmark-logo-light').getAttribute('src')).toBe('/l.svg');
    expect(screen.getByTestId('wordmark-logo-dark').getAttribute('src')).toBe('/d.svg');
    expect(screen.getByTestId('wordmark-logo-dark').className).toContain('dark:block');
    expect(screen.getByTestId('wordmark-logo-light').className).toContain('dark:hidden');
  });

  it('a single logo serves both modes', () => {
    render(<Wordmark theme={{ product_name: 'Orbit', logo_dark: '/d.svg' }} />);
    expect(screen.getByTestId('wordmark-logo-light').getAttribute('src')).toBe('/d.svg');
  });

  it('compact hides the name visually only', () => {
    render(<Wordmark theme={{ product_name: 'Orbit' }} compact />);
    expect(screen.getByText('Orbit').className).toContain('sr-only');
  });
});

describe('AgentBadge', () => {
  it('shows the Agent word from the labels', () => {
    renderWithProviders(<AgentBadge client="mcp-x" />, { labels: { agentBadge: 'Agent IA' } });
    expect(screen.getByText('Agent IA').className).toContain('bg-agent-subtle');
  });
});

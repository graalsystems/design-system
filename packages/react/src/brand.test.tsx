// SPDX-License-Identifier: Apache-2.0
import {
  LOGO_COMPACT_PARTS,
  LOGO_COMPACT_VIEWBOX,
  LOGO_PARTS,
  LOGO_VIEWBOX,
  SIGLE_PATH,
  SUN_GRADIENT,
} from '@graalsystems/brand';
import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { renderWithProviders } from '../test/render.js';
import { AgentBadge } from './agent-badge.js';
import { Logo, Sigle } from './logo.js';
import { Wordmark } from './wordmark.js';

describe('Logo', () => {
  it('draws the compact lockup by default, the sun in its own colours', () => {
    const { container } = renderWithProviders(<Logo />);
    expect(screen.getByRole('img', { name: 'graal' })).toBeTruthy();
    const paths = [...container.querySelectorAll('path')];
    expect(paths.map((path) => path.getAttribute('d'))).toEqual(LOGO_COMPACT_PARTS.map((part) => part.d));
    expect(container.querySelector('svg')?.getAttribute('viewBox')).toBe(LOGO_COMPACT_VIEWBOX);
    const id = container.querySelector('linearGradient')?.id;
    expect(paths.map((path) => path.getAttribute('fill'))).toEqual([null, `url(#${id})`, null]);
    expect([...container.querySelectorAll('stop')].map((stop) => stop.getAttribute('stop-color'))).toEqual(
      SUN_GRADIENT.stops.map((stop) => stop.color),
    );
  });

  it('gives each logo of a page its own gradient', () => {
    const { container } = renderWithProviders(
      <>
        <Logo />
        <Sigle />
      </>,
    );
    const ids = [...container.querySelectorAll('linearGradient')].map((gradient) => gradient.id);
    expect(new Set(ids).size).toBe(2);
    expect(ids.every((id) => /^[\w-]+$/.test(id))).toBe(true);
  });

  it('the mono tone holds no colour of its own: the sun in primary-text', () => {
    const { container } = renderWithProviders(<Logo tone="mono" />);
    expect(container.querySelector('linearGradient')).toBeNull();
    expect([...container.querySelectorAll('path')].map((path) => path.getAttribute('class'))).toEqual([
      'fill-current',
      'fill-primary-text',
      'fill-current',
    ]);
  });

  it('withTagline draws every part; the name is a label', () => {
    const { container } = renderWithProviders(<Logo withTagline />, { labels: { logo: 'Acme' } });
    expect(container.querySelectorAll('path').length).toBe(LOGO_PARTS.length);
    expect(container.querySelector('svg')?.getAttribute('viewBox')).toBe(LOGO_VIEWBOX);
    expect(screen.getByRole('img', { name: 'Acme' })).toBeTruthy();
  });

  it('Sigle draws the ring and the sun; in the mono tone, one path in primary-text', () => {
    const { container } = renderWithProviders(<Sigle />);
    const drawn = [...container.querySelectorAll('path')].map((path) => path.getAttribute('d')).join('');
    expect(drawn).toBe(SIGLE_PATH.d);
    const mono = renderWithProviders(<Sigle tone="mono" />).container;
    expect(mono.querySelector('path')?.getAttribute('d')).toBe(SIGLE_PATH.d);
    expect(mono.querySelector('svg')?.getAttribute('class')).toContain('fill-primary-text');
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

// SPDX-License-Identifier: Apache-2.0
import { render, screen } from '@testing-library/react';
import { userEvent } from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { Button, buttonClasses } from './button.js';

describe('Button', () => {
  it('renders a button with its slot, variant and size', () => {
    render(<Button variant="outline">Save</Button>);
    const button = screen.getByRole('button', { name: 'Save' });
    expect(button.getAttribute('data-slot')).toBe('button');
    expect(button.getAttribute('data-variant')).toBe('outline');
    expect(button.getAttribute('data-size')).toBe('default');
  });

  it('calls onClick', async () => {
    const onClick = vi.fn();
    render(<Button onClick={onClick}>Go</Button>);
    await userEvent.click(screen.getByRole('button'));
    expect(onClick).toHaveBeenCalledOnce();
  });

  it('asChild dresses a link as a button', () => {
    render(
      <Button asChild variant="primary">
        <a href="/runs">Runs</a>
      </Button>,
    );
    const link = screen.getByRole('link', { name: 'Runs' });
    expect(link.getAttribute('href')).toBe('/runs');
    expect(link.getAttribute('data-slot')).toBe('button');
    expect(link.className).toContain('bg-primary');
  });

  it.each([
    ['primary', 'bg-primary'],
    ['accent', 'bg-primary'],
    ['danger', 'text-danger-text'],
    ['destructive', 'bg-danger-subtle'],
  ] as const)('the console variant %s carries %s', (variant, expected) => {
    render(<Button variant={variant}>x</Button>);
    expect(screen.getByRole('button').className).toContain(expected);
  });

  it('md is the default size', () => {
    render(<Button size="md">x</Button>);
    expect(screen.getByRole('button').className).toContain('h-8');
  });

  it('buttonClasses gives the classes for something that is not a button', () => {
    const classes = buttonClasses('danger', 'sm', 'extra');
    expect(classes).toContain('text-danger-text');
    expect(classes).toContain('h-7');
    expect(classes).toContain('extra');
    expect(buttonClasses()).toContain('bg-surface-1');
  });
});

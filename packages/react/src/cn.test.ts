// SPDX-License-Identifier: Apache-2.0
import { describe, expect, it } from 'vitest';
import { cn } from './cn.js';

describe('cn', () => {
  it('lets the last conflicting class win', () => {
    expect(cn('px-2', 'px-4')).toBe('px-4');
    expect(cn('rounded-lg', 'rounded-xl')).toBe('rounded-xl');
  });

  it('knows the graal scales: a size is not a colour', () => {
    expect(cn('text-table', 'text-muted-foreground')).toBe('text-table text-muted-foreground');
    expect(cn('text-2xs', 'text-primary-text')).toBe('text-2xs text-primary-text');
    expect(cn('text-control', 'text-foreground')).toBe('text-control text-foreground');
  });

  it('knows the graal radii and fonts', () => {
    expect(cn('rounded-lg', 'rounded-pill')).toBe('rounded-pill');
    expect(cn('font-title', 'font-semibold')).toBe('font-title font-semibold');
  });

  it('accepts clsx inputs', () => {
    const off = false as boolean;
    expect(cn('a', off && 'b', { c: true, d: false }, ['e'])).toBe('a c e');
  });
});

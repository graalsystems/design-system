// SPDX-License-Identifier: Apache-2.0
// `@graalsystems/react/sonner` exports the props type of its Toaster. The assertions on types are checked by
// `tsc` (`pnpm typecheck`): without the export, this file does not compile.
import type { ComponentProps } from 'react';
import { describe, expect, expectTypeOf, it } from 'vitest';
import { toast, type Toaster, type ToasterProps } from './sonner.js';

describe('sonner', () => {
  it('exports ToasterProps, the props the Toaster takes', () => {
    expectTypeOf<ToasterProps>().toEqualTypeOf<ComponentProps<typeof Toaster>>();
    expectTypeOf<ToasterProps['theme']>().toEqualTypeOf<'light' | 'dark' | 'system' | undefined>();
    const props: ToasterProps = { theme: 'dark', position: 'top-right' };
    expect(props.theme).toBe('dark');
  });

  it('keeps re-exporting toast', () => {
    expect(typeof toast).toBe('function');
  });
});

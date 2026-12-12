// SPDX-License-Identifier: Apache-2.0
// (d) Snapshots of the compiled CSS for a small fixed class list: the theme variables Tailwind emits and the
// utilities. The tokens' own variables and Tailwind's preflight are left out (they have their own tests).
import { describe, expect, it } from 'vitest';
import { compiled, entry, packageRoot } from './helpers.js';

const layer = (css: string, name: string): string =>
  new RegExp(`^@layer ${name} \\{\\n[\\s\\S]*?\\n\\}$`, 'm').exec(css)?.[0] ?? '';

async function snapshot(entryCss: string, classes: string[]): Promise<string> {
  const css = await compiled(entryCss, classes);
  return [layer(css, 'theme'), layer(css, 'utilities')].join('\n\n') + '\n';
}

describe('compiled CSS', () => {
  it('preset', async () => {
    const out = await snapshot(entry.preset, [
      'bg-background',
      'text-muted-foreground',
      'border-border',
      'bg-card',
      'bg-primary/50',
      'text-primary-text',
      'rounded-lg',
      'rounded-xl',
      'rounded-2xl',
      'rounded-pill',
      'text-2xs',
      'text-caption',
      'font-title',
      'shadow-md',
      'animate-pulse-dot',
      'dark:bg-surface-2',
      'data-open:animate-in',
      'fade-in-0',
      'zoom-in-95',
      'slide-in-from-top-2',
      'no-scrollbar',
    ]);
    await expect(out).toMatchFileSnapshot(`${packageRoot}test/__snapshots__/preset.css`);
  });

  it('compat/lacydon', async () => {
    const out = await snapshot(entry.lacydon, [
      'bg-signal',
      'text-signal-text',
      'bg-signal-subtle',
      'bg-accent',
      'text-destructive',
    ]);
    await expect(out).toMatchFileSnapshot(`${packageRoot}test/__snapshots__/compat-lacydon.css`);
  });

  it('compat/tranibor', async () => {
    const out = await snapshot(entry.tranibor, [
      'bg-raised',
      'text-ink-muted',
      'border-line',
      'bg-running-soft',
      'text-succeeded-ink',
      'bg-cat-3-soft',
      'rounded',
      'rounded-sm',
      'rounded-md',
      'rounded-panel',
      'shadow-raised',
      'ease-standard',
    ]);
    await expect(out).toMatchFileSnapshot(`${packageRoot}test/__snapshots__/compat-tranibor.css`);
  });
});

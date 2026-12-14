// SPDX-License-Identifier: Apache-2.0
// Every class string the React package uses is compiled against the preset; the ones that produce no CSS
// are listed and must be exactly the expected leftovers (markers, variant and data values).
// test/fixtures/react-classes.json comes from `scripts/extract-classes.mjs --react <packages/react/src>`.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { entry, generates, packageRoot } from './helpers.js';

const { classes } = JSON.parse(readFileSync(`${packageRoot}test/fixtures/react-classes.json`, 'utf8')) as {
  classes: string[];
};

/** Not utilities: markers read by `group-*` / `peer-*` variants or by tests, and values of `variant` / `size` props. */
const EXPECTED_LEFTOVERS = [
  // markers
  'cn-toast',
  'toaster',
  'group/badge',
  'group/button',
  'group/card-header',
  'group/menu-button',
  'group/menu-sub-item',
  'group/sidebar-wrapper',
  'group/toggle',
  // values of props and data attributes written next to class strings
  'accent',
  'agent',
  'block-end',
  'block-start',
  'danger',
  'default',
  'floating',
  'icon-lg',
  'icon-sm',
  'icon-xs',
  'info',
  'inline-end',
  'inline-start',
  'inset',
  'neutral',
  'none',
  'popper',
  'right',
  'scheduled',
  'success',
  'warning',
  'xs',
];

describe('classes used by @graalsystems/react', () => {
  it('has a meaningful fixture', () => {
    expect(classes.length).toBeGreaterThan(500);
  });

  it('produce CSS with the preset, except for the markers and prop values', async () => {
    const made = await generates(entry.preset, classes);
    const leftovers = classes.filter((c) => !made.has(c)).sort();
    expect(leftovers).toEqual([...EXPECTED_LEFTOVERS].sort());
  });
});

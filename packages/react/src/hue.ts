// SPDX-License-Identifier: Apache-2.0

/**
 * Colour that orients: eight categorical hues for identity (a workflow, a section of the navigation,
 * a group of settings), never for a status and never for what can be clicked. The `cat-N` roles
 * of the theme contract.
 */
export type Hue = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8;

export const HUES: readonly Hue[] = [1, 2, 3, 4, 5, 6, 7, 8];

/** The classes of a hue. Written out in full: Tailwind only generates the classes it reads. */
export interface HueClasses {
  /** A solid fill: a dot, a swatch, a stripe. */
  solid: string;
  /** A tinted background. */
  soft: string;
  /** A border in the hue. */
  line: string;
  /** Text in the hue. */
  text: string;
  /** A pill: tinted background, border and text. */
  pill: string;
  /** A top stripe (`border-t-*`): the edge of a column or a section. */
  stripe: string;
}

export const HUE_CLASSES: Record<Hue, HueClasses> = {
  1: {
    solid: 'bg-cat-1',
    soft: 'bg-cat-1-subtle',
    line: 'border-cat-1-line',
    text: 'text-cat-1-text',
    pill: 'border-cat-1-line bg-cat-1-subtle text-cat-1-text',
    stripe: 'border-t-cat-1',
  },
  2: {
    solid: 'bg-cat-2',
    soft: 'bg-cat-2-subtle',
    line: 'border-cat-2-line',
    text: 'text-cat-2-text',
    pill: 'border-cat-2-line bg-cat-2-subtle text-cat-2-text',
    stripe: 'border-t-cat-2',
  },
  3: {
    solid: 'bg-cat-3',
    soft: 'bg-cat-3-subtle',
    line: 'border-cat-3-line',
    text: 'text-cat-3-text',
    pill: 'border-cat-3-line bg-cat-3-subtle text-cat-3-text',
    stripe: 'border-t-cat-3',
  },
  4: {
    solid: 'bg-cat-4',
    soft: 'bg-cat-4-subtle',
    line: 'border-cat-4-line',
    text: 'text-cat-4-text',
    pill: 'border-cat-4-line bg-cat-4-subtle text-cat-4-text',
    stripe: 'border-t-cat-4',
  },
  5: {
    solid: 'bg-cat-5',
    soft: 'bg-cat-5-subtle',
    line: 'border-cat-5-line',
    text: 'text-cat-5-text',
    pill: 'border-cat-5-line bg-cat-5-subtle text-cat-5-text',
    stripe: 'border-t-cat-5',
  },
  6: {
    solid: 'bg-cat-6',
    soft: 'bg-cat-6-subtle',
    line: 'border-cat-6-line',
    text: 'text-cat-6-text',
    pill: 'border-cat-6-line bg-cat-6-subtle text-cat-6-text',
    stripe: 'border-t-cat-6',
  },
  7: {
    solid: 'bg-cat-7',
    soft: 'bg-cat-7-subtle',
    line: 'border-cat-7-line',
    text: 'text-cat-7-text',
    pill: 'border-cat-7-line bg-cat-7-subtle text-cat-7-text',
    stripe: 'border-t-cat-7',
  },
  8: {
    solid: 'bg-cat-8',
    soft: 'bg-cat-8-subtle',
    line: 'border-cat-8-line',
    text: 'text-cat-8-text',
    pill: 'border-cat-8-line bg-cat-8-subtle text-cat-8-text',
    stripe: 'border-t-cat-8',
  },
};

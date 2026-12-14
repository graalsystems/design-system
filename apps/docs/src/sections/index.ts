// SPDX-License-Identifier: Apache-2.0
import { ACTIONS } from './actions.js';
import { BRAND } from './brand.js';
import { DATA } from './data.js';
import { FEEDBACK } from './feedback.js';
import { FOUNDATIONS } from './foundations.js';
import { FORMS } from './forms.js';
import { NAVIGATION } from './navigation.js';
import { OVERLAYS } from './overlays.js';
import type { Section } from './types.js';

export type { Section } from './types.js';

/** Every section of the Components page, in display order. */
export const SECTIONS: Section[] = [
  ...FOUNDATIONS,
  ...ACTIONS,
  ...FORMS,
  ...FEEDBACK,
  ...OVERLAYS,
  ...NAVIGATION,
  ...DATA,
  ...BRAND,
];

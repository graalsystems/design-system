// SPDX-License-Identifier: Apache-2.0
// Public entry of @graal/tokens: the role list, the modes and the motion constants. Colour science is
// in `@graal/tokens/color`; the CSS and the JSON data are the other exports (see package.json).
export { OVERRIDABLE_ROLES, ROLES, type OverridableRole, type Role } from './roles-list.js';
export { DEFAULT_MODE, MODES, type Mode } from './modes.js';
export { duration, easeOut, panelSpring, popSpring } from './motion.js';

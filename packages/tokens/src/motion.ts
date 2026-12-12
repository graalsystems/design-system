// SPDX-License-Identifier: Apache-2.0
/**
 * Motion tokens for motion/react (the CSS equivalents live in the Tailwind preset).
 * 120-180 ms ease-out for micro-interactions, springs for panels.
 * prefers-reduced-motion: wrap the app in `<MotionConfig reducedMotion="user">`.
 */
export const duration = {
  fast: 0.12,
  base: 0.15,
  slow: 0.18,
} as const;

/** JS equivalent of `--ease-out`. */
export const easeOut = [0.22, 1, 0.36, 1] as const;

/** Side panels (agents, details): damped spring, no visible bounce. */
export const panelSpring = { type: 'spring', stiffness: 420, damping: 40, mass: 0.9 } as const;

/** Popovers and the command palette: short spring. */
export const popSpring = { type: 'spring', stiffness: 520, damping: 38, mass: 0.7 } as const;

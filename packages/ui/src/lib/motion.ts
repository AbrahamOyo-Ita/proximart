/**
 * Motion presets. Every preset is plain data so it can be spread into
 * `transition={…}` and automatically degrade when useReducedMotion() is true.
 */
export const DURATION = {
  fast: 0.15,
  base: 0.24,
  slow: 0.45,
} as const;

export const EASE_OUT = [0.22, 1, 0.36, 1] as const;
export const EASE_IN_OUT = [0.65, 0, 0.35, 1] as const;

export const transitionBase = { duration: DURATION.base, ease: EASE_OUT } as const;
export const transitionFast = { duration: DURATION.fast, ease: EASE_OUT } as const;

export const fadeIn = {
  initial: { opacity: 0 },
  animate: { opacity: 1 },
  exit: { opacity: 0 },
} as const;

export const popIn = {
  initial: { opacity: 0, scale: 0.97, y: 4 },
  animate: { opacity: 1, scale: 1, y: 0 },
  exit: { opacity: 0, scale: 0.98, y: 2 },
} as const;

"use client";

import { useReducedMotion as useMotionReducedMotion } from "motion/react";

/**
 * The single source of "should I animate?" in the app.
 *
 * Wraps Motion's hook so every animation, transition and drag in Proximart
 * honours prefers-reduced-motion through one code path. Never read
 * matchMedia('(prefers-reduced-motion)') directly in a component.
 */
export function useReducedMotion(): boolean {
  return useMotionReducedMotion() ?? false;
}

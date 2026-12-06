"use client";

import { useEffect, useState } from "react";
import { useReducedMotion } from "@proximart/ui";

/**
 * Rotates a list of phrases for a placeholder. Stops under reduced motion (a
 * changing placeholder is motion too) and whenever `paused` is true.
 */
export function useRotatingPhrase(phrases: readonly string[], intervalMs = 3000, paused = false) {
  const reduceMotion = useReducedMotion();
  const [index, setIndex] = useState(0);

  useEffect(() => {
    if (paused || reduceMotion) return;
    const timer = window.setInterval(() => {
      setIndex((current) => (current + 1) % phrases.length);
    }, intervalMs);
    return () => window.clearInterval(timer);
  }, [paused, reduceMotion, intervalMs, phrases.length]);

  return phrases[index] ?? phrases[0] ?? "";
}

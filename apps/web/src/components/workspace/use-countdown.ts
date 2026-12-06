"use client";

import { useSyncExternalStore } from "react";

/**
 * A ticking "now" for countdowns.
 *
 * `useSyncExternalStore` rather than an effect: it gives the server a null
 * snapshot (so hydration matches) and the client a value that only changes on
 * the interval, with no cascading render on mount.
 */
export function useCountdownNow(intervalMs = 30_000): number | null {
  return useSyncExternalStore(
    (onChange) => {
      const timer = window.setInterval(onChange, intervalMs);
      return () => window.clearInterval(timer);
    },
    () => Math.floor(Date.now() / intervalMs) * intervalMs,
    () => null,
  );
}

export function countdownLabel(iso: string, now: number | null): string | null {
  if (now === null) return null;
  const diff = new Date(iso).getTime() - now;
  if (Number.isNaN(diff)) return null;
  if (diff <= 0) return "expired";
  const hours = Math.floor(diff / 3_600_000);
  const minutes = Math.floor((diff % 3_600_000) / 60_000);
  if (hours >= 24) return `${Math.floor(hours / 24)}d ${hours % 24}h left`;
  if (hours > 0) return `${hours}h ${minutes}m left`;
  return `${minutes}m left`;
}

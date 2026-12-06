"use client";

import { useCallback, useSyncExternalStore } from "react";

/**
 * A media query as state, without a layout effect and without a first-paint
 * flash: `useSyncExternalStore` reads the real value during render on the
 * client and settles on `false` during SSR.
 */
export function useMediaQuery(query: string): boolean {
  const subscribe = useCallback(
    (onChange: () => void) => {
      const list = window.matchMedia(query);
      list.addEventListener("change", onChange);
      return () => list.removeEventListener("change", onChange);
    },
    [query],
  );

  const getSnapshot = useCallback(() => window.matchMedia(query).matches, [query]);

  return useSyncExternalStore(subscribe, getSnapshot, () => false);
}

/** 640px — where the auth sheet becomes a centred dialog. */
export function useIsDesktop(): boolean {
  return useMediaQuery("(min-width: 640px)");
}

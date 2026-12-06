"use client";

import { useCallback, useSyncExternalStore } from "react";
import {
  clearRecentSearches as clearStored,
  readRecentSearches,
  rememberSearch,
} from "@/lib/recent-searches";

/**
 * Recent searches as a subscribable store.
 *
 * The storage itself lives in `lib/recent-searches.ts` and is shared with the
 * command palette; this hook adds change notification so "Clear history" updates
 * every mounted field, including in the other tab.
 */
const listeners = new Set<() => void>();
const EMPTY: string[] = [];
let cachedKey: string | null = null;
let cachedValue: string[] = EMPTY;

function snapshot(): string[] {
  if (typeof window === "undefined") return EMPTY;
  let raw: string | null = null;
  try {
    raw = window.localStorage.getItem("proximart.recent-searches.v1");
  } catch {
    return EMPTY;
  }
  if (raw !== cachedKey) {
    cachedKey = raw;
    cachedValue = readRecentSearches();
  }
  return cachedValue;
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  window.addEventListener("storage", listener);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", listener);
  };
}

function emit(): void {
  for (const listener of listeners) listener();
}

export function useRecentSearches() {
  const items = useSyncExternalStore(subscribe, snapshot, () => EMPTY);

  const add = useCallback((term: string) => {
    rememberSearch(term);
    emit();
  }, []);

  const clear = useCallback(() => {
    clearStored();
    emit();
  }, []);

  return { items, add, clear };
}

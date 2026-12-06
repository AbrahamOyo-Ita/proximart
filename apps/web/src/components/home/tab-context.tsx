"use client";

import { createContext, useContext } from "react";
import type { HomeFilters, HomeTabId } from "@/lib/home-params";

type HomeTabContextValue = {
  tab: HomeTabId;
  filters: HomeFilters;
  /** Switch tab and/or filters through the URL, keeping the page where it is. */
  navigate: (next: { tab?: HomeTabId; filters?: Partial<HomeFilters> }) => void;
  /** Clear every filter on the current tab. */
  resetFilters: () => void;
};

const HomeTabContext = createContext<HomeTabContextValue | null>(null);

export const HomeTabProvider = HomeTabContext.Provider;

export function useHomeTab(): HomeTabContextValue {
  const value = useContext(HomeTabContext);
  if (!value) throw new Error("useHomeTab must be used inside HomeBrowse");
  return value;
}

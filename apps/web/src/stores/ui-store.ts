"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { CitySlug } from "@proximart/shared";

/**
 * UI-only state: where you are standing in the app, not what the server knows.
 * Anything that comes from the API belongs in TanStack Query, not here.
 */
type UiState = {
  citySlug: CitySlug;
  areaSlug: string | null;
  setCity: (city: CitySlug) => void;
  setArea: (area: string | null) => void;
  searchOpen: boolean;
  setSearchOpen: (open: boolean) => void;
  cartOpen: boolean;
  setCartOpen: (open: boolean) => void;
  savedIds: string[];
  toggleSaved: (id: string) => void;
};

export const useUiStore = create<UiState>()(
  persist(
    (set) => ({
      citySlug: "calabar",
      areaSlug: null,
      setCity: (citySlug) => set({ citySlug, areaSlug: null }),
      setArea: (areaSlug) => set({ areaSlug }),
      searchOpen: false,
      setSearchOpen: (searchOpen) => set({ searchOpen }),
      cartOpen: false,
      setCartOpen: (cartOpen) => set({ cartOpen }),
      savedIds: [],
      toggleSaved: (id) =>
        set((state) => ({
          savedIds: state.savedIds.includes(id)
            ? state.savedIds.filter((saved) => saved !== id)
            : [...state.savedIds, id],
        })),
    }),
    {
      name: "proximart.ui.v1",
      // Only the location choice survives a reload; transient panels must not.
      partialize: (state) => ({ citySlug: state.citySlug, areaSlug: state.areaSlug }),
    },
  ),
);

export const useCitySelection = () => useUiStore((state) => state.citySlug);

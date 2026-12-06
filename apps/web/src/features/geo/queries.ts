"use client";

import { useQuery } from "@tanstack/react-query";
import { useMemo } from "react";
import type { CitySlug } from "@proximart/shared";
import { repositories } from "@/data";
import { queryKeys } from "../query-keys";

export function useCities() {
  return useQuery({
    queryKey: queryKeys.geo.cities(),
    queryFn: () => repositories.geo.listCities(),
    staleTime: 60 * 60 * 1000,
  });
}

export function useCity(slug: CitySlug) {
  return useQuery({
    queryKey: queryKeys.geo.city(slug),
    queryFn: () => repositories.geo.getCity(slug),
    staleTime: 60 * 60 * 1000,
  });
}

export function useAreas(citySlug: CitySlug) {
  return useQuery({
    queryKey: queryKeys.geo.areas(citySlug),
    queryFn: () => repositories.geo.listAreas(citySlug),
    staleTime: 60 * 60 * 1000,
  });
}

/**
 * Both cities' areas as a lookup, for cards that render records from either
 * city. Cached by TanStack Query, so this costs nothing after the first call.
 */
export function useAreaLookup() {
  const calabar = useAreas("calabar");
  const uyo = useAreas("uyo");

  const map = useMemo(() => {
    const merged = [...(calabar.data ?? []), ...(uyo.data ?? [])];
    return new Map(merged.map((area) => [area.id, area]));
  }, [calabar.data, uyo.data]);

  return {
    areas: map,
    areaName: (areaId: string | undefined) => (areaId ? map.get(areaId)?.name : undefined),
    isLoading: calabar.isPending || uyo.isPending,
  };
}

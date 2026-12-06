"use client";

import { keepPreviousData, useQuery } from "@tanstack/react-query";
import type { PlaceFilters, RentalFilters, SpaceFilters } from "@proximart/shared";
import { repositories } from "@/data";
import { queryKeys } from "../query-keys";

export function useRentals(filters: RentalFilters) {
  return useQuery({
    queryKey: queryKeys.rentals.list(filters),
    queryFn: () => repositories.rentals.list(filters),
    placeholderData: keepPreviousData,
  });
}

export function useRental(slug: string) {
  return useQuery({
    queryKey: queryKeys.rentals.detail(slug),
    queryFn: () => repositories.rentals.getBySlug(slug),
    enabled: slug.length > 0,
  });
}

export function useSpaces(filters: SpaceFilters) {
  return useQuery({
    queryKey: queryKeys.spaces.list(filters),
    queryFn: () => repositories.spaces.list(filters),
    placeholderData: keepPreviousData,
  });
}

export function useSpace(slug: string) {
  return useQuery({
    queryKey: queryKeys.spaces.detail(slug),
    queryFn: () => repositories.spaces.getBySlug(slug),
    enabled: slug.length > 0,
  });
}

export function usePlaces(filters: PlaceFilters) {
  return useQuery({
    queryKey: queryKeys.places.list(filters),
    queryFn: () => repositories.places.list(filters),
    placeholderData: keepPreviousData,
  });
}

export function usePlace(slug: string) {
  return useQuery({
    queryKey: queryKeys.places.detail(slug),
    queryFn: () => repositories.places.getBySlug(slug),
    enabled: slug.length > 0,
  });
}

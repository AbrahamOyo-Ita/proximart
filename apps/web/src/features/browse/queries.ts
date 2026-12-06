"use client";

import { useInfiniteQuery } from "@tanstack/react-query";
import {
  PLACE_CATEGORY_LABELS,
  PROFESSIONAL_CATEGORY_LABELS,
  RENTAL_CATEGORY_LABELS,
  SPACE_TYPE_LABELS,
  STORE_CATEGORY_LABELS,
  type CitySlug,
  type CursorPage,
  type Place,
  type PlaceCategory,
  type Product,
  type Professional,
  type ProfessionalCategory,
  type RentalCategory,
  type RentalItem,
  type Space,
  type SpaceType,
  type StoreCategory,
  type UsedItem,
} from "@proximart/shared";
import { repositories } from "@/data";
import type { BrowseKind } from "@/lib/home-params";
import { queryKeys } from "../query-keys";

export type BrowseItem = Professional | Product | UsedItem | RentalItem | Space | Place;

export type BrowseFilters = {
  citySlug: CitySlug;
  query?: string;
  category?: string | null;
  sort: "recommended" | "rating" | "price_asc" | "price_desc" | "newest" | "distance";
  minKobo?: number | null;
  maxKobo?: number | null;
  minRating?: number | null;
  verifiedOnly?: boolean;
  availableOnly?: boolean;
  openNow?: boolean;
  limit?: number;
};

/* Category values arrive as strings from the URL. These guards keep them typed
   without `as` casts leaking into the repositories. */
function professionalCategory(value: string | null | undefined): ProfessionalCategory | undefined {
  if (!value) return undefined;
  return (Object.keys(PROFESSIONAL_CATEGORY_LABELS) as ProfessionalCategory[]).find(
    (key) => key === value,
  );
}
function storeCategory(value: string | null | undefined): StoreCategory | undefined {
  if (!value) return undefined;
  return (Object.keys(STORE_CATEGORY_LABELS) as StoreCategory[]).find((key) => key === value);
}
function rentalCategory(value: string | null | undefined): RentalCategory | undefined {
  if (!value) return undefined;
  return (Object.keys(RENTAL_CATEGORY_LABELS) as RentalCategory[]).find((key) => key === value);
}
function spaceType(value: string | null | undefined): SpaceType | undefined {
  if (!value) return undefined;
  return (Object.keys(SPACE_TYPE_LABELS) as SpaceType[]).find((key) => key === value);
}
function placeCategory(value: string | null | undefined): PlaceCategory | undefined {
  if (!value) return undefined;
  return (Object.keys(PLACE_CATEGORY_LABELS) as PlaceCategory[]).find((key) => key === value);
}

function fetchPage(
  kind: BrowseKind,
  filters: BrowseFilters,
  cursor: string | null,
): Promise<CursorPage<BrowseItem>> {
  const limit = filters.limit ?? 12;
  const common = { cursor, limit, sort: filters.sort };

  switch (kind) {
    case "professionals":
      return repositories.professionals.list({
        ...common,
        city_slug: filters.citySlug,
        query: filters.query,
        category: professionalCategory(filters.category),
        min_rating: filters.minRating ?? undefined,
        verified_only: filters.verifiedOnly,
        available_only: filters.availableOnly,
      });
    case "products":
      return repositories.products.list({
        ...common,
        city_slug: filters.citySlug,
        query: filters.query,
        category: storeCategory(filters.category),
        min_price_kobo: filters.minKobo ?? undefined,
        max_price_kobo: filters.maxKobo ?? undefined,
      });
    case "used":
      return repositories.products.listUsed({
        ...common,
        city_slug: filters.citySlug,
        query: filters.query,
        category: storeCategory(filters.category),
        min_price_kobo: filters.minKobo ?? undefined,
        max_price_kobo: filters.maxKobo ?? undefined,
      });
    case "rentals":
      return repositories.rentals.list({
        ...common,
        city_slug: filters.citySlug,
        query: filters.query,
        category: rentalCategory(filters.category),
        max_daily_kobo: filters.maxKobo ?? undefined,
      });
    case "spaces":
      return repositories.spaces.list({
        ...common,
        city_slug: filters.citySlug,
        query: filters.query,
        type: spaceType(filters.category),
        max_price_kobo: filters.maxKobo ?? undefined,
      });
    case "places":
      return repositories.places.list({
        ...common,
        city_slug: filters.citySlug,
        query: filters.query,
        category: placeCategory(filters.category),
        open_now: filters.openNow || undefined,
      });
  }
}

/**
 * One infinite query for every browse tab. The repository differs; the page
 * shape does not, so the grid, skeleton, empty and error states are shared.
 */
export function useBrowseInfinite(kind: BrowseKind, filters: BrowseFilters) {
  return useInfiniteQuery({
    queryKey: queryKeys.browse.list(kind, filters),
    queryFn: ({ pageParam }) => fetchPage(kind, filters, pageParam),
    initialPageParam: null as string | null,
    getNextPageParam: (last) => last.next_cursor,
    staleTime: 30_000,
  });
}

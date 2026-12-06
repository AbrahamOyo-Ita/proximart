import type { ListingSort } from "@proximart/shared";
import { HOME_TABS, type BrowseKind, type HomeFilters } from "./home-params";

/** `/search` shows one vertical at a time, but `all` is a real tab too. */
export type SearchType = "all" | BrowseKind;

export const SEARCH_TYPES: { id: SearchType; label: string; countKey: keyof SearchCountsShape }[] = [
  { id: "all", label: "All", countKey: "all" },
  { id: "professionals", label: "Services", countKey: "professionals" },
  { id: "products", label: "Marketplace", countKey: "products" },
  { id: "used", label: "Used", countKey: "used" },
  { id: "rentals", label: "Rentals", countKey: "rentals" },
  { id: "spaces", label: "Spaces", countKey: "spaces" },
  { id: "places", label: "Places", countKey: "places" },
];

export type SearchCountsShape = {
  all: number;
  professionals: number;
  products: number;
  used: number;
  rentals: number;
  spaces: number;
  places: number;
};

export function parseType(value: string | null): SearchType {
  return SEARCH_TYPES.find((entry) => entry.id === value)?.id ?? "all";
}

export type SearchView = "list" | "map";

export function parseView(value: string | null): SearchView {
  return value === "map" ? "map" : "list";
}

export const SEARCH_SORTS: { value: ListingSort; label: string }[] = [
  { value: "recommended", label: "Recommended" },
  { value: "rating", label: "Best rated" },
  { value: "price_asc", label: "Lowest price" },
  { value: "price_desc", label: "Highest price" },
  { value: "newest", label: "Newest" },
  { value: "distance", label: "Nearest" },
];

const SORTS: ListingSort[] = ["recommended", "rating", "price_asc", "price_desc", "newest", "distance"];

function num(value: string | null): number | null {
  if (!value) return null;
  const parsed = Number.parseInt(value, 10);
  return Number.isFinite(parsed) ? parsed : null;
}

function flag(value: string | null): boolean {
  return value === "1" || value === "true";
}

/**
 * `/search` uses the same filter vocabulary as the homepage (`q`, `category`,
 * `min`, `max`, `rating`, `verified`, `available`, `open`, `near`, `distance`,
 * `sort`) plus `type` and `view`. One parser for both means a filter link copied
 * from home keeps working here.
 */
export function parseSearchParams(params: URLSearchParams): {
  type: SearchType;
  view: SearchView;
  filters: HomeFilters;
} {
  const sortParam = params.get("sort");
  return {
    type: parseType(params.get("type")),
    view: parseView(params.get("view")),
    filters: {
      query: params.get("q")?.trim().slice(0, 80) ?? "",
      category: params.get("category"),
      sort: SORTS.find((entry) => entry === sortParam) ?? "recommended",
      minKobo: num(params.get("min")),
      maxKobo: num(params.get("max")),
      minRating: num(params.get("rating")),
      verifiedOnly: flag(params.get("verified")),
      availableOnly: flag(params.get("available")),
      openNow: flag(params.get("open")),
      nearMe: flag(params.get("near")),
      distanceKm: num(params.get("distance")),
    },
  };
}

export function serializeSearchParams(
  type: SearchType,
  view: SearchView,
  filters: HomeFilters,
): string {
  const params = new URLSearchParams();
  if (filters.query) params.set("q", filters.query);
  if (type !== "all") params.set("type", type);
  if (view === "map") params.set("view", "map");
  if (filters.category) params.set("category", filters.category);
  if (filters.sort !== "recommended") params.set("sort", filters.sort);
  if (filters.minKobo !== null) params.set("min", String(filters.minKobo));
  if (filters.maxKobo !== null) params.set("max", String(filters.maxKobo));
  if (filters.minRating !== null) params.set("rating", String(filters.minRating));
  if (filters.verifiedOnly) params.set("verified", "1");
  if (filters.availableOnly) params.set("available", "1");
  if (filters.openNow) params.set("open", "1");
  if (filters.nearMe) params.set("near", "1");
  if (filters.distanceKm !== null) params.set("distance", String(filters.distanceKm));
  const query = params.toString();
  return query ? `/search?${query}` : "/search";
}

/** The verticals that have a real address worth putting on a map. */
export const MAP_TYPES: BrowseKind[] = ["professionals", "rentals", "spaces", "places"];

export function kindForSearchType(type: SearchType): BrowseKind | null {
  if (type === "all") return null;
  return HOME_TABS.find((entry) => entry.kind === type)?.kind ?? null;
}

export function searchTitle(type: SearchType, query: string): string {
  const found = SEARCH_TYPES.find((entry) => entry.id === type);
  const label = type === "all" ? "Everything" : (found?.label ?? "Results");
  return query ? `${label} for “${query}”` : label;
}

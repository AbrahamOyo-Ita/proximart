import type { ListingSort } from "@proximart/shared";

/** The eight tabs of the marketplace home. `all` and `pay` are curated. */
export type HomeTabId =
  | "all"
  | "services"
  | "marketplace"
  | "used"
  | "rentals"
  | "spaces"
  | "places"
  | "pay";

export type BrowseKind = "professionals" | "products" | "used" | "rentals" | "spaces" | "places";

export const HOME_TABS: { id: HomeTabId; label: string; kind?: BrowseKind }[] = [
  { id: "all", label: "All" },
  { id: "services", label: "Services", kind: "professionals" },
  { id: "marketplace", label: "Marketplace", kind: "products" },
  { id: "used", label: "Used", kind: "used" },
  { id: "rentals", label: "Rentals", kind: "rentals" },
  { id: "spaces", label: "Spaces", kind: "spaces" },
  { id: "places", label: "Places", kind: "places" },
  { id: "pay", label: "Pay" },
];

export function kindForTab(tab: HomeTabId): BrowseKind | null {
  return HOME_TABS.find((entry) => entry.id === tab)?.kind ?? null;
}

export function parseTab(value: string | null): HomeTabId {
  const found = HOME_TABS.find((entry) => entry.id === value);
  return found?.id ?? "all";
}

export type HomeFilters = {
  query: string;
  category: string | null;
  sort: ListingSort;
  minKobo: number | null;
  maxKobo: number | null;
  minRating: number | null;
  verifiedOnly: boolean;
  availableOnly: boolean;
  openNow: boolean;
  nearMe: boolean;
  distanceKm: number | null;
};

export const EMPTY_FILTERS: HomeFilters = {
  query: "",
  category: null,
  sort: "recommended",
  minKobo: null,
  maxKobo: null,
  minRating: null,
  verifiedOnly: false,
  availableOnly: false,
  openNow: false,
  nearMe: false,
  distanceKm: null,
};

const SORTS: ListingSort[] = ["recommended", "rating", "price_asc", "price_desc", "newest", "distance"];

function num(value: string | null): number | null {
  if (!value) return null;
  const parsed = Number.parseInt(value, 10);
  return Number.isFinite(parsed) ? parsed : null;
}

function flag(value: string | null): boolean {
  return value === "1" || value === "true";
}

/** Parse the home query string. Bad input is ignored, never thrown. */
export function parseFilters(params: URLSearchParams): HomeFilters {
  const sortParam = params.get("sort");
  const sort = SORTS.find((entry) => entry === sortParam) ?? "recommended";
  return {
    query: params.get("q")?.trim() ?? "",
    category: params.get("category"),
    sort,
    minKobo: num(params.get("min")),
    maxKobo: num(params.get("max")),
    minRating: num(params.get("rating")),
    verifiedOnly: flag(params.get("verified")),
    availableOnly: flag(params.get("available")),
    openNow: flag(params.get("open")),
    nearMe: flag(params.get("near")),
    distanceKm: num(params.get("distance")),
  };
}

/** Serialise tab + filters back into a query string, dropping defaults. */
export function serializeHomeParams(tab: HomeTabId, filters: HomeFilters): string {
  const params = new URLSearchParams();
  if (tab !== "all") params.set("tab", tab);
  if (filters.query) params.set("q", filters.query);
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
  return query ? `/?${query}` : "/";
}

export function activeFilterCount(filters: HomeFilters): number {
  let count = 0;
  if (filters.minKobo !== null || filters.maxKobo !== null) count += 1;
  if (filters.minRating !== null) count += 1;
  if (filters.verifiedOnly) count += 1;
  if (filters.availableOnly || filters.openNow) count += 1;
  if (filters.distanceKm !== null) count += 1;
  if (filters.nearMe) count += 1;
  return count;
}

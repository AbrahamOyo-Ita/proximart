/**
 * Route helpers. Listing detail screens are the next milestone, so cards link
 * to the filtered explore tab rather than a URL that 404s. When detail routes
 * land, only this file changes.
 */
export type ExploreTab =
  | "professionals"
  | "stores"
  | "products"
  | "used"
  | "rentals"
  | "spaces"
  | "places"
  | "deals";

export const EXPLORE_TABS: { value: ExploreTab; label: string }[] = [
  { value: "professionals", label: "Professionals" },
  { value: "stores", label: "Stores" },
  { value: "used", label: "Buy & sell" },
  { value: "rentals", label: "Rentals" },
  { value: "spaces", label: "Spaces" },
  { value: "places", label: "Places" },
  { value: "deals", label: "Deals" },
];

export function exploreHref(
  tab: ExploreTab,
  params: Record<string, string | undefined> = {},
): string {
  const search = new URLSearchParams({ tab });
  for (const [key, value] of Object.entries(params)) {
    if (value) search.set(key, value);
  }
  return `/explore?${search.toString()}`;
}

/**
 * Where a card links today. `slug` is carried so that, once detail routes
 * exist, the href can become `/${kind}/${slug}` with no call-site changes.
 */
export function buildDemoHref(kind: ExploreTab, slug: string): string {
  void slug;
  return exploreHref(kind);
}

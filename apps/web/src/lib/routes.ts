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
 * Where a card links. Detail routes now exist, so every card is one tap from the
 * real page; `exploreHref` stays for the "see everything in this tab" links.
 */
export function buildDemoHref(kind: ExploreTab, slug: string): string {
  switch (kind) {
    case "professionals":
      return `/p/${slug}`;
    case "products":
    case "used":
      return `/item/${slug}`;
    case "rentals":
      return `/rent/${slug}`;
    case "spaces":
      return `/space/${slug}`;
    case "places":
      return `/place/${slug}`;
    case "stores":
      return `/s/${slug}`;
    case "deals":
      return exploreHref("deals");
  }
}

/** City and city-category URLs. Slugs are already safe; this keeps them honest. */
export function cityHref(citySlug: string): string {
  return `/${citySlug}`;
}

export function categoryHref(citySlug: string, kind: string, category: string): string {
  return `/${citySlug}/${kind}/${category}`;
}

/** Search results route. Query is encoded, never interpolated raw. */
export function searchHref(query: string): string {
  const trimmed = query.trim();
  return trimmed ? `/search?q=${encodeURIComponent(trimmed)}` : "/search";
}

/** Sign-up with a preselected seller role, used by the "Earn" band. */
export function signUpHref(role: "professional" | "vendor" | "host" | "seller"): string {
  return `/sign-up?role=${role}`;
}

import {
  PLACE_CATEGORY_LABELS,
  PROFESSIONAL_CATEGORY_LABELS,
  RENTAL_CATEGORY_LABELS,
  SPACE_TYPE_LABELS,
  STORE_CATEGORY_LABELS,
  type City,
  type CitySlug,
  type Deal,
  type IntegrityBreakdown,
  type Place,
  type Product,
  type Professional,
  type ProfessionalCategory,
  type RentalItem,
  type Review,
  type Space,
  type Store,
  type UsedItem,
} from "@proximart/shared";
import { repositories } from "@/data";

/**
 * Server-side reads for the public pages.
 *
 * These are the only functions allowed to touch the repositories from a server
 * component, and they exist so `generateMetadata`, the OG image route and the
 * page body all read the same record. They never mutate.
 */

export type CityHub = { city: City; areas: Awaited<ReturnType<typeof repositories.geo.listAreas>> };

export async function getCityHub(slug: CitySlug): Promise<CityHub | null> {
  const city = await repositories.geo.getCity(slug);
  if (!city) return null;
  const areas = await repositories.geo.listAreas(slug);
  return { city, areas };
}

export type HubType = "professionals" | "products" | "used" | "rentals" | "spaces" | "places";

const TYPE_LABELS: Record<HubType, string> = {
  professionals: "Professionals",
  products: "Marketplace",
  used: "Used items",
  rentals: "Rentals",
  spaces: "Spaces",
  places: "Places",
};

export function hubTypeLabel(type: HubType): string {
  return TYPE_LABELS[type];
}

export function isHubType(value: string): value is HubType {
  return value in TYPE_LABELS;
}

export type CategoryHub = {
  city: City;
  type: HubType;
  category: string;
  label: string;
  professionals: Professional[];
  products: Product[];
  used: UsedItem[];
  rentals: RentalItem[];
  spaces: Space[];
  places: Place[];
};

const PROFESSIONAL_TYPES = Object.keys(PROFESSIONAL_CATEGORY_LABELS) as ProfessionalCategory[];

/** Map a URL slug such as `electricians` onto the category enum. */
export function resolveProfessionalCategory(slug: string): ProfessionalCategory | null {
  for (const key of PROFESSIONAL_TYPES) {
    const label = PROFESSIONAL_CATEGORY_LABELS[key];
    const plain = label.toLowerCase().replace(/[^a-z]+/g, "-");
    const candidates = [key, key.replace(/_/g, "-"), plain, `${plain}s`];
    if (candidates.includes(slug)) return key;
  }
  return null;
}

export function resolveCategory(type: HubType, slug: string): { key: string; label: string } | null {
  if (type === "professionals") {
    const key = resolveProfessionalCategory(slug);
    return key ? { key, label: PROFESSIONAL_CATEGORY_LABELS[key] } : null;
  }
  const maps: Record<Exclude<HubType, "professionals">, Record<string, string>> = {
    products: STORE_CATEGORY_LABELS,
    used: STORE_CATEGORY_LABELS,
    rentals: RENTAL_CATEGORY_LABELS,
    spaces: SPACE_TYPE_LABELS,
    places: PLACE_CATEGORY_LABELS,
  };
  const map = maps[type];
  const entry = Object.entries(map).find(
    ([key, label]) => key === slug || label.toLowerCase().replace(/[^a-z]+/g, "-") === slug,
  );
  return entry ? { key: entry[0], label: entry[1] } : null;
}

export async function getProfessionalDetail(slug: string) {
  const professional = await repositories.professionals.getBySlug(slug);
  if (!professional) return null;
  const [reviews, breakdown, related, area, city, services] = await Promise.all([
    repositories.reviews.listForSubject("professional", professional.id, 12),
    repositories.trust.getIntegrityBreakdown(professional.id, professional.integrity_score),
    repositories.professionals.listRelated(professional.id, 4),
    repositories.geo.getArea(professional.area_id),
    repositories.geo.getCity("calabar"),
    repositories.professionals.listServices(professional.id),
  ]);
  return { professional, reviews, breakdown, related, area, city, services };
}

export type ProfessionalDetail = NonNullable<Awaited<ReturnType<typeof getProfessionalDetail>>>;

export async function getItemDetail(slug: string) {
  const product = await repositories.products.getBySlug(slug);
  if (product) {
    const storeSlug = product.store_name.toLowerCase().replace(/[^a-z0-9]+/g, "-");
    const [store, similar, reviews, fromStore] = await Promise.all([
      repositories.stores.getBySlug(storeSlug),
      repositories.products.listSimilar(slug, 4),
      repositories.reviews.listForSubject("product", product.id, 6),
      repositories.products.listForStore(product.store_id, 4),
    ]);
    return {
      kind: "product" as const,
      product,
      used: null,
      store,
      similar,
      sellerItems: fromStore,
      reviews,
    };
  }

  const used = await repositories.products.getUsedBySlug(slug);
  if (!used) return null;
  const [similar, sellerItems, reviews] = await Promise.all([
    repositories.products.listUsed({ city_slug: "calabar", limit: 4, cursor: null, sort: "recommended" }),
    repositories.products.listFromSeller(used.seller_id, 4),
    repositories.reviews.listForSubject("product", used.id, 6),
  ]);
  return {
    kind: "used" as const,
    used,
    product: null,
    store: null,
    similar: similar.items,
    sellerItems,
    reviews,
  };
}

export type ItemDetail = NonNullable<Awaited<ReturnType<typeof getItemDetail>>>;

export async function getRentalDetail(slug: string) {
  const rental = await repositories.rentals.getBySlug(slug);
  if (!rental) return null;
  const [bookedDates, reviews, similar, area] = await Promise.all([
    repositories.rentals.listBookedDates(rental.id),
    repositories.reviews.listForSubject("rental", rental.id, 6),
    repositories.rentals.list({ city_slug: "calabar", limit: 4, cursor: null, sort: "recommended" }),
    repositories.geo.getArea(rental.area_id),
  ]);
  return { rental, bookedDates, reviews, similar: similar.items, area };
}
export type RentalDetail = NonNullable<Awaited<ReturnType<typeof getRentalDetail>>>;

export async function getSpaceDetail(slug: string) {
  const space = await repositories.spaces.getBySlug(slug);
  if (!space) return null;
  const [bookedDates, reviews, similar, area] = await Promise.all([
    repositories.spaces.listBookedDates(space.id),
    repositories.reviews.listForSubject("space", space.id, 6),
    repositories.spaces.list({ city_slug: "calabar", limit: 4, cursor: null, sort: "recommended" }),
    repositories.geo.getArea(space.area_id),
  ]);
  return { space, bookedDates, reviews, similar: similar.items, area };
}
export type SpaceDetail = NonNullable<Awaited<ReturnType<typeof getSpaceDetail>>>;

export async function getPlaceDetail(slug: string) {
  const place = await repositories.places.getBySlug(slug);
  if (!place) return null;
  const [reviews, nearby, area] = await Promise.all([
    repositories.reviews.listForSubject("place", place.id, 8),
    repositories.places.list({ city_slug: "calabar", limit: 4, cursor: null, sort: "rating" }),
    repositories.geo.getArea(place.area_id),
  ]);
  return { place, reviews, nearby: nearby.items, area };
}
export type PlaceDetail = NonNullable<Awaited<ReturnType<typeof getPlaceDetail>>>;

export async function getStoreDetail(slug: string) {
  const store = await repositories.stores.getBySlug(slug);
  if (!store) return null;
  const [products, deals, reviews, area, following] = await Promise.all([
    repositories.products.listForStore(store.id, 12),
    repositories.stores.listDeals(store.id),
    repositories.reviews.listForSubject("store", store.id, 8),
    repositories.geo.getArea(store.area_id),
    repositories.stores.isFollowing(store.id),
  ]);
  return { store, products, deals, reviews, area, following };
}
export type StoreDetail = NonNullable<Awaited<ReturnType<typeof getStoreDetail>>>;

export async function getCategoryHub(
  citySlug: CitySlug,
  type: HubType,
  categorySlug: string,
): Promise<CategoryHub | null> {
  const city = await repositories.geo.getCity(citySlug);
  const resolved = resolveCategory(type, categorySlug);
  if (!city || !resolved) return null;

  const base = { city_slug: citySlug, limit: 24, cursor: null, sort: "recommended" as const };
  const hub: CategoryHub = {
    city,
    type,
    category: resolved.key,
    label: resolved.label,
    professionals: [],
    products: [],
    used: [],
    rentals: [],
    spaces: [],
    places: [],
  };

  switch (type) {
    case "professionals": {
      const page = await repositories.professionals.list({
        ...base,
        category: resolved.key as ProfessionalCategory,
      });
      hub.professionals = page.items;
      break;
    }
    case "products": {
      const page = await repositories.products.list({ ...base, category: resolved.key as never });
      hub.products = page.items;
      break;
    }
    case "used": {
      const page = await repositories.products.listUsed({ ...base, category: resolved.key as never });
      hub.used = page.items;
      break;
    }
    case "rentals": {
      const page = await repositories.rentals.list({ ...base, category: resolved.key as never });
      hub.rentals = page.items;
      break;
    }
    case "spaces": {
      const page = await repositories.spaces.list({ ...base, type: resolved.key as never });
      hub.spaces = page.items;
      break;
    }
    case "places": {
      const page = await repositories.places.list({ ...base, category: resolved.key as never });
      hub.places = page.items;
      break;
    }
  }

  return hub;
}

/** Featured records for the city landing page, one row per vertical. */
export async function getCityOverview(citySlug: CitySlug) {
  const base = { city_slug: citySlug, limit: 4, cursor: null, sort: "recommended" as const };
  const [professionals, products, rentals, spaces, places] = await Promise.all([
    repositories.professionals.list(base),
    repositories.products.list(base),
    repositories.rentals.list(base),
    repositories.spaces.list(base),
    repositories.places.list(base),
  ]);
  return {
    professionals: professionals.items,
    products: products.items,
    rentals: rentals.items,
    spaces: spaces.items,
    places: places.items,
  };
}

export async function listStoreDeals(limit = 4): Promise<{ store: Store; deals: Deal[] }[]> {
  const stores = await repositories.stores.list({
    city_slug: "calabar",
    limit,
    cursor: null,
    sort: "rating",
  });
  const withDeals = await Promise.all(
    stores.items.map(async (store) => ({ store, deals: await repositories.stores.listDeals(store.id) })),
  );
  return withDeals.filter((entry) => entry.deals.length > 0);
}

export type { IntegrityBreakdown, Review };

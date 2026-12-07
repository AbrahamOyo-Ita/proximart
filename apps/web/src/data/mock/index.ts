import {
  PROFESSIONAL_CATEGORY_LABELS,
  type Area,
  type BillProduct,
  type Booking,
  type CartItem,
  type City,
  type CitySlug,
  type Conversation,
  type CursorPage,
  type Deal,
  type Message,
  type Notification,
  type Order,
  type Place,
  type Product,
  type Professional,
  type Quote,
  type RentalItem,
  type Review,
  type ServiceRequest,
  type Space,
  type Store,
  type UsedItem,
} from "@proximart/shared";
import type { Repositories } from "../types";
import { mockAuthRepo, mockOnboardingRepo } from "./auth";
import { listBlockedDates } from "./blocked-dates";
import { buildIntegrityBreakdown } from "./integrity";
import {
  mockBookingsRepo,
  mockChatRepo,
  mockCustomerRepo,
  mockDisputesRepo,
  mockNotificationsRepo,
  mockOrdersRepo,
  mockRequestsRepo,
  mockSearchRepo,
} from "./customer";
import { mockBillsRepo } from "./pay";
import { mockAdminRepo } from "./admin";
import {
  mockBusinessManageRepo,
  mockProRepo,
  mockRentalManageRepo,
  mockSpaceManageRepo,
  mockStoreRepo,
  mockWorkspaceRepo,
} from "./workspace";
import { matchesQuery as matchQuery, paginate, simulate } from "./utils";
import {
  AREAS,
  BILL_PURCHASES,
  BOOKINGS,
  CITIES,
  CONVERSATIONS,
  MESSAGES,
  NOTIFICATIONS,
  ORDERS,
  PLACES,
  PRODUCTS,
  PROFESSIONALS,
  QUOTES,
  RENTALS,
  REVIEWS,
  SERVICE_REQUESTS,
  SPACES,
  STORES,
  USED_ITEMS,
  buildBillProducts,
  buildDeals,
} from "./seed";

const DEALS = buildDeals();
const BILL_PRODUCTS = buildBillProducts();

const areaById = new Map(AREAS.map((area) => [area.id, area]));

function cityIdForSlug(slug: CitySlug | undefined): string | undefined {
  if (!slug) return undefined;
  return CITIES.find((city) => city.slug === slug)?.id;
}

function areaIdForSlug(slug: string | undefined): string | undefined {
  if (!slug) return undefined;
  return AREAS.find((area) => area.slug === slug)?.id;
}

function sortBy<T>(items: T[], compare: (a: T, b: T) => number): T[] {
  return [...items].sort(compare);
}

/* -------------------------------------------------------------------------- */
/* Cart persistence                                                           */
/* -------------------------------------------------------------------------- */

const CART_KEY = "proximart.cart.v1";

function readCart(): CartItem[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(CART_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as CartItem[]) : [];
  } catch {
    return [];
  }
}

function writeCart(items: CartItem[]): CartItem[] {
  if (typeof window !== "undefined") {
    try {
      window.localStorage.setItem(CART_KEY, JSON.stringify(items));
    } catch {
      // Private mode / quota: the cart still works for this session via the
      // returned value and React Query cache. Nothing to recover here.
    }
  }
  return items;
}

function cartItemFromId(id: string, quantity: number): CartItem | null {
  const product = PRODUCTS.find((candidate) => candidate.id === id);
  if (product) {
    return {
      id: product.id,
      item_kind: "product",
      item_id: product.id,
      slug: product.slug,
      name: product.name,
      image_url: product.images[0]?.url ?? "",
      unit_price_kobo: product.price_kobo,
      quantity,
      store_id: product.store_id,
      store_name: product.store_name,
      max_quantity: Math.max(1, product.stock),
      price_unit: "item",
      starts_on: null,
      ends_on: null,
    };
  }

  const used = USED_ITEMS.find((candidate) => candidate.id === id);
  if (used) {
    return {
      id: used.id,
      item_kind: "used",
      item_id: used.id,
      slug: used.slug,
      name: used.title,
      image_url: used.images[0]?.url ?? "",
      unit_price_kobo: used.price_kobo,
      quantity: 1,
      store_id: null,
      store_name: null,
      max_quantity: 1,
      price_unit: "item",
      starts_on: null,
      ends_on: null,
    };
  }

  const rental = RENTALS.find((candidate) => candidate.id === id);
  if (rental) {
    return {
      id: rental.id,
      item_kind: "rental",
      item_id: rental.id,
      slug: rental.slug,
      name: rental.name,
      image_url: rental.images[0]?.url ?? "",
      unit_price_kobo: rental.price_per_day_kobo,
      quantity,
      store_id: null,
      store_name: rental.owner_name,
      max_quantity: rental.max_days,
      price_unit: "day",
      starts_on: null,
      ends_on: null,
    };
  }

  const space = SPACES.find((candidate) => candidate.id === id);
  if (space) {
    return {
      id: space.id,
      item_kind: "space",
      item_id: space.id,
      slug: space.slug,
      name: space.name,
      image_url: space.images[0]?.url ?? "",
      unit_price_kobo: space.price_kobo,
      quantity,
      store_id: null,
      store_name: space.host_name,
      max_quantity: 30,
      price_unit: space.price_unit,
      starts_on: null,
      ends_on: null,
    };
  }

  return null;
}

/* -------------------------------------------------------------------------- */
/* Repositories                                                               */
/* -------------------------------------------------------------------------- */

export const mockRepositories: Repositories = {
  admin: mockAdminRepo,
  workspace: mockWorkspaceRepo,
  pro: mockProRepo,
  store: mockStoreRepo,
  rentalManage: mockRentalManageRepo,
  spaceManage: mockSpaceManageRepo,
  businessManage: mockBusinessManageRepo,
  auth: mockAuthRepo,
  onboarding: mockOnboardingRepo,
  geo: {
    listCities: () => simulate(() => CITIES),
    getCity: (slug) => simulate(() => CITIES.find((city) => city.slug === slug) ?? null),
    listAreas: (citySlug) =>
      simulate(() =>
        sortBy(
          AREAS.filter((area) => area.city_slug === citySlug),
          (a, b) => a.name.localeCompare(b.name),
        ),
      ),
    getArea: (slug) => simulate(() => AREAS.find((area) => area.slug === slug) ?? null),
  },

  professionals: {
    list: (filters) =>
      simulate(() => {
        const cityId = cityIdForSlug(filters.city_slug);
        const areaId = areaIdForSlug(filters.area_slug);

        let rows = PROFESSIONALS.filter((professional) => {
          if (cityId && professional.city_id !== cityId) return false;
          if (areaId && professional.area_id !== areaId) return false;
          if (filters.category && professional.category !== filters.category) return false;
          if (filters.min_rating && professional.rating < filters.min_rating) return false;
          if (filters.available_only && !professional.is_available) return false;
          if (
            filters.verified_only &&
            !professional.verification.some((level) => level === "identity" || level === "business")
          ) {
            return false;
          }
          return matchQuery(
            [
              professional.display_name,
              professional.business_name,
              professional.headline,
              PROFESSIONAL_CATEGORY_LABELS[professional.category],
              areaById.get(professional.area_id)?.name,
            ],
            filters.query,
          );
        });

        switch (filters.sort) {
          case "rating":
            rows = sortBy(rows, (a, b) => b.rating - a.rating || b.review_count - a.review_count);
            break;
          case "price_asc":
            rows = sortBy(rows, (a, b) => a.starting_price_kobo - b.starting_price_kobo);
            break;
          case "price_desc":
            rows = sortBy(rows, (a, b) => b.starting_price_kobo - a.starting_price_kobo);
            break;
          case "newest":
            rows = sortBy(rows, (a, b) => b.created_at.localeCompare(a.created_at));
            break;
          default:
            rows = sortBy(
              rows,
              (a, b) =>
                // A new provider ranks as a mid score, not as zero.
                (b.integrity_score ?? 60) +
                b.rating * 4 +
                (b.is_available ? 3 : 0) -
                ((a.integrity_score ?? 60) + a.rating * 4 + (a.is_available ? 3 : 0)),
            );
        }

        return paginate(rows, filters.cursor, filters.limit);
      }),

    getBySlug: (slug) =>
      simulate(() => PROFESSIONALS.find((professional) => professional.slug === slug) ?? null),

    listRelated: (id, limit) =>
      simulate(() => {
        const target = PROFESSIONALS.find((professional) => professional.id === id);
        if (!target) return [];
        return sortBy(
          PROFESSIONALS.filter(
            (professional) => professional.id !== id && professional.category === target.category,
          ),
          (a, b) =>
            Number(b.area_id === target.area_id) - Number(a.area_id === target.area_id) ||
            b.rating - a.rating,
        ).slice(0, limit);
      }),
    listServices: (professionalId) =>
      simulate(
        () => PROFESSIONALS.find((professional) => professional.id === professionalId)?.services ?? [],
      ),
  },

  stores: {
    list: (filters) =>
      simulate(() => {
        const cityId = cityIdForSlug(filters.city_slug);
        let rows = STORES.filter((store) => {
          if (cityId && store.city_id !== cityId) return false;
          if (filters.category && store.category !== filters.category) return false;
          return matchQuery([store.name, store.tagline, store.description], filters.query);
        });
        if (filters.sort === "rating") rows = sortBy(rows, (a, b) => b.rating - a.rating);
        return paginate(rows, filters.cursor, filters.limit);
      }),
    getBySlug: (slug) => simulate(() => STORES.find((store) => store.slug === slug) ?? null),
    listDeals: (storeId) => simulate(() => readDeals(storeId)),
    isFollowing: (storeId) => simulate(() => readFollows().includes(storeId), { latency: 120 }),
    setFollowing: (storeId, following) =>
      simulate(
        () => {
          const next = new Set(readFollows());
          if (following) next.add(storeId);
          else next.delete(storeId);
          writeFollows([...next]);
          return following;
        },
        { latency: 260 },
      ),
  },

  products: {
    list: (filters) =>
      simulate(() => {
        const cityId = cityIdForSlug(filters.city_slug);
        const store = filters.store_slug
          ? STORES.find((candidate) => candidate.slug === filters.store_slug)
          : undefined;

        let rows = PRODUCTS.filter((product) => {
          if (cityId && product.city_id !== cityId) return false;
          if (store && product.store_id !== store.id) return false;
          if (filters.category && product.category !== filters.category) return false;
          if (filters.condition && product.condition !== filters.condition) return false;
          if (filters.min_price_kobo && product.price_kobo < filters.min_price_kobo) return false;
          if (filters.max_price_kobo && product.price_kobo > filters.max_price_kobo) return false;
          return matchQuery(
            [product.name, product.description, product.store_name, ...product.tags],
            filters.query,
          );
        });

        switch (filters.sort) {
          case "price_asc":
            rows = sortBy(rows, (a, b) => a.price_kobo - b.price_kobo);
            break;
          case "price_desc":
            rows = sortBy(rows, (a, b) => b.price_kobo - a.price_kobo);
            break;
          case "rating":
            rows = sortBy(rows, (a, b) => b.rating - a.rating);
            break;
          case "newest":
            rows = sortBy(rows, (a, b) => b.created_at.localeCompare(a.created_at));
            break;
          default:
            rows = sortBy(rows, (a, b) => b.review_count - a.review_count);
        }

        return paginate(rows, filters.cursor, filters.limit);
      }),

    listUsed: (filters) =>
      simulate(() => {
        const cityId = cityIdForSlug(filters.city_slug);
        let rows = USED_ITEMS.filter((item) => {
          if (cityId && item.city_id !== cityId) return false;
          if (filters.category && item.category !== filters.category) return false;
          if (filters.min_price_kobo && item.price_kobo < filters.min_price_kobo) return false;
          if (filters.max_price_kobo && item.price_kobo > filters.max_price_kobo) return false;
          return matchQuery([item.title, item.description, item.seller_name], filters.query);
        });
        if (filters.sort === "price_asc")
          rows = sortBy(rows, (a, b) => a.price_kobo - b.price_kobo);
        if (filters.sort === "price_desc")
          rows = sortBy(rows, (a, b) => b.price_kobo - a.price_kobo);
        if (filters.sort === "newest")
          rows = sortBy(rows, (a, b) => b.created_at.localeCompare(a.created_at));
        return paginate(rows, filters.cursor, filters.limit);
      }),

    getBySlug: (slug) => simulate(() => PRODUCTS.find((product) => product.slug === slug) ?? null),
    getUsedBySlug: (slug) => simulate(() => USED_ITEMS.find((item) => item.slug === slug) ?? null),
    listForStore: (storeId, limit) =>
      simulate(() => PRODUCTS.filter((product) => product.store_id === storeId).slice(0, limit)),
    listSimilar: (slug, limit) =>
      simulate(() => {
        const source = PRODUCTS.find((product) => product.slug === slug);
        const rows = PRODUCTS.filter(
          (product) =>
            product.slug !== slug &&
            (!source || product.category === source.category || product.store_id === source.store_id),
        );
        return sortBy(rows, (a, b) => b.rating - a.rating).slice(0, limit);
      }),
    listFromSeller: (sellerId, limit) =>
      simulate(() => USED_ITEMS.filter((item) => item.seller_id === sellerId).slice(0, limit)),
  },

  rentals: {
    list: (filters) =>
      simulate(() => {
        const cityId = cityIdForSlug(filters.city_slug);
        let rows = RENTALS.filter((rental) => {
          if (cityId && rental.city_id !== cityId) return false;
          if (filters.category && rental.category !== filters.category) return false;
          if (filters.max_daily_kobo && rental.price_per_day_kobo > filters.max_daily_kobo)
            return false;
          return matchQuery(
            [rental.name, rental.description, rental.owner_name, ...rental.specs],
            filters.query,
          );
        });
        if (filters.sort === "price_asc")
          rows = sortBy(rows, (a, b) => a.price_per_day_kobo - b.price_per_day_kobo);
        if (filters.sort === "price_desc")
          rows = sortBy(rows, (a, b) => b.price_per_day_kobo - a.price_per_day_kobo);
        if (filters.sort === "rating") rows = sortBy(rows, (a, b) => b.rating - a.rating);
        return paginate(rows, filters.cursor, filters.limit);
      }),
    getBySlug: (slug) => simulate(() => RENTALS.find((rental) => rental.slug === slug) ?? null),
    listBookedDates: (id) =>
      simulate(() => [...new Set([...bookedDatesFor(`rental:${id}`), ...listBlockedDates(`rental:${id}`)])]),
  },

  spaces: {
    list: (filters) =>
      simulate(() => {
        const cityId = cityIdForSlug(filters.city_slug);
        let rows = SPACES.filter((space) => {
          if (cityId && space.city_id !== cityId) return false;
          if (filters.type && space.type !== filters.type) return false;
          if (filters.min_capacity && space.capacity < filters.min_capacity) return false;
          if (filters.max_price_kobo && space.price_kobo > filters.max_price_kobo) return false;
          return matchQuery(
            [space.name, space.description, space.host_name, ...space.amenities],
            filters.query,
          );
        });
        if (filters.sort === "price_asc")
          rows = sortBy(rows, (a, b) => a.price_kobo - b.price_kobo);
        if (filters.sort === "price_desc")
          rows = sortBy(rows, (a, b) => b.price_kobo - a.price_kobo);
        if (filters.sort === "rating") rows = sortBy(rows, (a, b) => b.rating - a.rating);
        return paginate(rows, filters.cursor, filters.limit);
      }),
    getBySlug: (slug) => simulate(() => SPACES.find((space) => space.slug === slug) ?? null),
    listBookedDates: (id) =>
      simulate(() => [...new Set([...bookedDatesFor(`space:${id}`), ...listBlockedDates(`space:${id}`)])]),
  },

  places: {
    list: (filters) =>
      simulate(() => {
        const cityId = cityIdForSlug(filters.city_slug);
        let rows = PLACES.filter((place) => {
          if (cityId && place.city_id !== cityId) return false;
          if (filters.category && place.category !== filters.category) return false;
          if (filters.open_now && !place.is_open_now) return false;
          return matchQuery([place.name, place.description, place.address], filters.query);
        });
        rows = sortBy(rows, (a, b) => b.rating - a.rating);
        return paginate(rows, filters.cursor, filters.limit);
      }),
    getBySlug: (slug) => simulate(() => PLACES.find((place) => place.slug === slug) ?? null),
    claim: (placeId, input) =>
      simulate(
        () => {
          claimStore.set(placeId, input.name);
          return { status: "pending" as const, review_days: 2 };
        },
        { latency: 700 },
      ),
    suggestEdit: (placeId, input: string) =>
      simulate(() => {
        suggestions.push({ placeId, note: input });
        return { status: "received" as const, reference: `PM-E${suggestions.length}${placeId.slice(-2)}` };
      }),
  },

  deals: {
    list: (filters) =>
      simulate(() =>
        DEALS.filter((deal) => {
          if (filters.city_slug && deal.city_slug !== filters.city_slug) return false;
          if (filters.kind && deal.kind !== filters.kind) return false;
          return true;
        }).slice(0, filters.limit),
      ),
  },

  bills: mockBillsRepo,

  reviews: {
    listForSubject: (subject, subjectId, limit = 6) =>
      simulate(() =>
        sortBy(
          REVIEWS.filter(
            (review) => review.subject_type === subject && review.subject_id === subjectId,
          ),
          (a, b) => b.created_at.localeCompare(a.created_at),
        ).slice(0, limit),
      ),
  },

  trust: {
    getIntegrityBreakdown: (subjectId, score) =>
      simulate(() => (score === null ? null : buildIntegrityBreakdown(subjectId, score))),
  },

  cart: {
    get: () => simulate(() => readCart(), { latency: 120 }),
    add: (item) =>
      simulate(
        () => {
          const existing = readCart();
          const found = existing.find((cartItem) => cartItem.item_id === item.item_id);
          const next = found
            ? existing.map((cartItem) =>
                cartItem.item_id === item.item_id
                  ? {
                      ...cartItem,
                      quantity: Math.min(cartItem.max_quantity, cartItem.quantity + item.quantity),
                    }
                  : cartItem,
              )
            : [...existing, { ...item, id: crypto.randomUUID() }];
          return writeCart(next);
        },
        { latency: 220 },
      ),
    updateQuantity: (id, quantity) =>
      simulate(
        () => {
          const next = readCart()
            .map((cartItem) =>
              cartItem.id === id
                ? { ...cartItem, quantity: Math.max(0, Math.min(cartItem.max_quantity, quantity)) }
                : cartItem,
            )
            .filter((cartItem) => cartItem.quantity > 0);
          return writeCart(next);
        },
        { latency: 180 },
      ),
    remove: (id) =>
      simulate(() => writeCart(readCart().filter((cartItem) => cartItem.id !== id)), {
        latency: 180,
      }),
    clear: () => simulate(() => writeCart([]), { latency: 180 }),
  },

  bookings: mockBookingsRepo,

  orders: mockOrdersRepo,

  requests: mockRequestsRepo,

  conversations: mockChatRepo,

  notifications: mockNotificationsRepo,

  disputes: mockDisputesRepo,
  search: mockSearchRepo,
  customer: mockCustomerRepo,
};

/* -------------------------------------------------------------------------- */
/* Small, user-owned bits of state                                            */
/* -------------------------------------------------------------------------- */

const FOLLOWS_KEY = "proximart.follows.v1";

function readFollows(): string[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(FOLLOWS_KEY);
    return raw ? (JSON.parse(raw) as string[]) : [];
  } catch {
    return [];
  }
}

function writeFollows(ids: string[]): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(FOLLOWS_KEY, JSON.stringify(ids));
  } catch {
    // ignore
  }
}

function readDeals(storeId: string): Deal[] {
  const store = STORES.find((entry) => entry.id === storeId);
  if (!store) return [];
  return DEALS.filter((deal) => deal.merchant_name === store.name).slice(0, 4).length
    ? DEALS.filter((deal) => deal.merchant_name === store.name).slice(0, 4)
    : DEALS.slice(0, 3);
}

/**
 * Booked dates are derived, never random-per-render: the same rental always has
 * the same busy days, which is what a calendar needs to be believable.
 */
function bookedDatesFor(seed: string): string[] {
  let hash = 0;
  for (let index = 0; index < seed.length; index += 1) {
    hash = (hash * 31 + seed.charCodeAt(index)) % 100_000;
  }
  const dates: string[] = [];
  for (let day = 1; day <= 60; day += 1) {
    const value = (hash + day * 37) % 13;
    if (value < 2) dates.push(dayFromDemo(day));
  }
  return dates;
}

function dayFromDemo(offset: number): string {
  const base = new Date("2026-12-06T09:00:00.000Z").getTime();
  return new Date(base + offset * 86_400_000).toISOString().slice(0, 10);
}

const claimStore = new Map<string, string>();
const suggestions: { placeId: string; [key: string]: unknown }[] = [];

/** Handy for the /design route and for tests that need sample entities. */
export const fixtures = {
  professionals: PROFESSIONALS.slice(0, 12),
  professional: PROFESSIONALS[0] as Professional,
  product: PRODUCTS[0] as Product,
  usedItem: USED_ITEMS[0] as UsedItem,
  rental: RENTALS[0] as RentalItem,
  space: SPACES[0] as Space,
  place: PLACES[0] as Place,
  store: STORES[0] as Store,
  deal: DEALS[0] as Deal,
  bill: BILL_PRODUCTS[0] as BillProduct,
  city: CITIES[0] as City,
  area: AREAS[0] as Area,
  review: REVIEWS[0] as Review,
  booking: BOOKINGS[0] as Booking,
  order: ORDERS[0] as Order,
  conversation: CONVERSATIONS[0] as Conversation,
  message: MESSAGES[0] as Message,
  notification: NOTIFICATIONS[0] as Notification,
  quote: QUOTES[0] as Quote,
  request: SERVICE_REQUESTS[0] as ServiceRequest,
  billPurchase: BILL_PURCHASES[0] as NonNullable<(typeof BILL_PURCHASES)[number]>,
  cartItem: cartItemFromId(PRODUCTS[0]!.id, 1) as CartItem,
  breakdown: buildIntegrityBreakdown(PROFESSIONALS[0]!.id, PROFESSIONALS[0]!.integrity_score ?? 0),
};

export type { CursorPage };

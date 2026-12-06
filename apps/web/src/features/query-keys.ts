import type {
  BillFilters,
  DealFilters,
  PlaceFilters,
  ProductFilters,
  ProfessionalFilters,
  RentalFilters,
  ReviewSubject,
  SpaceFilters,
  StoreFilters,
} from "@proximart/shared";

/**
 * One key factory. TanStack Query invalidation and hydration both depend on
 * keys being structurally identical everywhere, so nothing constructs keys
 * inline.
 */
export const queryKeys = {
  onboarding: {
    all: ["onboarding"] as const,
    draft: (role: string) => ["onboarding", "draft", role] as const,
    slug: (slug: string) => ["onboarding", "slug", slug] as const,
    banks: (query: string) => ["onboarding", "banks", query] as const,
    places: (query: string) => ["onboarding", "places", query] as const,
  },
  auth: {
    all: ["auth"] as const,
    sessions: ["auth", "sessions"] as const,
    passkeys: ["auth", "passkeys"] as const,
    draft: (role: string) => ["auth", "draft", role] as const,
  },
  /** Cross-domain browse feed: one key namespace per tab + filter set. */
  browse: {
    all: ["browse"] as const,
    list: (kind: string, filters: Record<string, unknown>) => ["browse", kind, filters] as const,
  },
  geo: {
    all: ["geo"] as const,
    cities: () => ["geo", "cities"] as const,
    city: (slug: string) => ["geo", "city", slug] as const,
    areas: (citySlug: string) => ["geo", "areas", citySlug] as const,
  },
  professionals: {
    all: ["professionals"] as const,
    list: (filters: ProfessionalFilters) => ["professionals", "list", filters] as const,
    infinite: (filters: Omit<ProfessionalFilters, "cursor">) =>
      ["professionals", "infinite", filters] as const,
    detail: (slug: string) => ["professionals", "detail", slug] as const,
    related: (id: string) => ["professionals", "related", id] as const,
  },
  products: {
    all: ["products"] as const,
    list: (filters: ProductFilters) => ["products", "list", filters] as const,
    infinite: (filters: Omit<ProductFilters, "cursor">) =>
      ["products", "infinite", filters] as const,
    detail: (slug: string) => ["products", "detail", slug] as const,
    used: (filters: ProductFilters) => ["products", "used", filters] as const,
    forStore: (storeId: string) => ["products", "store", storeId] as const,
  },
  stores: {
    all: ["stores"] as const,
    list: (filters: StoreFilters) => ["stores", "list", filters] as const,
    detail: (slug: string) => ["stores", "detail", slug] as const,
  },
  rentals: {
    all: ["rentals"] as const,
    list: (filters: RentalFilters) => ["rentals", "list", filters] as const,
    detail: (slug: string) => ["rentals", "detail", slug] as const,
  },
  spaces: {
    all: ["spaces"] as const,
    list: (filters: SpaceFilters) => ["spaces", "list", filters] as const,
    detail: (slug: string) => ["spaces", "detail", slug] as const,
  },
  places: {
    all: ["places"] as const,
    list: (filters: PlaceFilters) => ["places", "list", filters] as const,
    detail: (slug: string) => ["places", "detail", slug] as const,
  },
  deals: {
    all: ["deals"] as const,
    list: (filters: DealFilters) => ["deals", "list", filters] as const,
  },
  bills: {
    all: ["bills"] as const,
    list: (filters: BillFilters) => ["bills", "list", filters] as const,
    detail: (id: string) => ["bills", "detail", id] as const,
  },
  reviews: {
    all: ["reviews"] as const,
    forSubject: (subject: ReviewSubject, id: string) => ["reviews", subject, id] as const,
  },
  trust: {
    all: ["trust"] as const,
    breakdown: (subjectId: string) => ["trust", "breakdown", subjectId] as const,
  },
  cart: {
    all: ["cart"] as const,
  },
  bookings: {
    all: ["bookings"] as const,
    mine: () => ["bookings", "mine"] as const,
    detail: (id: string) => ["bookings", "detail", id] as const,
  },
  orders: {
    all: ["orders"] as const,
    mine: () => ["orders", "mine"] as const,
  },
  requests: {
    all: ["requests"] as const,
    mine: () => ["requests", "mine"] as const,
    quotes: (id: string) => ["requests", "quotes", id] as const,
  },
  conversations: {
    all: ["conversations"] as const,
    list: () => ["conversations", "list"] as const,
    messages: (id: string) => ["conversations", "messages", id] as const,
  },
  notifications: {
    all: ["notifications"] as const,
    list: () => ["notifications", "list"] as const,
    unread: () => ["notifications", "unread"] as const,
  },
} as const;

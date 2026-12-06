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
    detail: (id: string) => ["orders", "detail", id] as const,
  },
  requests: {
    all: ["requests"] as const,
    mine: () => ["requests", "mine"] as const,
    detail: (id: string) => ["requests", "detail", id] as const,
    quotes: (id: string) => ["requests", "quotes", id] as const,
    compare: (id: string) => ["requests", "compare", id] as const,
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
    preferences: () => ["notifications", "preferences"] as const,
  },
  search: {
    all: ["search"] as const,
    counts: (query: string) => ["search", "counts", query] as const,
    suggest: (query: string) => ["search", "suggest", query] as const,
    saved: () => ["search", "saved"] as const,
  },
  customer: {
    all: ["customer"] as const,
    addresses: () => ["customer", "addresses"] as const,
    active: () => ["customer", "active"] as const,
    recentlyViewed: () => ["customer", "recently-viewed"] as const,
    points: () => ["customer", "points"] as const,
    referral: () => ["customer", "referral"] as const,
    tickets: () => ["customer", "tickets"] as const,
    blockers: () => ["customer", "delete-blockers"] as const,
    preferences: () => ["customer", "preferences"] as const,
  },
  disputes: {
    all: ["disputes"] as const,
    list: () => ["disputes", "list"] as const,
    detail: (id: string) => ["disputes", "detail", id] as const,
  },
  workspace: {
    all: ["workspace"] as const,
    overview: (role: string) => ["workspace", "overview", role] as const,
    stats: (role: string, period: string) => ["workspace", "stats", role, period] as const,
    earnings: (role: string) => ["workspace", "earnings", role] as const,
    invoices: (role: string) => ["workspace", "invoices", role] as const,
    customers: (role: string) => ["workspace", "customers", role] as const,
    reviews: (role: string) => ["workspace", "reviews", role] as const,
  },
  pro: {
    all: ["pro"] as const,
    leads: () => ["pro", "leads"] as const,
    lead: (id: string) => ["pro", "lead", id] as const,
    bookings: () => ["pro", "bookings"] as const,
    booking: (id: string) => ["pro", "booking", id] as const,
    services: () => ["pro", "services"] as const,
    packages: () => ["pro", "packages"] as const,
    portfolio: () => ["pro", "portfolio"] as const,
    availability: () => ["pro", "availability"] as const,
    analytics: (period: string) => ["pro", "analytics", period] as const,
  },
  store: {
    all: ["store"] as const,
    products: () => ["store", "products"] as const,
    product: (id: string) => ["store", "product", id] as const,
    orders: () => ["store", "orders"] as const,
    order: (id: string) => ["store", "order", id] as const,
    deals: () => ["store", "deals"] as const,
    profile: () => ["store", "profile"] as const,
  },
  rentalManage: {
    all: ["rental-manage"] as const,
    items: () => ["rental-manage", "items"] as const,
    item: (id: string) => ["rental-manage", "item", id] as const,
    blocks: () => ["rental-manage", "blocks"] as const,
    requests: () => ["rental-manage", "requests"] as const,
    rentals: () => ["rental-manage", "rentals"] as const,
  },
  spaceManage: {
    all: ["space-manage"] as const,
    spaces: () => ["space-manage", "spaces"] as const,
    space: (id: string) => ["space-manage", "space", id] as const,
    days: (id: string, month: string) => ["space-manage", "days", id, month] as const,
    reservations: () => ["space-manage", "reservations"] as const,
    enquiries: () => ["space-manage", "enquiries"] as const,
  },
  businessManage: {
    all: ["business-manage"] as const,
    place: () => ["business-manage", "place"] as const,
    reviews: () => ["business-manage", "reviews"] as const,
    deals: () => ["business-manage", "deals"] as const,
  },
  pay: {
    all: ["pay"] as const,
    plans: (network: string) => ["pay", "plans", network] as const,
    receipts: () => ["pay", "receipts"] as const,
    receipt: (id: string) => ["pay", "receipt", id] as const,
    beneficiaries: () => ["pay", "beneficiaries"] as const,
    schedules: () => ["pay", "schedules"] as const,
  },
} as const;

import type { Role } from "./identity";

/**
 * The seller tools contract.
 *
 * One person can wear several hats here: a tailor is also a vendor, and a hall
 * owner may also claim a restaurant. A workspace is a *role* with its own home
 * and its own tools, not a separate account. That is why the types below share
 * the dashboard primitives (stats, plan usage, integrity, today list) and differ
 * only in the records underneath.
 */

export const WORKSPACE_ROLES = [
  "customer",
  "professional",
  "vendor",
  "rental_owner",
  "space_owner",
  "business_owner",
] as const;

export type WorkspaceRole = (typeof WORKSPACE_ROLES)[number];

export type Workspace = {
  role: WorkspaceRole;
  label: string;
  /** Where the role's dashboard lives. */
  home: string;
  /** One line describing what happens there, used in the switcher. */
  blurb: string;
  /** The rail glyph name, resolved to a lucide icon by the UI. */
  icon: "user" | "wrench" | "store" | "package" | "building" | "map-pin";
};

export const WORKSPACES: Record<WorkspaceRole, Workspace> = {
  customer: {
    role: "customer",
    label: "Customer",
    home: "/home",
    blurb: "Book, buy and pay",
    icon: "user",
  },
  professional: {
    role: "professional",
    label: "Professional",
    home: "/pro",
    blurb: "Leads, quotes and jobs",
    icon: "wrench",
  },
  vendor: {
    role: "vendor",
    label: "Vendor",
    home: "/store",
    blurb: "Products and orders",
    icon: "store",
  },
  rental_owner: {
    role: "rental_owner",
    label: "Rental owner",
    home: "/rentals-manage",
    blurb: "Gear, dates and deposits",
    icon: "package",
  },
  space_owner: {
    role: "space_owner",
    label: "Space owner",
    home: "/spaces-manage",
    blurb: "Halls, studios and guests",
    icon: "building",
  },
  business_owner: {
    role: "business_owner",
    label: "Business owner",
    home: "/business-manage",
    blurb: "Your claimed place",
    icon: "map-pin",
  },
};

/** The roles that get a dashboard. Customer has the app, not a workspace. */
export const SELLER_ROLES: WorkspaceRole[] = [
  "professional",
  "vendor",
  "rental_owner",
  "space_owner",
  "business_owner",
];

export function isWorkspaceRole(role: Role): role is WorkspaceRole {
  return (WORKSPACE_ROLES as readonly string[]).includes(role);
}

/* ---------------------------------------------------------------- dashboard */

export type Period = "7d" | "30d" | "90d";

export const PERIOD_LABELS: Record<Period, string> = {
  "7d": "7 days",
  "30d": "30 days",
  "90d": "90 days",
};

export type StatFormat = "number" | "kobo" | "percent";

export type StatMetric = {
  key: string;
  label: string;
  format: StatFormat;
  value: number;
  /** Percent change against the previous window of the same length. */
  delta_pct: number;
  /** Oldest → newest, one point per day (7/30/90). */
  series: number[];
  /** What the number means, so a tile is never just a figure. */
  hint: string;
};

export type TodayKind =
  | "lead"
  | "order"
  | "rental"
  | "booking"
  | "space"
  | "review"
  | "enquiry"
  | "payout";

export type TodayItem = {
  id: string;
  kind: TodayKind;
  title: string;
  detail: string;
  href: string;
  action_label: string;
  /** Set when the item expires — the UI shows a countdown. */
  due_at?: string | null;
  /** "now" means the money or the customer is waiting on this. */
  urgency: "now" | "soon" | "later";
};

export type IntegrityFactor = {
  key: string;
  label: string;
  /** 0–100 for this factor. */
  score: number;
  weight: number;
  note: string;
};

export type IntegritySummary = {
  score: number;
  grade: string;
  factors: IntegrityFactor[];
  /** Exactly one suggestion, the highest-value one. */
  tip: string;
};

export type PlanTierId = "free" | "basic" | "pro";

export type PlanLimitKey = "quotes_per_month" | "products" | "portfolio_items" | "spaces" | "team_seats";

export type PlanTier = {
  id: PlanTierId;
  name: string;
  price_kobo: number;
  /** Billing cadence in words, from data, never computed in the UI. */
  cadence: string;
  tagline: string;
  features: string[];
  limits: Record<PlanLimitKey, number | null>;
  recommended?: boolean;
};

export type PlanUsageBar = {
  key: PlanLimitKey;
  label: string;
  used: number;
  /** null means unlimited on this tier. */
  limit: number | null;
};

export type PlanState = {
  tier: PlanTierId;
  usage: PlanUsageBar[];
  tiers: PlanTier[];
  /** Shown above the upgrade sheet when a limit blocked something. */
  renewal_at: string;
};

export type WorkspaceOverview = {
  role: WorkspaceRole;
  /** First name only. Greetings with a full name read like a bank letter. */
  name: string;
  accepting_new_work: boolean;
  today: TodayItem[];
  stats: StatMetric[];
  integrity: IntegritySummary;
  plan: PlanState;
  /** Public profile the QR poster and share cards point at. */
  public_path: string;
};

/* ----------------------------------------------------------------- earnings */

export type PayoutStatus = "scheduled" | "processing" | "paid" | "failed";

export type PayoutAccount = {
  bank_name: string;
  account_name: string;
  /** Last four only — this is a screen someone may show a friend. */
  account_last4: string;
  verified: boolean;
  /** Set when a change is inside the 24-hour hold window. */
  hold_until?: string | null;
};

export type Payout = {
  id: string;
  amount_kobo: number;
  status: PayoutStatus;
  reference: string;
  requested_at: string;
  arrive_at: string;
  /** Set for failures, and shown instead of a retry button that does nothing. */
  failure_reason?: string | null;
};

export type EarningsSummary = {
  /** Money earned but still inside the customer's decision window. */
  pending_kobo: number;
  available_kobo: number;
  /** In transit to the bank right now. */
  processing_kobo: number;
  paid_out_kobo: number;
  next_payout_at: string;
  payout_frequency: "Daily" | "Weekly" | "Manual";
  account: PayoutAccount;
  payouts: Payout[];
};

/* ------------------------------------------------------------- money tools */

export type InvoiceKind = "invoice" | "receipt";
export type InvoiceStatus = "draft" | "sent" | "paid" | "void";

export type InvoiceLine = {
  id: string;
  description: string;
  quantity: number;
  unit_price_kobo: number;
};

export type Invoice = {
  id: string;
  kind: InvoiceKind;
  number: string;
  status: InvoiceStatus;
  customer_id: string | null;
  customer_name: string;
  customer_phone: string;
  job_ref: string;
  issued_at: string;
  due_at: string | null;
  lines: InvoiceLine[];
  /** Percent, integer. */
  tax_percent: number;
  notes: string;
  /** An invoice for a job Proximart already held money for is a receipt. */
  paid_via: "proximart" | "bank_transfer" | "cash" | null;
};

export type CustomerRecord = {
  id: string;
  name: string;
  phone: string;
  area: string;
  jobs: number;
  spent_kobo: number;
  last_job_at: string;
  /** Set when the customer came back at least once. */
  repeat: boolean;
  note: string;
};

/* ------------------------------------------------------------------ reviews */

export type ReviewReplyState = {
  review_id: string;
  reply: string | null;
  replied_at: string | null;
  reported: boolean;
};

export type SellerReview = {
  id: string;
  customer_name: string;
  rating: number;
  body: string;
  created_at: string;
  subject_label: string;
  job_ref: string;
  replied: boolean;
  reply: string | null;
  reported: boolean;
  /** Customer-submitted photos, if any. */
  photos: string[];
};

/* ------------------------------------------------------------ professional */

export type LeadStatus = "new" | "quoted" | "declined" | "expired";

export type Lead = {
  id: string;
  request_id: string;
  title: string;
  description: string;
  category: string;
  area: string;
  distance_km: number;
  budget_min_kobo: number;
  budget_max_kobo: number;
  requested_for: string;
  created_at: string;
  photos: string[];
  quotes_sent: number;
  customer_name: string;
  /** Requests expire; the inbox says so rather than hiding them. */
  expires_at: string;
  status: LeadStatus;
  decline_reason?: string | null;
};

export type QuoteLine = {
  id: string;
  description: string;
  quantity: number;
  unit_price_kobo: number;
};

export type QuoteDraft = {
  lead_id: string;
  labour: QuoteLine[];
  materials: QuoteLine[];
  materials_included: string;
  materials_excluded: string;
  visit_fee_kobo: number;
  transport_fee_kobo: number;
  duration_hours: number;
  start_date: string;
  correction_days: number;
  deposit_percent: number;
  notes: string;
  expires_at: string;
};

export type QuoteTotals = {
  labour_kobo: number;
  materials_kobo: number;
  subtotal_kobo: number;
  service_fee_kobo: number;
  deposit_kobo: number;
  total_kobo: number;
};

export type ProBookingStatus =
  | "pending"
  | "confirmed"
  | "on_the_way"
  | "arrived"
  | "in_progress"
  | "completed"
  | "cancelled";

export const PRO_BOOKING_SEQUENCE: ProBookingStatus[] = [
  "pending",
  "confirmed",
  "on_the_way",
  "arrived",
  "in_progress",
  "completed",
];

export const PRO_BOOKING_LABELS: Record<ProBookingStatus, string> = {
  pending: "Waiting on you",
  confirmed: "Confirmed",
  on_the_way: "On the way",
  arrived: "Arrived",
  in_progress: "Work started",
  completed: "Completed",
  cancelled: "Cancelled",
};

export type ProBookingEvent = {
  at: string;
  label: string;
  note?: string | null;
  /** Set for the "on the way" step when the professional shared a location. */
  shared_location?: boolean;
};

export type ProBooking = {
  id: string;
  reference: string;
  customer_name: string;
  customer_phone: string;
  category: string;
  title: string;
  area: string;
  address_note: string;
  scheduled_for: string;
  duration_hours: number;
  status: ProBookingStatus;
  total_kobo: number;
  deposit_kobo: number;
  photos_before: string[];
  photos_after: string[];
  events: ProBookingEvent[];
};

export type ServiceItem = {
  id: string;
  name: string;
  category: string;
  description: string;
  from_kobo: number;
  duration_minutes: number;
  active: boolean;
  bookings_30d: number;
};

export type ProfessionalPackage = {
  id: string;
  name: string;
  description: string;
  price_kobo: number;
  includes: string[];
  popular: boolean;
  active: boolean;
};

export type PortfolioItem = {
  id: string;
  title: string;
  note: string;
  image: string;
  position: number;
};

export type Weekday = 0 | 1 | 2 | 3 | 4 | 5 | 6;

export type AvailabilityRule = {
  weekday: Weekday;
  enabled: boolean;
  from: string;
  to: string;
};

export type AvailabilityException = {
  id: string;
  date: string;
  available: boolean;
  note: string;
};

export type AvailabilityState = {
  accepting_new_work: boolean;
  rules: AvailabilityRule[];
  exceptions: AvailabilityException[];
  lead_time_hours: number;
  service_radius_km: number;
};

export type FunnelStep = { key: string; label: string; value: number };
export type ResponsePoint = { date: string; minutes: number };

export type ProAnalytics = {
  funnel: FunnelStep[];
  response_time: ResponsePoint[];
  median_response_minutes: number;
  quote_acceptance_pct: number;
  repeat_customer_pct: number;
  top_areas: { area: string; jobs: number }[];
};

/* -------------------------------------------------------------------- store */

export type ProductStatus = "active" | "draft" | "paused" | "sold_out";

export type VariantAxis = "size" | "colour";

export type ProductVariant = {
  id: string;
  size: string | null;
  colour: string | null;
  stock: number;
  /** Falls back to the product price when null. */
  price_kobo: number | null;
};

export type SellerProduct = {
  id: string;
  name: string;
  description: string;
  category: string;
  price_kobo: number;
  compare_at_kobo: number | null;
  stock: number;
  low_stock_at: number;
  status: ProductStatus;
  views: number;
  images: string[];
  variants: ProductVariant[];
  sku: string;
  updated_at: string;
};

export type StoreOrderStatus = "awaiting" | "confirmed" | "preparing" | "ready" | "delivered" | "cancelled";

export const STORE_ORDER_STATUS_LABELS: Record<StoreOrderStatus, string> = {
  awaiting: "Awaiting you",
  confirmed: "Confirmed",
  preparing: "Preparing",
  ready: "Ready or sent",
  delivered: "Delivered",
  cancelled: "Cancelled",
};

export const STORE_ORDER_COLUMNS: StoreOrderStatus[] = [
  "awaiting",
  "confirmed",
  "preparing",
  "ready",
  "delivered",
];

export type SellerOrderLine = {
  product_id: string;
  name: string;
  quantity: number;
  unit_price_kobo: number;
};

export type SellerOrder = {
  id: string;
  reference: string;
  customer_name: string;
  customer_phone: string;
  lines: SellerOrderLine[];
  delivery_fee_kobo: number;
  total_kobo: number;
  status: StoreOrderStatus;
  fulfilment: "delivery" | "pickup";
  area: string;
  placed_at: string;
  /** Vendors have 24 hours to confirm before the order auto-cancels. */
  confirm_by: string;
  note: string;
};

export type SellerDeal = {
  id: string;
  title: string;
  discount_percent: number;
  product_ids: string[];
  starts_at: string;
  ends_at: string;
  status: "scheduled" | "live" | "ended";
  redemptions: number;
};

export type StoreProfile = {
  name: string;
  slug: string;
  tagline: string;
  description: string;
  area: string;
  phone: string;
  whatsapp: string;
  logo: string | null;
  cover: string | null;
  hours: { weekday: string; open: string; close: string; closed: boolean }[];
  follower_count: number;
  followers_7d: number;
  verified: boolean;
  categories: string[];
};

export type BulkRow = {
  row: number;
  name: string;
  price_naira: string;
  stock: string;
  category: string;
  errors: string[];
};

/* ------------------------------------------------------------------ rentals */

export type ManagedRentalStatus = "draft" | "live" | "paused";

export type ManagedRental = {
  id: string;
  /** The public listing this item is managed from; the calendar test hinges on it. */
  public_slug: string;
  name: string;
  image: string;
  hourly_kobo: number;
  daily_kobo: number;
  weekly_kobo: number;
  deposit_kobo: number;
  late_fee_kobo: number;
  replacement_kobo: number;
  damage_rules: string;
  requires_verification: boolean;
  status: ManagedRentalStatus;
  bookings_30d: number;
  next_free: string;
};

export type CalendarBlock = {
  id: string;
  item_id: string;
  kind: "booking" | "blocked";
  from: string;
  to: string;
  label: string;
  /** Set for bookings only. */
  renter_name?: string | null;
};

export type RentalRequest = {
  id: string;
  item_id: string;
  item_name: string;
  renter_name: string;
  renter_verified: boolean;
  renter_jobs: number;
  from: string;
  to: string;
  total_kobo: number;
  deposit_kobo: number;
  note: string;
  /** Approve window — after this the request expires on its own. */
  expires_at: string;
  status: "requested" | "approved" | "declined";
};

export type RentalEvidence = {
  photos: string[];
  checklist: { label: string; done: boolean }[];
  note: string;
  captured_at: string | null;
};

export type ActiveRental = {
  id: string;
  item_id: string;
  item_name: string;
  renter_name: string;
  renter_phone: string;
  started_at: string;
  due_at: string;
  daily_kobo: number;
  deposit_kobo: number;
  late_fee_kobo: number;
  handover: RentalEvidence | null;
  return_evidence: RentalEvidence | null;
  status: "out" | "returned";
};

export type DepositClaimLine = {
  id: string;
  label: string;
  amount_kobo: number;
};

export type DepositClaim = {
  rental_id: string;
  lines: DepositClaimLine[];
  note: string;
  /** deposit − claimed, computed by the repo and rendered, not recomputed. */
  refund_kobo: number;
  status: "draft" | "submitted";
};

/* ------------------------------------------------------------------- spaces */

export type ManagedSpaceType = "hall" | "studio" | "shortlet" | "workspace" | "outdoor";

export type ManagedSpace = {
  id: string;
  public_slug: string;
  name: string;
  type: ManagedSpaceType;
  photos: string[];
  cover_index: number;
  capacity: number;
  amenities: string[];
  /** "night" for shortlets, "day" for halls. */
  price_unit: "night" | "day" | "hour";
  price_kobo: number;
  cleaning_fee_kobo: number;
  caution_kobo: number;
  min_stay: number;
  checkin_time: string;
  checkout_time: string;
  house_rules: string[];
  cancellation: "flexible" | "moderate" | "strict";
  instant_book: boolean;
  published: boolean;
  rating: number;
  reviews: number;
};

export type SpaceDay = {
  date: string;
  price_kobo: number;
  status: "open" | "booked" | "blocked";
  reservation_id?: string | null;
};

export type SpaceReservation = {
  id: string;
  space_id: string;
  space_name: string;
  guest_name: string;
  guest_phone: string;
  checkin: string;
  checkout: string;
  nights: number;
  guests: number;
  total_kobo: number;
  deposit_kobo: number;
  status: "requested" | "confirmed" | "checked_in" | "checked_out" | "cancelled";
  note: string;
};

export type SpaceEnquiry = {
  id: string;
  space_name: string;
  name: string;
  phone: string;
  message: string;
  from: string;
  to: string;
  guests: number;
  created_at: string;
  answered: boolean;
};

/* ----------------------------------------------------------------- business */

export type BusinessHours = {
  weekday: string;
  open: string;
  close: string;
  closed: boolean;
};

export type BusinessSpecialDay = {
  id: string;
  date: string;
  note: string;
  closed: boolean;
  open: string;
  close: string;
};

export type MenuSection = {
  id: string;
  name: string;
  items: { id: string; name: string; price_kobo: number; description: string }[];
};

export type ClaimedPlace = {
  id: string;
  name: string;
  slug: string;
  category: string;
  area: string;
  phone: string;
  whatsapp: string;
  description: string;
  amenities: string[];
  photos: string[];
  hours: BusinessHours[];
  special_days: BusinessSpecialDay[];
  menu: MenuSection[];
  deals: SellerDeal[];
  linked_store_slug: string | null;
  linked_space_slugs: string[];
  verified: boolean;
  views_30d: number;
  directions_30d: number;
};

export type VisitorReview = {
  id: string;
  author: string;
  rating: number;
  body: string;
  created_at: string;
  reply: string | null;
  reported: boolean;
};

/* --------------------------------------------------------------- factories */

/** A blank product with an id from the caller, so nothing reads the clock in render. */
export function blankProduct(id: string, now: string): SellerProduct {
  return {
    id,
    name: "",
    description: "",
    category: "fabrics",
    price_kobo: 0,
    compare_at_kobo: null,
    stock: 0,
    low_stock_at: 5,
    status: "draft",
    views: 0,
    images: [],
    variants: [],
    sku: "",
    updated_at: now,
  };
}

/** A blank rental item, same rule: id and timestamp come from the caller. */
export function blankRental(id: string, publicSlug: string): ManagedRental {
  return {
    id,
    public_slug: publicSlug,
    name: "",
    image: "/images/covers/plate-09.svg",
    hourly_kobo: 0,
    daily_kobo: 0,
    weekly_kobo: 0,
    deposit_kobo: 0,
    late_fee_kobo: 0,
    replacement_kobo: 0,
    damage_rules: "",
    requires_verification: false,
    status: "draft",
    bookings_30d: 0,
    next_free: "",
  };
}

/**
 * The customer-visible total for a quote.
 *
 * It lives in the contract because three screens show it — the builder, the
 * preview the professional checks, and later the customer's comparison — and
 * three implementations of a fee is how a marketplace loses trust.
 */
export function quoteTotals(draft: QuoteDraft): QuoteTotals {
  const line = (row: { quantity: number; unit_price_kobo: number }) => row.quantity * row.unit_price_kobo;
  const labour = draft.labour.reduce((sum, row) => sum + line(row), 0);
  const materials = draft.materials.reduce((sum, row) => sum + line(row), 0);
  const subtotal = labour + materials + draft.visit_fee_kobo + draft.transport_fee_kobo;
  const fee = Math.min(Math.max(Math.round(subtotal * 0.05), 10_000), 250_000);
  const deposit = Math.round((subtotal * draft.deposit_percent) / 100);
  return {
    labour_kobo: labour,
    materials_kobo: materials,
    subtotal_kobo: subtotal,
    service_fee_kobo: fee,
    deposit_kobo: deposit,
    total_kobo: subtotal + fee,
  };
}

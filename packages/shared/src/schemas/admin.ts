/**
 * Admin console contract.
 *
 * The console is an internal tool: staff live in it for hours, so everything
 * here is built around two questions — "may this role do this?" and "what did
 * we just do, and why?". Permissions live in the contract rather than in the
 * components so the UI and the future API cannot drift apart.
 */

export const STAFF_ROLES = [
  "support",
  "verification",
  "moderator",
  "finance",
  "resolution",
  "city_manager",
  "admin",
  "super_admin",
] as const;

export type StaffRole = (typeof STAFF_ROLES)[number];

export const STAFF_ROLE_LABELS: Record<StaffRole, string> = {
  support: "Support",
  verification: "Verification",
  moderator: "Moderator",
  finance: "Finance",
  resolution: "Resolution",
  city_manager: "City Manager",
  admin: "Admin",
  super_admin: "Super Admin",
};

export type CityScope = "calabar" | "uyo";

export type Permission =
  | "dashboard.view"
  | "users.view"
  | "users.restrict"
  | "users.suspend"
  | "users.reset_mfa"
  | "users.recommend_ban"
  | "users.ban"
  | "verification.view"
  | "verification.view_document"
  | "verification.decide"
  | "claims.decide"
  | "listings.view"
  | "listings.remove"
  | "listings.restore"
  | "transactions.view"
  | "transactions.force_state"
  | "payments.view"
  | "payments.refund"
  | "pay.view"
  | "pay.requery"
  | "pay.refund"
  | "reviews.decide"
  | "disputes.view"
  | "disputes.assign"
  | "disputes.view_messages"
  | "disputes.decide"
  | "reports.decide"
  | "support.reply"
  | "support.notes"
  | "catalog.edit"
  | "plans.edit"
  | "integrity.view"
  | "integrity.add_event"
  | "promotions.approve"
  | "community.moderate"
  | "agents.manage"
  | "flags.edit"
  | "free_tier.view"
  | "audit.view"
  | "export.csv";

const ALL: StaffRole[] = [...STAFF_ROLES];

/**
 * Who may do what.
 *
 * Read it as a table: an action is allowed when the role appears in its list.
 * Super Admin is spelled out rather than implied, so a grep answers questions
 * instead of a mental "inherits everything" rule.
 */
export const ADMIN_PERMISSIONS: Record<Permission, StaffRole[]> = {
  "dashboard.view": ALL,
  "users.view": ["support", "verification", "moderator", "resolution", "city_manager", "admin", "super_admin"],
  "users.restrict": ["moderator", "admin", "super_admin"],
  "users.suspend": ["moderator", "admin", "super_admin"],
  "users.reset_mfa": ["support", "admin", "super_admin"],
  "users.recommend_ban": ["moderator", "resolution", "city_manager", "admin", "super_admin"],
  "users.ban": ["admin", "super_admin"],
  "verification.view": ["verification", "city_manager", "admin", "super_admin"],
  "verification.view_document": ["verification", "admin", "super_admin"],
  "verification.decide": ["verification", "admin", "super_admin"],
  "claims.decide": ["verification", "city_manager", "admin", "super_admin"],
  "listings.view": ["moderator", "verification", "city_manager", "admin", "super_admin"],
  "listings.remove": ["moderator", "city_manager", "admin", "super_admin"],
  "listings.restore": ["moderator", "admin", "super_admin"],
  "transactions.view": ["support", "resolution", "city_manager", "admin", "super_admin"],
  "transactions.force_state": ["admin", "super_admin"],
  "payments.view": ["finance", "admin", "super_admin"],
  "payments.refund": ["finance", "super_admin"],
  "pay.view": ["finance", "admin", "super_admin"],
  "pay.requery": ["finance", "admin", "super_admin"],
  "pay.refund": ["finance", "super_admin"],
  "reviews.decide": ["moderator", "admin", "super_admin"],
  "disputes.view": ["resolution", "city_manager", "admin", "super_admin"],
  "disputes.assign": ["resolution", "admin", "super_admin"],
  "disputes.view_messages": ["resolution", "admin", "super_admin"],
  "disputes.decide": ["resolution", "admin", "super_admin"],
  "reports.decide": ["moderator", "city_manager", "admin", "super_admin"],
  "support.reply": ["support", "admin", "super_admin"],
  "support.notes": ["support", "resolution", "admin", "super_admin"],
  "catalog.edit": ["admin", "super_admin"],
  "plans.edit": ["admin", "super_admin"],
  "integrity.view": ["resolution", "admin", "super_admin"],
  "integrity.add_event": ["resolution", "admin", "super_admin"],
  "promotions.approve": ["moderator", "admin", "super_admin"],
  "community.moderate": ["moderator", "admin", "super_admin"],
  "agents.manage": ["super_admin"],
  "flags.edit": ["super_admin"],
  "free_tier.view": ["admin", "super_admin"],
  "audit.view": ["admin", "super_admin"],
  "export.csv": ["finance", "city_manager", "admin", "super_admin"],
};

export function can(role: StaffRole, permission: Permission): boolean {
  return ADMIN_PERMISSIONS[permission].includes(role);
}

/** The city a City Manager is confined to; everyone else defaults to all. */
export const CITY_MANAGER_SCOPE: Record<CityScope, StaffRole[]> = {
  calabar: ["city_manager"],
  uyo: ["city_manager"],
};

/* ------------------------------------------------------------------ tables */

export type AdminCity = "calabar" | "uyo";

export type AdminListParams = {
  cursor?: string | null;
  limit?: number;
  sort?: string;
  direction?: "asc" | "desc";
  query?: string;
  city?: AdminCity | null;
  filters?: Record<string, string | null>;
};

export type AdminPage<T> = {
  items: T[];
  next_cursor: string | null;
  total: number;
};

export type SavedView = {
  id: string;
  name: string;
  owner_role: StaffRole;
  params: Omit<AdminListParams, "cursor">;
};

/* --------------------------------------------------------------- dashboard */

export type KpiFormat = "number" | "kobo" | "percent";

export type AdminKpi = {
  key: string;
  label: string;
  format: KpiFormat;
  /** Time range in words — every number carries one. */
  range: string;
  total: number;
  by_city: Record<AdminCity, number>;
  trend: { date: string; value: number }[];
  delta_pct: number;
};

export type AttentionItem = {
  id: string;
  kind: "verification" | "dispute" | "refund" | "stuck_purchase" | "reported_listing" | "ticket" | "claim";
  title: string;
  detail: string;
  href: string;
  city: AdminCity | null;
  priority: "high" | "medium" | "low";
  age_hours: number;
};

/** The window a dashboard number was computed over. */
export type AdminRange = "7d" | "30d" | "90d";

/** One source of truth for the range switcher and the server-side window. */
export const ADMIN_RANGES: { value: AdminRange; label: string; days: number }[] = [
  { value: "7d", label: "7 days", days: 7 },
  { value: "30d", label: "30 days", days: 30 },
  { value: "90d", label: "90 days", days: 90 },
];

export type AdminDashboard = {
  /** Echoes the requested range so the UI never labels numbers it did not ask for. */
  range: AdminRange;
  kpis: AdminKpi[];
  attention: AttentionItem[];
  bookings_by_status: { status: string; count: number }[];
  orders_by_status: { status: string; count: number }[];
  city_split: { city: AdminCity; users: number; providers: number; gmv_kobo: number }[];
};

/* ------------------------------------------------------------------- users */

export type AdminUserStatus = "active" | "restricted" | "suspended" | "banned";

export type AdminUser = {
  id: string;
  name: string;
  phone: string;
  email: string | null;
  city: AdminCity;
  roles: string[];
  status: AdminUserStatus;
  phone_verified: boolean;
  id_verified: boolean;
  business_verified: boolean;
  mfa_enabled: boolean;
  integrity_score: number | null;
  joined_at: string;
  last_seen_at: string;
  bookings: number;
  orders: number;
  spend_kobo: number;
  flags: string[];
  note: string;
};

export type AdminSession = {
  id: string;
  device: string;
  ip: string;
  city: string;
  active: boolean;
  last_active_at: string;
  mfa: boolean;
};

export type AdminActivityEntry = {
  id: string;
  at: string;
  label: string;
  detail: string;
};

/* ------------------------------------------------------------- verification */

export type VerificationType = "identity" | "business" | "category" | "payout";

export type VerificationCase = {
  id: string;
  user_id: string;
  user_name: string;
  city: AdminCity;
  type: VerificationType;
  submitted_at: string;
  documents: { id: string; label: string; masked_number: string }[];
  profile: {
    roles: string[];
    joined_at: string;
    jobs_completed: number;
    rating: number;
    integrity_score: number | null;
    previous_rejections: number;
  };
  status: "pending" | "approved" | "rejected";
  decision_reason: string | null;
  decided_by: string | null;
  decided_at: string | null;
};

export type BusinessClaim = {
  id: string;
  place_name: string;
  place_slug: string;
  city: AdminCity;
  claimant_name: string;
  phone: string;
  submitted_at: string;
  evidence: { label: string; value: string }[];
  call_verified: boolean;
  status: "pending" | "approved" | "rejected" | "needs_call";
};

/* --------------------------------------------------------------- listings */

export type AdminListingKind = "product" | "used" | "rental" | "space" | "place";

export type AdminListing = {
  id: string;
  kind: AdminListingKind;
  title: string;
  seller_name: string;
  seller_id: string;
  city: AdminCity;
  price_kobo: number;
  status: "live" | "hidden" | "removed" | "pending";
  reports: number;
  reason: string | null;
  images: string[];
  created_at: string;
};

/* ----------------------------------------------------------- transactions */

export type AdminTransaction = {
  id: string;
  reference: string;
  kind: "booking" | "order" | "rental" | "space";
  amount_kobo: number;
  status: string;
  customer_name: string;
  provider_name: string;
  city: AdminCity;
  created_at: string;
  updated_at: string;
  timeline: { at: string; label: string; actor: string }[];
};

/* --------------------------------------------------------------- payments */

export type AdminPayment = {
  id: string;
  reference: string;
  amount_kobo: number;
  fee_kobo: number;
  status: "success" | "failed" | "pending" | "refunded" | "partially_refunded";
  method: string;
  customer_name: string;
  city: AdminCity;
  created_at: string;
  events: { at: string; label: string; detail: string }[];
};

export type RefundRequest = {
  id: string;
  payment_reference: string;
  payment_id: string;
  amount_kobo: number;
  original_kobo: number;
  already_refunded_kobo: number;
  reason: string;
  requested_by: string;
  requested_at: string;
  status: "pending" | "approved" | "rejected";
  decided_by: string | null;
  decision_note: string | null;
};

export type PayTransaction = {
  id: string;
  reference: string;
  product: string;
  target: string;
  amount_kobo: number;
  status: "successful" | "failed" | "processing" | "stuck" | "reversed";
  provider: string;
  city: AdminCity;
  created_at: string;
  age_minutes: number;
};

export type ReconciliationRow = {
  id: string;
  reference: string;
  internal_kobo: number;
  provider_kobo: number;
  difference_kobo: number;
  status: "matched" | "mismatch" | "missing_in_provider";
};

/* --------------------------------------------------------------- trust */

export type ReportedReview = {
  id: string;
  author: string;
  subject: string;
  rating: number;
  body: string;
  reports: number;
  reported_by: string;
  reason: string;
  created_at: string;
  context_ref: string;
  status: "pending" | "kept" | "removed";
};

export type DisputeCase = {
  id: string;
  reference: string;
  subject: string;
  amount_kobo: number;
  customer_name: string;
  provider_name: string;
  city: AdminCity;
  status: "open" | "awaiting_evidence" | "decision_due" | "decided" | "appealed";
  opened_at: string;
  sla_due_at: string;
  assigned_to: string | null;
  customer_statement: string;
  provider_statement: string;
  evidence: { id: string; label: string; kind: "photo" | "receipt" | "message"; url: string | null }[];
  messages_access_reason: string | null;
  messages: { at: string; from: string; body: string }[];
  decision: { outcome: string; note: string; amount_kobo: number; at: string } | null;
  appeal: { at: string; body: string } | null;
};

export type FraudReport = {
  id: string;
  kind: "fraud" | "abuse" | "spam" | "impersonation";
  subject: string;
  reporter: string;
  detail: string;
  city: AdminCity;
  created_at: string;
  status: "new" | "investigating" | "actioned" | "dismissed";
  linked_user: string | null;
};

/* --------------------------------------------------------------- support */

export type SupportTicket = {
  id: string;
  reference: string;
  subject: string;
  requester: string;
  channel: "in_app" | "whatsapp" | "email" | "phone";
  city: AdminCity;
  priority: "urgent" | "high" | "normal";
  status: "new" | "open" | "waiting_on_customer" | "resolved";
  created_at: string;
  sla_due_at: string;
  assigned_to: string | null;
  messages: { id: string; at: string; from: "customer" | "staff" | "system"; body: string; internal: boolean }[];
  canned_replies: { id: string; title: string; body: string }[];
};

/* --------------------------------------------------------------- catalog */

export type AdminPlace = {
  id: string;
  name: string;
  slug: string;
  city: AdminCity;
  category: string;
  area: string;
  verified: boolean;
  claimed: boolean;
  status: "live" | "hidden";
};

export type AdminCategory = {
  id: string;
  name: string;
  section: "services" | "marketplace" | "spaces" | "places";
  icon: string;
  order: number;
  active: boolean;
  listings: number;
};

export type AdminCityRecord = {
  id: string;
  slug: CityScope;
  name: string;
  state: string;
  active: boolean;
  areas: { id: string; name: string; slug: string; listings: number }[];
};

/* ------------------------------------------------------------------ plans */

export type AdminPlan = {
  id: string;
  name: string;
  price_kobo: number;
  cadence: string;
  limits: { quotes_per_month: number | null; products: number | null; spaces: number | null };
  active: boolean;
  subscribers: number;
};

/* -------------------------------------------------------------- integrity */

export type IntegrityEvent = {
  id: string;
  user_id: string;
  user_name: string;
  delta: number;
  reason: string;
  decision_ref: string;
  at: string;
  by: string;
};

/* ------------------------------------------------------------- promotions */

export type PromotionSubmission = {
  id: string;
  title: string;
  store_name: string;
  city: AdminCity;
  discount_percent: number;
  starts_at: string;
  ends_at: string;
  status: "pending" | "approved" | "rejected";
  note: string;
};

/* -------------------------------------------------------------- community */

export type CommunityPost = {
  id: string;
  author: string;
  city: AdminCity;
  kind: "post" | "status";
  body: string;
  reports: number;
  created_at: string;
  status: "visible" | "hidden";
};

/* ---------------------------------------------------------------- agents */

export type AgentRecord = {
  id: string;
  name: string;
  city: AdminCity;
  kind: "agent" | "ambassador";
  area: string;
  referrals: number;
  earnings_kobo: number;
  active: boolean;
  onboarded_at: string;
};

/* ----------------------------------------------------------------- flags */

export type FeatureFlag = {
  id: string;
  key: string;
  description: string;
  enabled: boolean;
  rollout_percent: number;
  cities: AdminCity[];
  updated_at: string;
  updated_by: string;
};

/* ------------------------------------------------------------- free tier */

export type FreeTierMetric = {
  key: string;
  label: string;
  used: number;
  limit: number;
  unit: string;
  cost_note: string;
};

/* ------------------------------------------------------------ audit logs */

export type AuditEntry = {
  id: string;
  at: string;
  actor: string;
  role: StaffRole;
  action: string;
  record_type: string;
  record_label: string;
  reason: string;
  ip: string;
  before: Record<string, unknown>;
  after: Record<string, unknown>;
};

/* --------------------------------------------------------------- sessions */

export type StaffMember = {
  id: string;
  name: string;
  role: StaffRole;
  city_scope: CityScope | null;
  mfa_enabled: boolean;
  last_active_at: string;
};

import type {
  ActiveRental,
  AvailabilityState,
  CalendarBlock,
  ClaimedPlace,
  CustomerRecord,
  EarningsSummary,
  IntegritySummary,
  Invoice,
  Lead,
  ManagedRental,
  ManagedSpace,
  PlanTier,
  ProAnalytics,
  ProBooking,
  ProfessionalPackage,
  PortfolioItem,
  ProductVariant,
  RentalRequest,
  SellerDeal,
  SellerOrder,
  SellerProduct,
  SellerReview,
  ServiceItem,
  SpaceDay,
  SpaceEnquiry,
  SpaceReservation,
  StoreProfile,
  VisitorReview,
  WorkspaceRole,
} from "@proximart/shared";
import { DEMO_NOW, daysFrom } from "./random";

/**
 * Seller tool fixtures.
 *
 * Every date is derived from DEMO_NOW so "today" in the dashboards matches the
 * rest of the demo world, and no value is generated per render — a calendar that
 * reshuffles when you look away is worse than no calendar.
 */

const at = (offset: number, hour: number, minute = 0) => {
  const date = new Date(daysFrom(DEMO_NOW, offset));
  date.setUTCHours(hour, minute, 0, 0);
  return date.toISOString();
};
/** YYYY-MM-DD, the only date shape a calendar binds to. */
export const d = (offset: number) => daysFrom(DEMO_NOW, offset).slice(0, 10);

export const COVER = (n: number) => `/images/covers/plate-${String(n).padStart(2, "0")}.svg`;

/* -------------------------------------------------------------------- plans */

export const PLAN_TIERS: PlanTier[] = [
  {
    id: "free",
    name: "Free",
    price_kobo: 0,
    cadence: "forever",
    tagline: "Enough to start and be found.",
    features: [
      "Public profile and reviews",
      "5 quotes a month",
      "3 portfolio photos",
      "Standard search placement",
    ],
    limits: { quotes_per_month: 5, products: 10, portfolio_items: 3, spaces: 1, team_seats: 1 },
  },
  {
    id: "basic",
    name: "Basic",
    price_kobo: 300_000,
    cadence: "per month",
    tagline: "For someone working most days.",
    features: [
      "Unlimited quotes",
      "50 products and 20 portfolio photos",
      "See who viewed your profile",
      "Priority in your area",
      "Accounting tools: invoices and receipts",
    ],
    limits: { quotes_per_month: null, products: 50, portfolio_items: 20, spaces: 3, team_seats: 3 },
  },
  {
    id: "pro",
    name: "Pro",
    price_kobo: 750_000,
    cadence: "per month",
    tagline: "For a team and a full calendar.",
    features: [
      "Everything in Basic",
      "Unlimited products and spaces",
      "Packages and deals on the home page",
      "Faster payouts, 24-hour release",
      "Team seats and roles",
    ],
    limits: { quotes_per_month: null, products: null, portfolio_items: null, spaces: null, team_seats: 10 },
    recommended: true,
  },
];

export const DEFAULT_TIER: Record<WorkspaceRole, PlanTier["id"]> = {
  customer: "free",
  professional: "free",
  vendor: "basic",
  rental_owner: "free",
  space_owner: "basic",
  business_owner: "pro",
};

export const ROLE_NAMES: Record<WorkspaceRole, string> = {
  customer: "Ada",
  professional: "Emeka",
  vendor: "Zainab",
  rental_owner: "Iboro",
  space_owner: "Nneka",
  business_owner: "Bassey",
};

export const PUBLIC_PATHS: Record<WorkspaceRole, string> = {
  customer: "/home",
  professional: "/p/emeka-nwosu",
  vendor: "/s/zainab-fabrics",
  rental_owner: "/rent/camera-kit-calabar",
  space_owner: "/space/emerald-hall-calabar",
  business_owner: "/place/mama-ekas-kitchen",
};

/* --------------------------------------------------------------- integrity */

export const INTEGRITY: Record<WorkspaceRole, IntegritySummary> = {
  customer: {
    score: 74,
    grade: "Good",
    factors: [
      { key: "completion", label: "Jobs completed", score: 92, weight: 30, note: "18 of 19 bookings completed" },
      { key: "responses", label: "Replies within 24 hours", score: 88, weight: 20, note: "Replies to 15 of 17 messages" },
      { key: "reviews", label: "Reviews", score: 96, weight: 25, note: "4.8 from 6 reviews" },
      { key: "disputes", label: "Disputes", score: 100, weight: 15, note: "No disputes opened" },
      { key: "tenure", label: "Time on Proximart", score: 40, weight: 10, note: "9 months" },
    ],
    tip: "Two bookings were never reviewed. Leaving a review takes a sentence and lifts your score for the next professional you book.",
  },
  professional: {
    score: 88,
    grade: "Excellent",
    factors: [
      { key: "completion", label: "Jobs completed", score: 96, weight: 30, note: "41 of 42 jobs, one cancelled by the customer" },
      { key: "responses", label: "Replies within 1 hour", score: 82, weight: 20, note: "Median reply 34 minutes" },
      { key: "reviews", label: "Reviews", score: 94, weight: 25, note: "4.9 from 38 reviews" },
      { key: "disputes", label: "Disputes", score: 90, weight: 15, note: "1 resolved in your favour" },
      { key: "punctuality", label: "Arrived on time", score: 84, weight: 10, note: "3 late arrivals in 30 days" },
    ],
    tip: "Your median reply is 34 minutes — 12 minutes slower than the top electricians in Calabar. Replying before you leave a job is the cheapest point you can win.",
  },
  vendor: {
    score: 82,
    grade: "Good",
    factors: [
      { key: "orders", label: "Orders fulfilled", score: 93, weight: 30, note: "127 of 131 orders" },
      { key: "confirm", label: "Orders confirmed in 24 hours", score: 71, weight: 20, note: "5 waiting now" },
      { key: "reviews", label: "Reviews", score: 88, weight: 25, note: "4.6 from 64 reviews" },
      { key: "disputes", label: "Disputes", score: 95, weight: 15, note: "1 dispute, refunded" },
      { key: "accuracy", label: "Listings accurate", score: 76, weight: 10, note: "2 stock-outs reported by buyers" },
    ],
    tip: "Five orders are waiting on a confirmation. Confirming within an hour is the single fastest way to move from Good to Excellent this month.",
  },
  rental_owner: {
    score: 90,
    grade: "Excellent",
    factors: [
      { key: "returns", label: "Gear returned on time", score: 94, weight: 30, note: "33 of 35 rentals" },
      { key: "handover", label: "Handover evidence captured", score: 88, weight: 20, note: "31 of 35 with photos" },
      { key: "reviews", label: "Reviews", score: 92, weight: 25, note: "4.8 from 21 reviews" },
      { key: "disputes", label: "Deposit claims", score: 86, weight: 15, note: "2 claims, both resolved" },
      { key: "accuracy", label: "Item descriptions", score: 90, weight: 10, note: "No condition complaints" },
    ],
    tip: "Four rentals left without handover photos. Photographing the kit before it leaves is what makes a deposit claim stick.",
  },
  space_owner: {
    score: 85,
    grade: "Good",
    factors: [
      { key: "checkin", label: "Check-ins on time", score: 92, weight: 30, note: "All 14 guests this quarter" },
      { key: "response", label: "Enquiries answered", score: 74, weight: 20, note: "2 enquiries older than a day" },
      { key: "reviews", label: "Reviews", score: 90, weight: 25, note: "4.7 from 29 reviews" },
      { key: "disputes", label: "Deposit claims", score: 82, weight: 15, note: "1 claim, refunded in full" },
      { key: "accuracy", label: "Listing accuracy", score: 86, weight: 10, note: "One photo is two years old" },
    ],
    tip: "Two long-stay enquiries are unanswered. Guests who ask about a month rarely ask twice — reply today.",
  },
  business_owner: {
    score: 79,
    grade: "Good",
    factors: [
      { key: "hours", label: "Hours accurate", score: 88, weight: 30, note: "Updated 6 days ago" },
      { key: "response", label: "Reviews answered", score: 64, weight: 20, note: "5 of 9 answered" },
      { key: "reviews", label: "Reviews", score: 84, weight: 25, note: "4.4 from 9 reviews" },
      { key: "photos", label: "Photos current", score: 72, weight: 15, note: "Menu photographed in 2024" },
      { key: "claims", label: "Details confirmed", score: 90, weight: 10, note: "Phone and WhatsApp verified" },
    ],
    tip: "Four visitor reviews have no reply. A one-line answer is visible to everyone deciding where to eat tonight.",
  },
};

/* -------------------------------------------------------------- overview UI */

const series = (seed: number, length: number, base: number, swing: number): number[] => {
  const out: number[] = [];
  let value = base;
  for (let index = 0; index < length; index += 1) {
    value = Math.max(0, Math.round(value + Math.sin((index + seed) / 2.2) * swing + ((index * seed) % 3)));
    out.push(value);
  }
  return out;
};

export type StatSeed = {
  key: string;
  label: string;
  format: "number" | "kobo" | "percent";
  base: Record<"7d" | "30d" | "90d", number>;
  delta: Record<"7d" | "30d" | "90d", number>;
  hint: string;
};

const PRO_STATS: StatSeed[] = [
  {
    key: "views",
    label: "Profile views",
    format: "number",
    base: { "7d": 186, "30d": 742, "90d": 2_118 },
    delta: { "7d": 12, "30d": 8, "90d": 21 },
    hint: "How many people opened your profile.",
  },
  {
    key: "enquiries",
    label: "Enquiries",
    format: "number",
    base: { "7d": 9, "30d": 31, "90d": 88 },
    delta: { "7d": 4, "30d": -6, "90d": 9 },
    hint: "Messages and direct requests.",
  },
  {
    key: "jobs",
    label: "Jobs booked",
    format: "number",
    base: { "7d": 4, "30d": 17, "90d": 46 },
    delta: { "7d": 33, "30d": 11, "90d": 6 },
    hint: "Bookings that reached Confirmed.",
  },
  {
    key: "earnings",
    label: "Earnings",
    format: "kobo",
    base: { "7d": 14_250_000, "30d": 58_900_000, "90d": 171_400_000 },
    delta: { "7d": 18, "30d": 9, "90d": 14 },
    hint: "Held plus paid, before the Proximart fee.",
  },
];

const STORE_STATS: StatSeed[] = [
  { key: "views", label: "Store visits", format: "number", base: { "7d": 512, "30d": 2_040, "90d": 5_980 }, delta: { "7d": 6, "30d": 12, "90d": 19 }, hint: "People who opened your store." },
  { key: "enquiries", label: "Chats started", format: "number", base: { "7d": 14, "30d": 52, "90d": 141 }, delta: { "7d": 0, "30d": 4, "90d": 11 }, hint: "Customers who messaged before buying." },
  { key: "jobs", label: "Orders", format: "number", base: { "7d": 19, "30d": 74, "90d": 210 }, delta: { "7d": 12, "30d": 5, "90d": 8 }, hint: "Paid orders, including pickups." },
  { key: "earnings", label: "Revenue", format: "kobo", base: { "7d": 22_400_000, "30d": 87_600_000, "90d": 243_900_000 }, delta: { "7d": 9, "30d": 2, "90d": 16 }, hint: "Goods and delivery, before the fee." },
];

const RENTAL_STATS: StatSeed[] = [
  { key: "views", label: "Item views", format: "number", base: { "7d": 240, "30d": 910, "90d": 2_640 }, delta: { "7d": 15, "30d": 3, "90d": 12 }, hint: "Opens on your item pages." },
  { key: "enquiries", label: "Availability checks", format: "number", base: { "7d": 22, "30d": 78, "90d": 231 }, delta: { "7d": 8, "30d": 6, "90d": 10 }, hint: "People who picked dates." },
  { key: "jobs", label: "Rentals", format: "number", base: { "7d": 3, "30d": 11, "90d": 33 }, delta: { "7d": 50, "30d": 10, "90d": 7 }, hint: "Approved and collected." },
  { key: "earnings", label: "Rental income", format: "kobo", base: { "7d": 6_400_000, "30d": 24_100_000, "90d": 71_800_000 }, delta: { "7d": 22, "30d": 14, "90d": 18 }, hint: "Rental fees, deposits excluded." },
];

const SPACE_STATS: StatSeed[] = [
  { key: "views", label: "Space views", format: "number", base: { "7d": 310, "30d": 1_140, "90d": 3_220 }, delta: { "7d": 9, "30d": 15, "90d": 22 }, hint: "Opens on your space pages." },
  { key: "enquiries", label: "Enquiries", format: "number", base: { "7d": 6, "30d": 24, "90d": 61 }, delta: { "7d": -14, "30d": 2, "90d": 5 }, hint: "Questions about dates or terms." },
  { key: "jobs", label: "Bookings", format: "number", base: { "7d": 2, "30d": 8, "90d": 24 }, delta: { "7d": 100, "30d": 14, "90d": 9 }, hint: "Confirmed stays and hall days." },
  { key: "earnings", label: "Income", format: "kobo", base: { "7d": 12_000_000, "30d": 48_500_000, "90d": 138_000_000 }, delta: { "7d": 20, "30d": 11, "90d": 13 }, hint: "Nightly or daily rate, cleaning excluded." },
];

const BUSINESS_STATS: StatSeed[] = [
  { key: "views", label: "Place views", format: "number", base: { "7d": 640, "30d": 2_410, "90d": 6_900 }, delta: { "7d": 18, "30d": 7, "90d": 25 }, hint: "Map and list opens." },
  { key: "enquiries", label: "Calls and WhatsApp", format: "number", base: { "7d": 31, "30d": 120, "90d": 340 }, delta: { "7d": 6, "30d": 9, "90d": 4 }, hint: "Taps on call or WhatsApp." },
  { key: "jobs", label: "Directions", format: "number", base: { "7d": 58, "30d": 214, "90d": 610 }, delta: { "7d": 11, "30d": 4, "90d": 17 }, hint: "People who asked for directions." },
  { key: "earnings", label: "Deal redemptions", format: "number", base: { "7d": 12, "30d": 46, "90d": 132 }, delta: { "7d": 9, "30d": 3, "90d": 6 }, hint: "Vouchers shown at the counter." },
];

export const STAT_SEEDS: Record<WorkspaceRole, StatSeed[]> = {
  customer: PRO_STATS,
  professional: PRO_STATS,
  vendor: STORE_STATS,
  rental_owner: RENTAL_STATS,
  space_owner: SPACE_STATS,
  business_owner: BUSINESS_STATS,
};

export const statSeries = (seed: StatSeed, period: "7d" | "30d" | "90d"): number[] =>
  series(seed.key.length, period === "7d" ? 7 : period === "30d" ? 30 : 13, Math.max(1, seed.base[period] / (period === "7d" ? 7 : period === "30d" ? 30 : 13)), 2);

/* --------------------------------------------------------------------- pro */

export const LEADS: Lead[] = [
  {
    id: "lead-001",
    request_id: "req-001",
    title: "Rewire a two-bedroom flat",
    description:
      "Sockets in the sitting room and both bedrooms stopped working after a surge. The building is old, so I want the whole flat checked, not just the dead sockets.",
    category: "electrician",
    area: "State Housing",
    distance_km: 3.2,
    budget_min_kobo: 4_500_000,
    budget_max_kobo: 8_000_000,
    requested_for: at(2, 9),
    created_at: at(-1, 18, 20),
    photos: [COVER(1), COVER(2)],
    quotes_sent: 2,
    customer_name: "Blessing Akpan",
    expires_at: at(0, 21),
    status: "new",
    decline_reason: null,
  },
  {
    id: "lead-002",
    request_id: "req-002",
    title: "Fit ceiling fans in three rooms",
    description: "I have bought the fans already. Two ceiling fans and one standing fan to assemble.",
    category: "electrician",
    area: "Marian",
    distance_km: 5.8,
    budget_min_kobo: 2_000_000,
    budget_max_kobo: 3_500_000,
    requested_for: at(4, 10),
    created_at: at(-2, 8, 5),
    photos: [COVER(3)],
    quotes_sent: 0,
    customer_name: "Ifeanyi Okafor",
    expires_at: at(1, 8),
    status: "new",
    decline_reason: null,
  },
  {
    id: "lead-003",
    request_id: "req-003",
    title: "Install a prepaid meter changeover",
    description: "PHED changed the meter. The old changeover is sparking when I switch over.",
    category: "electrician",
    area: "Etta Agbor",
    distance_km: 1.4,
    budget_min_kobo: 3_000_000,
    budget_max_kobo: 5_000_000,
    requested_for: at(3, 14),
    created_at: at(-3, 16, 40),
    photos: [],
    quotes_sent: 4,
    customer_name: "Ngozi Eze",
    expires_at: at(0, 16),
    status: "new",
    decline_reason: null,
  },
];

export const PRO_BOOKINGS: ProBooking[] = [
  {
    id: "pb-001",
    reference: "PM-4K21D",
    customer_name: "Blessing Akpan",
    customer_phone: "0803 222 4411",
    category: "electrician",
    title: "Rewire a two-bedroom flat",
    area: "State Housing",
    address_note: "Off Ndidem Usang Iso Road, blue gate beside the bakery",
    scheduled_for: at(0, 11),
    duration_hours: 4,
    status: "confirmed",
    total_kobo: 6_200_000,
    deposit_kobo: 1_860_000,
    photos_before: [COVER(1)],
    photos_after: [],
    events: [
      { at: at(-1, 18, 20), label: "Request received" },
      { at: at(-1, 19, 5), label: "Quote sent", note: "₦62,000 · 4 hours" },
      { at: at(0, 7, 45), label: "Customer accepted" },
    ],
  },
  {
    id: "pb-002",
    reference: "PM-7B09X",
    customer_name: "Ifeanyi Okafor",
    customer_phone: "0806 555 1200",
    category: "electrician",
    title: "Fit ceiling fans in three rooms",
    area: "Marian",
    address_note: "Marian Road, opposite the filling station",
    scheduled_for: at(1, 10),
    duration_hours: 3,
    status: "pending",
    total_kobo: 3_100_000,
    deposit_kobo: 930_000,
    photos_before: [COVER(3)],
    photos_after: [],
    events: [{ at: at(0, 8, 10), label: "Customer accepted your quote" }],
  },
  {
    id: "pb-003",
    reference: "PM-2M88Q",
    customer_name: "Ngozi Eze",
    customer_phone: "0805 909 8877",
    category: "electrician",
    title: "Install a prepaid meter changeover",
    area: "Etta Agbor",
    address_note: "Behind the post office, ask for Mama Ngozi",
    scheduled_for: at(0, 15),
    duration_hours: 2,
    status: "on_the_way",
    total_kobo: 4_200_000,
    deposit_kobo: 1_260_000,
    photos_before: [],
    photos_after: [],
    events: [
      { at: at(-2, 9), label: "Request received" },
      { at: at(-2, 9, 30), label: "Quote sent" },
      { at: at(-1, 12), label: "Customer accepted" },
      { at: at(0, 14, 35), label: "You are on the way", shared_location: true },
    ],
  },
  {
    id: "pb-004",
    reference: "PM-9C31L",
    customer_name: "Mfon Bassey",
    customer_phone: "0807 111 2244",
    category: "electrician",
    title: "Replace a distribution board",
    area: "Uyo — Itam",
    address_note: "Itam market road, first building after the junction",
    scheduled_for: at(-1, 9),
    duration_hours: 5,
    status: "completed",
    total_kobo: 9_800_000,
    deposit_kobo: 2_940_000,
    photos_before: [COVER(4)],
    photos_after: [COVER(5)],
    events: [
      { at: at(-3, 10), label: "Request received" },
      { at: at(-3, 11), label: "Quote sent" },
      { at: at(-2, 8), label: "Customer accepted" },
      { at: at(-1, 9, 5), label: "Arrived" },
      { at: at(-1, 9, 20), label: "Work started" },
      { at: at(-1, 14, 10), label: "Marked as completed", note: "4 after-photos added" },
    ],
  },
];

export const SERVICES: ServiceItem[] = [
  { id: "svc-1", name: "House wiring fault-finding", category: "electrician", description: "Trace and fix faults in sockets, lights and distribution boards.", from_kobo: 1_500_000, duration_minutes: 120, active: true, bookings_30d: 11 },
  { id: "svc-2", name: "Ceiling fan installation", category: "electrician", description: "Supply-free installation and balancing, per fan.", from_kobo: 800_000, duration_minutes: 60, active: true, bookings_30d: 7 },
  { id: "svc-3", name: "Changeover and meter installation", category: "electrician", description: "New changeover, meter wiring and a load test.", from_kobo: 2_500_000, duration_minutes: 180, active: true, bookings_30d: 4 },
  { id: "svc-4", name: "Full flat safety check", category: "electrician", description: "Earthing, breaker sizing, cable condition, written report.", from_kobo: 4_000_000, duration_minutes: 240, active: false, bookings_30d: 0 },
];

export const PACKAGES: ProfessionalPackage[] = [
  {
    id: "pkg-1",
    name: "Whole-flat safety check",
    description: "A written report you can show a landlord, plus minor fixes on the day.",
    price_kobo: 4_500_000,
    includes: ["Full inspection", "Breaker and earthing test", "Written report", "Up to 3 minor fixes"],
    popular: true,
    active: true,
  },
  {
    id: "pkg-2",
    name: "Move-in electrical setup",
    description: "For a new flat: sockets, lights, fans and a working changeover.",
    price_kobo: 12_000_000,
    includes: ["6 socket points", "4 light points", "Fan installation", "Changeover check"],
    popular: false,
    active: true,
  },
  {
    id: "pkg-3",
    name: "Small-shop wiring",
    description: "Shops, salons and workshops up to 40 square metres.",
    price_kobo: 18_000_000,
    includes: ["Site visit", "Conduit and wiring", "Distribution board", "Load test"],
    popular: false,
    active: false,
  },
];

export const PORTFOLIO: PortfolioItem[] = [
  { id: "pf-1", title: "Distribution board replacement", note: "State Housing, 4 hours", image: COVER(4), position: 0 },
  { id: "pf-2", title: "Shop wiring", note: "Marian market, 2 days", image: COVER(5), position: 1 },
  { id: "pf-3", title: "Ceiling fan bank", note: "8 fans, Uyo", image: COVER(6), position: 2 },
  { id: "pf-4", title: "Fault in an old conduit", note: "Etta Agbor", image: COVER(7), position: 3 },
];

export const AVAILABILITY: AvailabilityState = {
  accepting_new_work: true,
  rules: [
    { weekday: 1, enabled: true, from: "08:00", to: "18:00" },
    { weekday: 2, enabled: true, from: "08:00", to: "18:00" },
    { weekday: 3, enabled: true, from: "08:00", to: "18:00" },
    { weekday: 4, enabled: true, from: "08:00", to: "18:00" },
    { weekday: 5, enabled: true, from: "08:00", to: "18:00" },
    { weekday: 6, enabled: true, from: "09:00", to: "15:00" },
    { weekday: 0, enabled: false, from: "09:00", to: "15:00" },
  ],
  exceptions: [
    { id: "ex-1", date: d(9), available: false, note: "Family event in Uyo" },
    { id: "ex-2", date: d(14), available: false, note: "Restocking materials" },
  ],
  lead_time_hours: 4,
  service_radius_km: 12,
};

export const PRO_ANALYTICS: ProAnalytics = {
  funnel: [
    { key: "views", label: "Profile views", value: 742 },
    { key: "enquiries", label: "Enquiries", value: 31 },
    { key: "quotes", label: "Quotes sent", value: 24 },
    { key: "bookings", label: "Bookings", value: 17 },
  ],
  response_time: [
    { date: d(-13), minutes: 52 },
    { date: d(-11), minutes: 44 },
    { date: d(-9), minutes: 61 },
    { date: d(-7), minutes: 38 },
    { date: d(-5), minutes: 29 },
    { date: d(-3), minutes: 34 },
    { date: d(-1), minutes: 34 },
  ],
  median_response_minutes: 34,
  quote_acceptance_pct: 71,
  repeat_customer_pct: 38,
  top_areas: [
    { area: "State Housing", jobs: 9 },
    { area: "Marian", jobs: 6 },
    { area: "Etta Agbor", jobs: 4 },
    { area: "Uyo — Itam", jobs: 3 },
  ],
};

/* --------------------------------------------------------------- earnings */

export const EARNINGS: EarningsSummary = {
  pending_kobo: 6_200_000,
  available_kobo: 18_450_000,
  processing_kobo: 9_800_000,
  paid_out_kobo: 142_300_000,
  next_payout_at: at(1, 12),
  payout_frequency: "Weekly",
  account: {
    bank_name: "Guaranty Trust Bank",
    account_name: "EMEKA NWOSU",
    account_last4: "4471",
    verified: true,
    hold_until: null,
  },
  payouts: [
    { id: "po-1", amount_kobo: 9_800_000, status: "processing", reference: "PX-2291", requested_at: at(-1, 12), arrive_at: at(1, 12) },
    { id: "po-2", amount_kobo: 14_250_000, status: "paid", reference: "PX-2274", requested_at: at(-8, 12), arrive_at: at(-7, 12) },
    { id: "po-3", amount_kobo: 11_900_000, status: "paid", reference: "PX-2251", requested_at: at(-15, 12), arrive_at: at(-14, 12) },
    { id: "po-4", amount_kobo: 6_400_000, status: "failed", reference: "PX-2233", requested_at: at(-22, 12), arrive_at: at(-21, 12), failure_reason: "Bank rejected the name mismatch. Add your middle name and retry." },
  ],
};

export const CUSTOMERS: CustomerRecord[] = [
  { id: "cu-1", name: "Blessing Akpan", phone: "0803 222 4411", area: "State Housing", jobs: 4, spent_kobo: 24_800_000, last_job_at: at(0, 11), repeat: true, note: "Prefers morning appointments." },
  { id: "cu-2", name: "Ifeanyi Okafor", phone: "0806 555 1200", area: "Marian", jobs: 1, spent_kobo: 3_100_000, last_job_at: at(1, 10), repeat: false, note: "" },
  { id: "cu-3", name: "Ngozi Eze", phone: "0805 909 8877", area: "Etta Agbor", jobs: 2, spent_kobo: 8_700_000, last_job_at: at(0, 15), repeat: true, note: "Landlord insists on receipts." },
  { id: "cu-4", name: "Mfon Bassey", phone: "0807 111 2244", area: "Uyo — Itam", jobs: 3, spent_kobo: 19_400_000, last_job_at: at(-1, 9), repeat: true, note: "" },
];

export const INVOICES: Invoice[] = [
  {
    id: "inv-1",
    kind: "invoice",
    number: "INV-0042",
    status: "sent",
    customer_id: "cu-4",
    customer_name: "Mfon Bassey",
    customer_phone: "0807 111 2244",
    job_ref: "PM-9C31L",
    issued_at: at(-1, 16),
    due_at: at(6, 16),
    lines: [
      { id: "l1", description: "Distribution board (8-way)", quantity: 1, unit_price_kobo: 5_200_000 },
      { id: "l2", description: "Labour — 5 hours", quantity: 5, unit_price_kobo: 900_000 },
    ],
    tax_percent: 0,
    notes: "Thank you. Transfer to the GTB account on the invoice.",
    paid_via: null,
  },
  {
    id: "inv-2",
    kind: "receipt",
    number: "RCP-0038",
    status: "paid",
    customer_id: "cu-1",
    customer_name: "Blessing Akpan",
    customer_phone: "0803 222 4411",
    job_ref: "PM-4K21D",
    issued_at: at(0, 12),
    due_at: null,
    lines: [{ id: "l1", description: "Rewire — two-bedroom flat", quantity: 1, unit_price_kobo: 6_200_000 }],
    tax_percent: 0,
    notes: "Paid through Proximart. Money is held until you confirm the job is done.",
    paid_via: "proximart",
  },
];

export const REVIEWS: SellerReview[] = [
  { id: "rv-1", customer_name: "Blessing Akpan", rating: 5, body: "Emeka came the same afternoon, found the fault in twenty minutes and tidied up after himself. He explained what caused it so it does not happen again.", created_at: at(-1, 19), subject_label: "Rewire a two-bedroom flat", job_ref: "PM-4K21D", replied: false, reply: null, reported: false, photos: [] },
  { id: "rv-2", customer_name: "Mfon Bassey", rating: 4, body: "Good work on the board. He arrived a little after the agreed time but called to say so.", created_at: at(-2, 10), subject_label: "Replace a distribution board", job_ref: "PM-9C31L", replied: false, reply: null, reported: false, photos: [COVER(8)] },
  { id: "rv-3", customer_name: "Ngozi Eze", rating: 5, body: "Very careful with the meter wiring. Charged exactly what the quote said.", created_at: at(-6, 15), subject_label: "Changeover installation", job_ref: "PM-2M88Q", replied: true, reply: "Thank you, Mama Ngozi. Call me if the changeover hums at night.", reported: false, photos: [] },
  { id: "rv-4", customer_name: "Anonymous", rating: 1, body: "Never showed up.", created_at: at(-9, 8), subject_label: "Ceiling fan installation", job_ref: "—", replied: false, reply: null, reported: false, photos: [] },
];

/* ------------------------------------------------------------------- store */

const variants = (sizes: string[], colours: string[], stock: number): ProductVariant[] =>
  sizes.flatMap((size) =>
    colours.map((colour, index) => ({
      id: `v-${size}-${colour}`.toLowerCase(),
      size,
      colour,
      stock: Math.max(0, stock - index * 2),
      price_kobo: null,
    })),
  );

export const PRODUCTS: SellerProduct[] = [
  {
    id: "pr-1",
    name: "Ankara wax fabric — 6 yards",
    description: "Dutch wax, 100% cotton, sold in six-yard pieces. Colours stay after washing.",
    category: "fabrics",
    price_kobo: 1_850_000,
    compare_at_kobo: 2_200_000,
    stock: 24,
    low_stock_at: 5,
    status: "active",
    views: 412,
    images: [COVER(5), COVER(6)],
    variants: variants(["6 yards"], ["indigo", "ochre", "forest"], 9),
    sku: "ZB-ANK-6Y",
    updated_at: at(-2, 10),
  },
  {
    id: "pr-2",
    name: "Tailored agbada set",
    description: "Three-piece agbada in polished cotton. Made to measure in 7 working days.",
    category: "clothing",
    price_kobo: 4_500_000,
    compare_at_kobo: null,
    stock: 6,
    low_stock_at: 3,
    status: "active",
    views: 289,
    images: [COVER(7)],
    variants: variants(["M", "L", "XL"], ["cream", "navy"], 2),
    sku: "ZB-AGB-01",
    updated_at: at(-5, 15),
  },
  {
    id: "pr-3",
    name: "Beaded clutch bag",
    description: "Hand-beaded in Calabar. Each one is slightly different.",
    category: "accessories",
    price_kobo: 1_200_000,
    compare_at_kobo: null,
    stock: 3,
    low_stock_at: 4,
    status: "active",
    views: 176,
    images: [COVER(8)],
    variants: [],
    sku: "ZB-CLU-02",
    updated_at: at(-1, 9),
  },
  {
    id: "pr-4",
    name: "Lace fabric — 5 yards",
    description: "Swiss lace for aso-ebi. Dry clean only.",
    category: "fabrics",
    price_kobo: 3_200_000,
    compare_at_kobo: 3_600_000,
    stock: 0,
    low_stock_at: 5,
    status: "sold_out",
    views: 98,
    images: [COVER(9)],
    variants: variants(["5 yards"], ["white", "gold"], 0),
    sku: "ZB-LAC-5Y",
    updated_at: at(-8, 11),
  },
  {
    id: "pr-5",
    name: "Kaftan — ready to wear",
    description: "Light cotton kaftan, embroidered neckline.",
    category: "clothing",
    price_kobo: 2_600_000,
    compare_at_kobo: null,
    stock: 11,
    low_stock_at: 4,
    status: "active",
    views: 203,
    images: [COVER(10)],
    variants: variants(["M", "L"], ["white", "sage"], 4),
    sku: "ZB-KAF-03",
    updated_at: at(-3, 12),
  },
  {
    id: "pr-6",
    name: "Head-tie (gele) — stiff",
    description: "Starched gele that holds a fan shape without wire.",
    category: "accessories",
    price_kobo: 850_000,
    compare_at_kobo: null,
    stock: 2,
    low_stock_at: 5,
    status: "draft",
    views: 0,
    images: [],
    variants: [],
    sku: "ZB-GEL-04",
    updated_at: at(0, 8),
  },
];

export const ORDERS: SellerOrder[] = [
  {
    id: "so-1",
    reference: "PM-S4410",
    customer_name: "Blessing Akpan",
    customer_phone: "0803 222 4411",
    lines: [
      { product_id: "pr-1", name: "Ankara wax fabric — 6 yards", quantity: 2, unit_price_kobo: 1_850_000 },
      { product_id: "pr-3", name: "Beaded clutch bag", quantity: 1, unit_price_kobo: 1_200_000 },
    ],
    delivery_fee_kobo: 150_000,
    total_kobo: 5_050_000,
    status: "awaiting",
    fulfilment: "delivery",
    area: "State Housing",
    placed_at: at(0, 7, 20),
    confirm_by: at(1, 7, 20),
    note: "Please call when the rider is close.",
  },
  {
    id: "so-2",
    reference: "PM-S4398",
    customer_name: "Ifeanyi Okafor",
    customer_phone: "0806 555 1200",
    lines: [{ product_id: "pr-2", name: "Tailored agbada set", quantity: 1, unit_price_kobo: 4_500_000 }],
    delivery_fee_kobo: 0,
    total_kobo: 4_500_000,
    status: "awaiting",
    fulfilment: "pickup",
    area: "Marian",
    placed_at: at(0, 8, 5),
    confirm_by: at(1, 8, 5),
    note: "Will pick up on Saturday morning.",
  },
  {
    id: "so-3",
    reference: "PM-S4381",
    customer_name: "Ngozi Eze",
    customer_phone: "0805 909 8877",
    lines: [{ product_id: "pr-5", name: "Kaftan — ready to wear", quantity: 1, unit_price_kobo: 2_600_000 }],
    delivery_fee_kobo: 120_000,
    total_kobo: 2_720_000,
    status: "confirmed",
    fulfilment: "delivery",
    area: "Etta Agbor",
    placed_at: at(-1, 16),
    confirm_by: at(0, 16),
    note: "",
  },
  {
    id: "so-4",
    reference: "PM-S4377",
    customer_name: "Mfon Bassey",
    customer_phone: "0807 111 2244",
    lines: [
      { product_id: "pr-1", name: "Ankara wax fabric — 6 yards", quantity: 1, unit_price_kobo: 1_850_000 },
      { product_id: "pr-5", name: "Kaftan — ready to wear", quantity: 1, unit_price_kobo: 2_600_000 },
    ],
    delivery_fee_kobo: 150_000,
    total_kobo: 4_600_000,
    status: "preparing",
    fulfilment: "delivery",
    area: "Uyo — Itam",
    placed_at: at(-2, 11),
    confirm_by: at(-1, 11),
    note: "Gift wrap if possible.",
  },
  {
    id: "so-5",
    reference: "PM-S4360",
    customer_name: "Grace Etim",
    customer_phone: "0809 333 7711",
    lines: [{ product_id: "pr-3", name: "Beaded clutch bag", quantity: 1, unit_price_kobo: 1_200_000 }],
    delivery_fee_kobo: 0,
    total_kobo: 1_200_000,
    status: "ready",
    fulfilment: "pickup",
    area: "Bogobiri",
    placed_at: at(-3, 14),
    confirm_by: at(-2, 14),
    note: "",
  },
  {
    id: "so-6",
    reference: "PM-S4344",
    customer_name: "Ade Ojo",
    customer_phone: "0802 888 6655",
    lines: [{ product_id: "pr-2", name: "Tailored agbada set", quantity: 1, unit_price_kobo: 4_500_000 }],
    delivery_fee_kobo: 150_000,
    total_kobo: 4_650_000,
    status: "delivered",
    fulfilment: "delivery",
    area: "Calabar South",
    placed_at: at(-6, 10),
    confirm_by: at(-5, 10),
    note: "",
  },
];

export const DEALS: SellerDeal[] = [
  {
    id: "sd-1",
    title: "Ankara weekend",
    discount_percent: 15,
    product_ids: ["pr-1"],
    starts_at: at(-1, 8),
    ends_at: at(2, 20),
    status: "live",
    redemptions: 11,
  },
  {
    id: "sd-2",
    title: "Christmas agbada",
    discount_percent: 10,
    product_ids: ["pr-2"],
    starts_at: at(9, 8),
    ends_at: at(20, 20),
    status: "scheduled",
    redemptions: 0,
  },
];

export const STORE_PROFILE: StoreProfile = {
  name: "Zainab Fabrics",
  slug: "zainab-fabrics",
  tagline: "Fabric, agbada and aso-ebi in Calabar",
  description:
    "Family fabric shop on Marian Road since 2011. We sell by the yard, sew to measure and deliver within Calabar the same day.",
  area: "Marian",
  phone: "0803 765 4321",
  whatsapp: "0803 765 4321",
  logo: COVER(15),
  cover: COVER(16),
  hours: [
    { weekday: "Monday", open: "08:00", close: "18:00", closed: false },
    { weekday: "Tuesday", open: "08:00", close: "18:00", closed: false },
    { weekday: "Wednesday", open: "08:00", close: "18:00", closed: false },
    { weekday: "Thursday", open: "08:00", close: "18:00", closed: false },
    { weekday: "Friday", open: "08:00", close: "18:00", closed: false },
    { weekday: "Saturday", open: "09:00", close: "16:00", closed: false },
    { weekday: "Sunday", open: "00:00", close: "00:00", closed: true },
  ],
  follower_count: 384,
  followers_7d: 12,
  verified: true,
  categories: ["fabrics", "clothing", "accessories"],
};

export const BULK_SAMPLE = `name,price_naira,stock,category
"Ankara wax — 6 yards",18500,20,fabrics
"Kente sash",9500,8,accessories
"Ready-made kaftan",26000,,clothing
"Asoke head-tie",0,5,accessories`;

/* ----------------------------------------------------------------- rentals */

export const RENTALS_MANAGED: ManagedRental[] = [
  {
    id: "rm-1",
    public_slug: "sony-a7-iii-24-70mm-2",
    name: "Sony A7 III camera kit",
    image: COVER(9),
    hourly_kobo: 400_000,
    daily_kobo: 2_500_000,
    weekly_kobo: 14_000_000,
    deposit_kobo: 10_000_000,
    late_fee_kobo: 250_000,
    replacement_kobo: 180_000_000,
    damage_rules: "Cracked glass, water damage or a missing lens hood are charged at replacement cost. Normal wear is free.",
    requires_verification: true,
    status: "live",
    bookings_30d: 6,
    next_free: d(3),
  },
  {
    id: "rm-2",
    public_slug: "wireless-microphone-set-2-9",
    name: "Rode wireless mic set",
    image: COVER(10),
    hourly_kobo: 80_000,
    daily_kobo: 450_000,
    weekly_kobo: 2_600_000,
    deposit_kobo: 3_000_000,
    late_fee_kobo: 50_000,
    replacement_kobo: 42_000_000,
    damage_rules: "Lost transmitters are charged at replacement cost.",
    requires_verification: false,
    status: "live",
    bookings_30d: 9,
    next_free: d(1),
  },
  {
    id: "rm-3",
    public_slug: "tiger-7-5kva-generator-10",
    name: "1000W generator",
    image: COVER(11),
    hourly_kobo: 100_000,
    daily_kobo: 700_000,
    weekly_kobo: 4_000_000,
    deposit_kobo: 5_000_000,
    late_fee_kobo: 80_000,
    replacement_kobo: 65_000_000,
    damage_rules: "Fuel is the renter's. Returning it with fuel is a courtesy, not a rule.",
    requires_verification: true,
    status: "live",
    bookings_30d: 4,
    next_free: d(0),
  },
  {
    id: "rm-4",
    public_slug: "godox-sl60-continuous-light-3",
    name: "Projector + 2m screen",
    image: COVER(12),
    hourly_kobo: 150_000,
    daily_kobo: 1_200_000,
    weekly_kobo: 7_000_000,
    deposit_kobo: 6_000_000,
    late_fee_kobo: 120_000,
    replacement_kobo: 90_000_000,
    damage_rules: "Bulb hours are logged; over 12 hours a day is charged per extra hour.",
    requires_verification: false,
    status: "paused",
    bookings_30d: 0,
    next_free: d(0),
  },
];

export const CALENDAR_BLOCKS: CalendarBlock[] = [
  { id: "cb-1", item_id: "rm-1", kind: "booking", from: d(3), to: d(5), label: "Blessing Akpan", renter_name: "Blessing Akpan" },
  { id: "cb-2", item_id: "rm-2", kind: "booking", from: d(1), to: d(2), label: "Ifeanyi Okafor", renter_name: "Ifeanyi Okafor" },
  { id: "cb-3", item_id: "rm-2", kind: "booking", from: d(8), to: d(10), label: "Ngozi Eze", renter_name: "Ngozi Eze" },
  { id: "cb-4", item_id: "rm-3", kind: "blocked", from: d(6), to: d(7), label: "Service — oil change" },
];

export const RENTAL_REQUESTS: RentalRequest[] = [
  {
    id: "rr-1",
    item_id: "rm-1",
    item_name: "Sony A7 III camera kit",
    renter_name: "Grace Etim",
    renter_verified: true,
    renter_jobs: 7,
    from: d(4),
    to: d(6),
    total_kobo: 7_500_000,
    deposit_kobo: 10_000_000,
    note: "Wedding shoot in Uyo. I have rented from you twice before.",
    expires_at: at(0, 14),
    status: "requested",
  },
  {
    id: "rr-2",
    item_id: "rm-2",
    item_name: "Rode wireless mic set",
    renter_name: "Ade Ojo",
    renter_verified: false,
    renter_jobs: 0,
    from: d(2),
    to: d(2),
    total_kobo: 450_000,
    deposit_kobo: 3_000_000,
    note: "One-day shoot at the Cultural Centre.",
    expires_at: at(0, 20),
    status: "requested",
  },
];

export const ACTIVE_RENTALS: ActiveRental[] = [
  {
    id: "ar-1",
    item_id: "rm-2",
    item_name: "Rode wireless mic set",
    renter_name: "Ifeanyi Okafor",
    renter_phone: "0806 555 1200",
    started_at: at(0, 8),
    due_at: at(1, 18),
    daily_kobo: 450_000,
    deposit_kobo: 3_000_000,
    late_fee_kobo: 50_000,
    handover: {
      photos: [COVER(10)],
      checklist: [
        { label: "Two transmitters", done: true },
        { label: "Receiver", done: true },
        { label: "Lav mics × 2", done: true },
        { label: "Case", done: false },
      ],
      note: "Case is worn but closes.",
      captured_at: at(0, 8),
    },
    return_evidence: null,
    status: "out",
  },
  {
    id: "ar-2",
    item_id: "rm-3",
    item_name: "1000W generator",
    renter_name: "Mfon Bassey",
    renter_phone: "0807 111 2244",
    started_at: at(-2, 9),
    due_at: at(0, 12),
    daily_kobo: 700_000,
    deposit_kobo: 5_000_000,
    late_fee_kobo: 80_000,
    handover: { photos: [COVER(11)], checklist: [{ label: "Fuel cap", done: true }, { label: "Cable", done: true }], note: "Half tank of fuel.", captured_at: at(-2, 9) },
    return_evidence: null,
    status: "out",
  },
];

/* ------------------------------------------------------------------ spaces */

export const SPACES_MANAGED: ManagedSpace[] = [
  {
    id: "sm-1",
    public_slug: "marian-garden-short-let-1",
    name: "Emerald Hall",
    type: "hall",
    photos: [COVER(11), COVER(12), COVER(13), COVER(14)],
    cover_index: 0,
    capacity: 150,
    amenities: ["Air conditioning", "Generator", "Chairs and tables", "Car park", "Sound system"],
    price_unit: "day",
    price_kobo: 12_000_000,
    cleaning_fee_kobo: 500_000,
    caution_kobo: 5_000_000,
    min_stay: 1,
    checkin_time: "09:00",
    checkout_time: "18:00",
    house_rules: ["No smoking indoors", "Music off by 22:00", "No cooking in the hall"],
    cancellation: "moderate",
    instant_book: false,
    published: true,
    rating: 4.7,
    reviews: 29,
  },
  {
    id: "sm-2",
    public_slug: "marina-view-studio-3",
    name: "The Loft Studio",
    type: "shortlet",
    photos: [COVER(13), COVER(14), COVER(15)],
    cover_index: 1,
    capacity: 4,
    amenities: ["Wifi", "Air conditioning", "Kitchenette", "24-hour power"],
    price_unit: "night",
    price_kobo: 2_500_000,
    cleaning_fee_kobo: 300_000,
    caution_kobo: 3_000_000,
    min_stay: 2,
    checkin_time: "14:00",
    checkout_time: "11:00",
    house_rules: ["No parties", "No pets", "Quiet after 21:00"],
    cancellation: "strict",
    instant_book: true,
    published: true,
    rating: 4.9,
    reviews: 41,
  },
];

export const SPACE_RESERVATIONS: SpaceReservation[] = [
  {
    id: "sr-1",
    space_id: "sm-1",
    space_name: "Emerald Hall",
    guest_name: "Blessing Akpan",
    guest_phone: "0803 222 4411",
    checkin: d(5),
    checkout: d(5),
    nights: 1,
    guests: 120,
    total_kobo: 12_500_000,
    deposit_kobo: 5_000_000,
    status: "confirmed",
    note: "Wedding reception. Decorators arrive at 7am.",
  },
  {
    id: "sr-2",
    space_id: "sm-2",
    space_name: "The Loft Studio",
    guest_name: "Ifeanyi Okafor",
    guest_phone: "0806 555 1200",
    checkin: d(0),
    checkout: d(3),
    nights: 3,
    guests: 2,
    total_kobo: 7_800_000,
    deposit_kobo: 3_000_000,
    status: "checked_in",
    note: "Arriving around 3pm.",
  },
  {
    id: "sr-3",
    space_id: "sm-2",
    space_name: "The Loft Studio",
    guest_name: "Grace Etim",
    guest_phone: "0809 333 7711",
    checkin: d(9),
    checkout: d(12),
    nights: 3,
    guests: 3,
    total_kobo: 7_800_000,
    deposit_kobo: 3_000_000,
    status: "requested",
    note: "Is parking available for a small car?",
  },
];

export const SPACE_ENQUIRIES: SpaceEnquiry[] = [
  {
    id: "se-1",
    space_name: "The Loft Studio",
    name: "Mfon Bassey",
    phone: "0807 111 2244",
    message: "I need a place for a month for a contract job in Calabar. Is the monthly rate negotiable?",
    from: d(20),
    to: d(50),
    guests: 1,
    created_at: at(-1, 17),
    answered: false,
  },
  {
    id: "se-2",
    space_name: "Emerald Hall",
    name: "Ngozi Eze",
    phone: "0805 909 8877",
    message: "Do you allow a live band? It would stop by 10pm.",
    from: d(14),
    to: d(14),
    guests: 90,
    created_at: at(-2, 12),
    answered: false,
  },
];

export const SPACE_DAYS: SpaceDay[] = [
  { date: d(6), price_kobo: 15_000_000, status: "open" },
  { date: d(7), price_kobo: 15_000_000, status: "open" },
  { date: d(8), price_kobo: 12_000_000, status: "open" },
  { date: d(12), price_kobo: 18_000_000, status: "open" },
  { date: d(13), price_kobo: 18_000_000, status: "open" },
];

/* ---------------------------------------------------------------- business */

export const PLACE: ClaimedPlace = {
  id: "pl-1",
  name: "Mama Eka's Kitchen",
  slug: "mama-ekas-kitchen",
  category: "restaurant",
  area: "Bogobiri",
  phone: "0803 456 7788",
  whatsapp: "0803 456 7788",
  description:
    "Calabar kitchen serving edikang ikong, afang and ekpang nkukwo. Open for lunch and early dinner, eating in or takeaway.",
  amenities: ["Eating in", "Takeaway", "Delivery", "Air conditioning", "Card payments"],
  photos: [COVER(1), COVER(2), COVER(3)],
  hours: [
    { weekday: "Monday", open: "10:00", close: "20:00", closed: false },
    { weekday: "Tuesday", open: "10:00", close: "20:00", closed: false },
    { weekday: "Wednesday", open: "10:00", close: "20:00", closed: false },
    { weekday: "Thursday", open: "10:00", close: "20:00", closed: false },
    { weekday: "Friday", open: "10:00", close: "21:00", closed: false },
    { weekday: "Saturday", open: "11:00", close: "21:00", closed: false },
    { weekday: "Sunday", open: "00:00", close: "00:00", closed: true },
  ],
  special_days: [
    { id: "sd-1", date: d(12), note: "Closed for a family wedding", closed: true, open: "10:00", close: "20:00" },
    { id: "sd-2", date: d(24), note: "Christmas Eve — open till late", closed: false, open: "11:00", close: "23:00" },
  ],
  menu: [
    {
      id: "ms-1",
      name: "Swallow and soup",
      items: [
        { id: "mi-1", name: "Edikang ikong with pounded yam", price_kobo: 350_000, description: "Waterleaf, pumpkin, beef and stockfish" },
        { id: "mi-2", name: "Afang with eba", price_kobo: 320_000, description: "Afang leaves, periwinkle, dried fish" },
        { id: "mi-3", name: "Ekpang nkukwo", price_kobo: 400_000, description: "Grated cocoyam wrapped in leaves" },
      ],
    },
    {
      id: "ms-2",
      name: "Rice",
      items: [
        { id: "mi-4", name: "Native jollof with chicken", price_kobo: 280_000, description: "" },
        { id: "mi-5", name: "Fried rice and plantain", price_kobo: 250_000, description: "" },
      ],
    },
  ],
  deals: [
    {
      id: "pd-1",
      title: "Lunch special",
      discount_percent: 10,
      product_ids: [],
      starts_at: at(-3, 10),
      ends_at: at(10, 16),
      status: "live",
      redemptions: 37,
    },
  ],
  linked_store_slug: null,
  linked_space_slugs: ["emerald-hall"],
  verified: true,
  views_30d: 2_410,
  directions_30d: 214,
};

export const VISITOR_REVIEWS: VisitorReview[] = [
  { id: "vr-1", author: "Blessing A.", rating: 5, body: "The edikang ikong tastes like my mother's. Portions are generous.", created_at: at(-2, 13), reply: null, reported: false },
  { id: "vr-2", author: "Ifeanyi O.", rating: 4, body: "Good food but the wait at lunch is long. Go before noon.", created_at: at(-5, 14), reply: "Thank you — we have added a second cook at lunch from this week.", reported: false },
  { id: "vr-3", author: "Anonymous", rating: 2, body: "Tables were not clean.", created_at: at(-11, 15), reply: null, reported: false },
];

/** Today-list templates, filtered by role in the repo. */
export const TODAY: Record<WorkspaceRole, { id: string; kind: string; title: string; detail: string; href: string; action: string; dueAt: string | null; urgency: "now" | "soon" | "later" }[]> = {
  customer: [],
  professional: [
    { id: "t-1", kind: "booking", title: "Ngozi Eze — changeover", detail: "You are on the way. Arrive by 15:00.", href: "/pro/bookings/pb-003", action: "Open job", dueAt: at(0, 15), urgency: "now" },
    { id: "t-2", kind: "lead", title: "New lead: rewire a flat", detail: "State Housing · ₦45,000–₦80,000 · 2 quotes sent", href: "/pro/leads", action: "Send quote", dueAt: at(0, 21), urgency: "now" },
    { id: "t-3", kind: "booking", title: "Blessing Akpan — rewire", detail: "Confirmed for 11:00 today.", href: "/pro/bookings/pb-001", action: "Open job", dueAt: at(0, 11), urgency: "soon" },
    { id: "t-4", kind: "review", title: "Mfon Bassey left 4 stars", detail: "“Arrived a little after the agreed time.”", href: "/pro/reviews", action: "Reply", dueAt: null, urgency: "later" },
  ],
  vendor: [
    { id: "t-1", kind: "order", title: "2 orders to confirm", detail: "Confirm within 24 hours or they cancel.", href: "/store/orders", action: "Confirm", dueAt: at(1, 7, 20), urgency: "now" },
    { id: "t-2", kind: "order", title: "PM-S4377 needs packing", detail: "Mfon Bassey · ₦46,000 · gift wrap requested.", href: "/store/orders", action: "Open order", dueAt: null, urgency: "soon" },
    { id: "t-3", kind: "review", title: "Beaded clutch is low", detail: "3 left, alert at 4.", href: "/store/inventory", action: "Restock", dueAt: null, urgency: "later" },
  ],
  rental_owner: [
    { id: "t-1", kind: "rental", title: "Generator due back at 12:00", detail: "Mfon Bassey · 2 days late fee starts after 18:00.", href: "/rentals-manage/rentals", action: "Open rental", dueAt: at(0, 18), urgency: "now" },
    { id: "t-2", kind: "rental", title: "Grace Etim wants the camera", detail: "4–6 Dec · ₦75,000 · verified renter.", href: "/rentals-manage/requests", action: "Approve", dueAt: at(0, 14), urgency: "now" },
    { id: "t-3", kind: "booking", title: "Mic set out with Ifeanyi", detail: "Due tomorrow 18:00.", href: "/rentals-manage/rentals", action: "Open", dueAt: at(1, 18), urgency: "later" },
  ],
  space_owner: [
    { id: "t-1", kind: "space", title: "Guest checks out today", detail: "Ifeanyi Okafor · The Loft Studio · 11:00.", href: "/spaces-manage/reservations", action: "Check out", dueAt: at(0, 11), urgency: "now" },
    { id: "t-2", kind: "space", title: "New request: 3 nights", detail: "Grace Etim · 9–12 Dec · ₦78,000.", href: "/spaces-manage/reservations", action: "Review", dueAt: at(0, 18), urgency: "now" },
    { id: "t-3", kind: "enquiry", title: "Month-long stay enquiry", detail: "Mfon Bassey asked about a monthly rate.", href: "/spaces-manage/enquiries", action: "Reply", dueAt: null, urgency: "soon" },
  ],
  business_owner: [
    { id: "t-1", kind: "review", title: "2 reviews need a reply", detail: "One mentions the lunch wait.", href: "/business-manage/reviews", action: "Reply", dueAt: null, urgency: "now" },
    { id: "t-2", kind: "order", title: "Lunch special is live", detail: "37 vouchers shown so far.", href: "/business-manage/deals", action: "Manage", dueAt: at(10, 16), urgency: "later" },
    { id: "t-3", kind: "enquiry", title: "Hours not updated for Sunday", detail: "You are marked closed all day.", href: "/business-manage/place", action: "Update hours", dueAt: null, urgency: "soon" },
  ],
};

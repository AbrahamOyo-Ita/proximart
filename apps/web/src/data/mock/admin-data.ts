import type {
  AdminCategory,
  AdminDashboard,
  AdminKpi,
  AdminCity,
  AdminCityRecord,
  AdminListing,
  AdminPayment,
  AdminPlace,
  AdminPlan,
  AdminSession,
  AdminTransaction,
  AdminUser,
  AgentRecord,
  AuditEntry,
  BusinessClaim,
  CommunityPost,
  DisputeCase,
  FeatureFlag,
  FraudReport,
  FreeTierMetric,
  IntegrityEvent,
  PayTransaction,
  PromotionSubmission,
  ReconciliationRow,
  RefundRequest,
  ReportedReview,
  StaffMember,
  SupportTicket,
  VerificationCase,
  AdminRange,
  AttentionItem,
} from "@proximart/shared";
import { ADMIN_RANGES } from "@proximart/shared";
import { DEMO_NOW, createRng, daysFrom } from "./random";

/**
 * Admin fixtures.
 *
 * Two rules here. Every number is derived from a row that also exists in a
 * queue, so a KPI can never disagree with the list it summarises. And every date
 * hangs off DEMO_NOW, so "today" means the same thing in the dashboard, the
 * audit log and a Playwright run.
 */

const now = DEMO_NOW;
const at = (days: number, hour = 9, minute = 0) => {
  const date = new Date(daysFrom(now, days));
  date.setUTCHours(hour, minute, 0, 0);
  return date.toISOString();
};
const rng = createRng(77_190_412);

const CITIES: AdminCity[] = ["calabar", "uyo"];
const city = (index: number): AdminCity => CITIES[index % 2] ?? "calabar";

const FIRST = ["Ada", "Emeka", "Zainab", "Iboro", "Nneka", "Bassey", "Grace", "Mfon", "Ifeanyi", "Ngozi", "Tunde", "Blessing", "Ade", "Chidi", "Eka", "Ini", "Uduak", "Okon", "Aniekan", "Ekemini"];
const LAST = ["Bassey", "Nwosu", "Bello", "Etim", "Okon", "Effiong", "Akpan", "Okafor", "Eze", "Ojo", "Etuk", "Udo", "Hanson", "Inyang", "Asuquo"];
const AREAS_CALABAR = ["Marian", "State Housing", "Etta Agbor", "Bogobiri", "Calabar South", "Ekpo Abasi"];
const AREAS_UYO = ["Itam", "Nwaniba", "Ewet Housing", "Uyo Main", "Ikot Ekpene Road"];

const name = (index: number) => `${FIRST[index % FIRST.length]!} ${LAST[(index * 3) % LAST.length]!}`;
const phone = (index: number) => `080${(index % 9) + 1} ${String(100 + index).slice(0, 3)} ${String(4000 + index * 7).slice(0, 4)}`;
const areaFor = (index: number, c: AdminCity) =>
  (c === "calabar" ? AREAS_CALABAR : AREAS_UYO)[index % (c === "calabar" ? AREAS_CALABAR.length : AREAS_UYO.length)]!;

/* ------------------------------------------------------------------- staff */

export const STAFF: StaffMember[] = [
  { id: "st-1", name: "Tunde Ogun", role: "super_admin", city_scope: null, mfa_enabled: true, last_active_at: at(0, 8) },
  { id: "st-2", name: "Amaka Obi", role: "admin", city_scope: null, mfa_enabled: true, last_active_at: at(0, 7) },
  { id: "st-3", name: "Kenneth Etim", role: "support", city_scope: null, mfa_enabled: true, last_active_at: at(0, 6) },
  { id: "st-4", name: "Halima Yusuf", role: "verification", city_scope: null, mfa_enabled: true, last_active_at: at(0, 6, 20) },
  { id: "st-5", name: "Femi Adeyemi", role: "moderator", city_scope: null, mfa_enabled: true, last_active_at: at(-1, 18) },
  { id: "st-6", name: "Ifeoma Nnaji", role: "finance", city_scope: null, mfa_enabled: true, last_active_at: at(0, 8, 10) },
  { id: "st-7", name: "Edidiong Udo", role: "resolution", city_scope: null, mfa_enabled: true, last_active_at: at(0, 8, 30) },
  { id: "st-8", name: "Bassey Inyang", role: "city_manager", city_scope: "calabar", mfa_enabled: true, last_active_at: at(0, 7, 40) },
  { id: "st-9", name: "Ubong Akpan", role: "city_manager", city_scope: "uyo", mfa_enabled: false, last_active_at: at(-2, 11) },
];

/* ------------------------------------------------------------------- users */

export const USERS: AdminUser[] = Array.from({ length: 46 }, (_, index) => {
  const c = city(index);
  const isProvider = index % 3 === 0;
  const status: AdminUser["status"] = index === 5 ? "suspended" : index === 11 ? "restricted" : index === 29 ? "banned" : "active";
  return {
    id: `usr-${String(index + 1).padStart(3, "0")}`,
    name: name(index),
    phone: phone(index),
    email: index % 4 === 0 ? null : `${name(index).split(" ")[0]!.toLowerCase()}${index}@mail.com`,
    city: c,
    roles: isProvider ? ["customer", ["professional", "vendor", "rental_owner", "space_owner"][index % 4]!] : ["customer"],
    status,
    phone_verified: index % 7 !== 0,
    id_verified: index % 3 === 0,
    business_verified: isProvider && index % 4 === 0,
    mfa_enabled: index % 5 === 0,
    integrity_score: rng.int(34, 98),
    joined_at: at(-(index % 120) - 1, 10),
    last_seen_at: at(-(index % 9), 8),
    bookings: isProvider ? rng.int(0, 42) : rng.int(0, 12),
    orders: rng.int(0, 30),
    spend_kobo: rng.int(0, 420) * 100_000,
    flags: index === 11 ? ["2 chargebacks"] : index === 29 ? ["Permanent ban: fraud"] : [],
    note: index === 29 ? "Banned after a Resolution Centre decision (RC-2201)." : "",
    area: areaFor(index, c),
  } as AdminUser & { area: string };
});

export const USER_SESSIONS: AdminSession[] = [
  { id: "se-1", device: "Tecno Spark 10 · Android 13", ip: "105.112.32.41", city: "Calabar", active: true, last_active_at: at(0, 8, 12), mfa: false },
  { id: "se-2", device: "Chrome · Windows", ip: "197.210.44.9", city: "Calabar", active: true, last_active_at: at(-1, 19), mfa: true },
  { id: "se-3", device: "iPhone 12 · iOS 18", ip: "41.58.120.7", city: "Uyo", active: false, last_active_at: at(-14, 10), mfa: false },
];

export const USER_ACTIVITY = [
  { id: "ac-1", at: at(0, 7, 40), label: "Signed in", detail: "Tecno Spark 10 · Calabar · no MFA" },
  { id: "ac-2", at: at(-1, 16, 10), label: "Booking completed", detail: "PM-4K21D · ₦62,000 held for Emeka Nwosu" },
  { id: "ac-3", at: at(-2, 9, 5), label: "Dispute opened", detail: "RC-2201 · item not as described" },
  { id: "ac-4", at: at(-6, 12), label: "Profile updated", detail: "Changed phone number" },
];

/* ------------------------------------------------------------ verification */

const DOC_TYPES = ["NIN slip", "Driver's licence", "CAC certificate", "Trade certificate", "Bank statement"];

export const VERIFICATION_CASES: VerificationCase[] = Array.from({ length: 11 }, (_, index) => {
  const c = city(index);
  const type = (["identity", "business", "category", "payout"] as const)[index % 4]!;
  return {
    id: `vc-${String(index + 1).padStart(3, "0")}`,
    user_id: `usr-${String(index + 3).padStart(3, "0")}`,
    user_name: name(index + 2),
    city: c,
    type,
    submitted_at: at(-(index % 5), 9 + (index % 6)),
    documents: [
      {
        id: `doc-${index}-1`,
        label: DOC_TYPES[index % DOC_TYPES.length]!,
        masked_number: `•••• ${String(1000 + index * 37).slice(-4)}`,
      },
      ...(index % 3 === 0
        ? [{ id: `doc-${index}-2`, label: "Selfie holding the document", masked_number: "photo" }]
        : []),
    ],
    profile: {
      roles: index % 2 === 0 ? ["customer", "professional"] : ["customer", "vendor"],
      joined_at: at(-60 - index, 9),
      jobs_completed: rng.int(0, 48),
      rating: rng.rating(3.9, 5),
      integrity_score: rng.int(40, 96),
      previous_rejections: index % 6 === 0 ? 1 : 0,
    },
    status: "pending",
    decision_reason: null,
    decided_by: null,
    decided_at: null,
  };
});

export const BUSINESS_CLAIMS: BusinessClaim[] = [
  {
    id: "bc-001",
    place_name: "Mama Eka's Kitchen",
    place_slug: "mama-ekas-kitchen",
    city: "calabar",
    claimant_name: "Bassey Effiong",
    phone: "0802 345 6789",
    submitted_at: at(-1, 10),
    evidence: [
      { label: "CAC registration", value: "RC 1823445 · uploaded PDF" },
      { label: "Utility bill", value: "PHED bill, March 2026, Bogobiri" },
      { label: "Lister's note", value: "I have run this kitchen for nine years." },
    ],
    call_verified: false,
    status: "pending",
  },
  {
    id: "bc-002",
    place_name: "Marina View Studio",
    place_slug: "marina-view-studio",
    city: "calabar",
    claimant_name: "Nneka Okon",
    phone: "0809 988 7766",
    submitted_at: at(-3, 15),
    evidence: [
      { label: "Signed lease", value: "12-month lease, Marina Road" },
      { label: "Phone match", value: "Number matches the listing" },
    ],
    call_verified: true,
    status: "needs_call",
  },
  {
    id: "bc-003",
    place_name: "Uyo Suya Spot",
    place_slug: "uyo-suya-spot",
    city: "uyo",
    claimant_name: "Aniekan Etuk",
    phone: "0807 654 3210",
    submitted_at: at(-5, 11),
    evidence: [{ label: "Business permit", value: "Uyo LGA permit 2026" }],
    call_verified: false,
    status: "pending",
  },
];

/* ---------------------------------------------------------------- listings */

const LISTING_TITLES = [
  "Ankara wax fabric — 6 yards",
  "iPhone 12 Pro, 128GB",
  "Sony A7 III camera kit",
  "Emerald Hall — 150 guests",
  "Generator 7.5KVA for rent",
  "Beaded clutch bag",
  "Honda Civic 2012 — used",
  "Mama Eka's Kitchen",
  "Tailored agbada set",
  "PA system for events",
];

export const LISTINGS: AdminListing[] = Array.from({ length: 42 }, (_, index) => {
  const c = city(index);
  const kind = (["product", "used", "rental", "space", "place"] as const)[index % 5]!;
  const reported = index % 6 === 0;
  return {
    id: `lst-${String(index + 1).padStart(3, "0")}`,
    kind,
    title: LISTING_TITLES[index % LISTING_TITLES.length]!,
    seller_name: name(index + 4),
    seller_id: `usr-${String((index % 40) + 2).padStart(3, "0")}`,
    city: c,
    price_kobo: rng.int(5, 400) * 100_000,
    status: reported ? "pending" : index === 17 ? "removed" : "live",
    reports: reported ? rng.int(1, 4) : 0,
    reason: index === 17 ? "Counterfeit phone reported by three buyers" : null,
    images: [`/images/covers/plate-${String((index % 12) + 1).padStart(2, "0")}.svg`],
    created_at: at(-(index % 30), 9),
    area: areaFor(index, c),
  } as AdminListing & { area: string };
});

/* ---------------------------------------------------------- transactions */

const TX_STATUSES = ["pending", "confirmed", "in_progress", "completed", "cancelled"];

export const TRANSACTIONS: AdminTransaction[] = Array.from({ length: 34 }, (_, index) => {
  const c = city(index + 1);
  const kind = (["booking", "order", "rental", "space"] as const)[index % 4]!;
  return {
    id: `tx-${String(index + 1).padStart(3, "0")}`,
    reference: `PM-${String(4000 + index * 13)}`,
    kind,
    amount_kobo: rng.int(8, 260) * 100_000,
    status: TX_STATUSES[index % TX_STATUSES.length]!,
    customer_name: name(index),
    provider_name: name(index + 7),
    city: c,
    created_at: at(-(index % 20), 10),
    updated_at: at(-(index % 4), 12),
    timeline: [
      { at: at(-(index % 20), 10), label: "Created", actor: name(index) },
      { at: at(-(index % 20), 11), label: "Payment held", actor: "Proximart Pay" },
      { at: at(-(index % 6), 12), label: TX_STATUSES[index % TX_STATUSES.length] === "completed" ? "Completed" : "Updated", actor: name(index + 7) },
    ],
  };
});

/* --------------------------------------------------------------- payments */

const METHODS = ["Card •••• 4411", "Bank transfer", "USSD", "Paystack wallet"];

export const PAYMENTS: AdminPayment[] = Array.from({ length: 28 }, (_, index) => ({
  id: `pay-${String(index + 1).padStart(3, "0")}`,
  reference: `PSK-${String(880_100 + index * 17)}`,
  amount_kobo: rng.int(20, 480) * 100_000,
  fee_kobo: rng.int(1, 8) * 10_000,
  status: (["success", "success", "success", "failed", "pending", "refunded"] as const)[index % 6]!,
  method: METHODS[index % METHODS.length]!,
  customer_name: name(index + 2),
  city: city(index),
  created_at: at(-(index % 18), 9 + (index % 8)),
  events: [
    { at: at(-(index % 18), 9), label: "Charge attempted", detail: "Paystack · NGN" },
    { at: at(-(index % 18), 9, 1), label: index % 6 === 3 ? "Charge failed" : "Charge authorised", detail: index % 6 === 3 ? "insufficient funds" : "OTP verified" },
    { at: at(-(index % 18), 9, 2), label: "Webhook received", detail: "settled to Proximart Pay" },
  ],
}));

export const REFUND_REQUESTS: RefundRequest[] = Array.from({ length: 7 }, (_, index) => {
  const original = rng.int(40, 300) * 100_000;
  return {
    id: `rf-${String(index + 1).padStart(3, "0")}`,
    payment_reference: PAYMENTS[index]!.reference,
    payment_id: PAYMENTS[index]!.id,
    amount_kobo: index === 2 ? Math.round(original * 0.4) : original,
    original_kobo: original,
    already_refunded_kobo: index === 4 ? Math.round(original * 0.6) : 0,
    reason: index % 2 === 0 ? "Customer cancelled before the pro arrived" : "Duplicate charge",
    requested_by: name(index + 5),
    requested_at: at(-(index % 4), 10),
    status: "pending",
    decided_by: null,
    decision_note: null,
  };
});

export const PAY_TRANSACTIONS: PayTransaction[] = Array.from({ length: 20 }, (_, index) => ({
  id: `pt-${String(index + 1).padStart(3, "0")}`,
  reference: `PRX-${String(55_400 + index * 9)}`,
  product: ["MTN airtime ₦500", "DStv Compact", "PHED prepaid ₦5,000", "Glo data 3GB", "GOtv Max"][index % 5]!,
  target: index % 3 === 0 ? "08031234567" : index % 3 === 1 ? "7034567890" : "45012345678",
  amount_kobo: rng.int(5, 80) * 100_000,
  status: (["successful", "successful", "failed", "processing", "stuck"] as const)[index % 5]!,
  provider: ["MTN", "DStv", "PHED", "Glo", "GOtv"][index % 5]!,
  city: city(index),
  created_at: at(-(index % 6), 11),
  age_minutes: index % 5 === 4 ? rng.int(45, 600) : rng.int(1, 30),
}));

export const RECONCILIATION: ReconciliationRow[] = Array.from({ length: 12 }, (_, index) => {
  const internal = rng.int(20, 200) * 100_000;
  const diff = index === 2 ? -12_000 : index === 7 ? 8_500 : 0;
  return {
    id: `rec-${String(index + 1).padStart(3, "0")}`,
    reference: PAY_TRANSACTIONS[index]!.reference,
    internal_kobo: internal,
    provider_kobo: internal + diff,
    difference_kobo: diff,
    status: index === 9 ? "missing_in_provider" : diff === 0 ? "matched" : "mismatch",
  };
});

export const PAY_WALLET = {
  provider: "Paystack",
  balance_kobo: 4_120_000_0,
  low_balance_threshold_kobo: 10_000_000,
  last_settled_at: at(0, 6),
  pending_settlement_kobo: 2_300_000,
};

/* ------------------------------------------------------------------ trust */

export const REPORTED_REVIEWS: ReportedReview[] = [
  { id: "rr-001", author: "Anonymous", subject: "Emeka Nwosu", rating: 1, body: "Never showed up, and took my money.", reports: 3, reported_by: "Emeka Nwosu", reason: "I have no booking with this person", created_at: at(-1, 14), context_ref: "PM-—", status: "pending" },
  { id: "rr-002", author: "Chidi Ojo", subject: "Zainab Fabrics", rating: 1, body: "They sell fake lace. Do not buy.", reports: 2, reported_by: "Zainab Bello", reason: "Never bought from us", created_at: at(-2, 11), context_ref: "PM-S4398", status: "pending" },
  { id: "rr-003", author: "Mfon Bassey", subject: "Iboro Etim", rating: 2, body: "Camera came back with a scratch and he blamed me.", reports: 0, reported_by: "Iboro Etim", reason: "Retaliation for a deposit claim", created_at: at(-4, 9), context_ref: "PM-R2201", status: "pending" },
  { id: "rr-004", author: "Blessing A.", subject: "Mama Eka's Kitchen", rating: 1, body: "Rude staff, cold food.", reports: 1, reported_by: "Bassey Effiong", reason: "Abusive language in a review", created_at: at(-6, 16), context_ref: "—", status: "pending" },
];

export const DISPUTES: DisputeCase[] = Array.from({ length: 7 }, (_, index) => {
  const c = city(index);
  return {
    id: `rc-${String(2201 + index)}`,
    reference: `RC-${2201 + index}`,
    subject: ["Item not as described", "Work incomplete", "No-show", "Deposit claim refused", "Late return damage"][index % 5]!,
    amount_kobo: rng.int(20, 180) * 100_000,
    customer_name: name(index),
    provider_name: name(index + 6),
    city: c,
    status: (["open", "awaiting_evidence", "decision_due", "decided", "appealed"] as const)[index % 5]!,
    opened_at: at(-(index + 1) * 2, 9),
    sla_due_at: at(2 - index, 17),
    assigned_to: index % 3 === 0 ? null : `st-${7}`,
    customer_statement:
      "I paid for the full job and the wiring is still failing two days later. I have photos of the socket and a video of the breaker tripping.",
    provider_statement:
      "I fixed the fault I was called for. The new fault is on a different circuit and I offered to return for the cost of materials only.",
    evidence: [
      { id: `ev-${index}-1`, label: "Socket photo", kind: "photo" as const, url: `/images/covers/plate-0${(index % 8) + 1}.svg` },
      { id: `ev-${index}-2`, label: "Receipt", kind: "receipt" as const, url: null },
      { id: `ev-${index}-3`, label: "Chat with the pro", kind: "message" as const, url: null },
    ],
    messages_access_reason: null,
    messages: [
      { at: at(-4, 10), from: "Ada Bassey", body: "The socket is sparking again. Can you come back today?" },
      { at: at(-4, 11), from: "Emeka Nwosu", body: "That is a different circuit. I can come Saturday." },
      { at: at(-3, 8), from: "Ada Bassey", body: "Saturday is too late. I want a refund." },
    ],
    decision: index === 3 ? { outcome: "Partial refund", note: "Half the labour cost returned; the materials stayed with the customer.", amount_kobo: 220_000, at: at(-1, 15) } : null,
    appeal: index === 4 ? { at: at(-1, 9), body: "I disagree — the photos predate my visit." } : null,
  };
});

export const FRAUD_REPORTS: FraudReport[] = [
  { id: "fr-001", kind: "fraud", subject: "Fake payment screenshot", reporter: "Zainab Fabrics", detail: "Buyer sent a doctored transfer receipt for ₦46,000.", city: "calabar", created_at: at(-1, 12), status: "new", linked_user: "usr-030" },
  { id: "fr-002", kind: "impersonation", subject: "Copy of a verified pro's profile", reporter: "Emeka Nwosu", detail: "A new account uses his photos and a similar name.", city: "calabar", created_at: at(-2, 8), status: "new", linked_user: "usr-012" },
  { id: "fr-003", kind: "spam", subject: "Bulk WhatsApp links in listings", reporter: "Automated scan", detail: "12 listings contain the same link.", city: "uyo", created_at: at(-3, 14), status: "investigating", linked_user: "usr-018" },
  { id: "fr-004", kind: "abuse", subject: "Abusive chat messages", reporter: "Grace Etim", detail: "Provider used threatening language after a decline.", city: "uyo", created_at: at(-5, 19), status: "new", linked_user: "usr-007" },
];

export const SUPPORT_TICKETS: SupportTicket[] = Array.from({ length: 9 }, (_, index) => {
  const c = city(index);
  const created = at(-(index % 3), 9 + (index % 5));
  return {
    id: `tk-${String(index + 1).padStart(3, "0")}`,
    reference: `SUP-${1200 + index}`,
    subject: ["Cannot complete payment", "Professional did not arrive", "Refund has not landed", "Verification stuck", "Order marked delivered wrongly"][index % 5]!,
    requester: name(index + 1),
    channel: (["in_app", "whatsapp", "email", "phone"] as const)[index % 4]!,
    city: c,
    priority: (["urgent", "high", "normal"] as const)[index % 3]!,
    status: (["new", "open", "waiting_on_customer", "resolved"] as const)[index % 4]!,
    created_at: created,
    sla_due_at: daysFrom(created, 0, 4),
    assigned_to: index % 3 === 0 ? null : "st-3",
    messages: [
      { id: `m-${index}-1`, at: created, from: "customer" as const, body: "Hello, I need help with this. I have been waiting since yesterday.", internal: false },
      { id: `m-${index}-2`, at: daysFrom(created, 0, 1), from: "system" as const, body: "Ticket created. SLA 4 hours.", internal: false },
    ],
    canned_replies: [
      { id: "cr-1", title: "Refund timeline", body: "Refunds reach your bank in 3–5 working days after approval. If it has been longer, reply here and I will trace it." },
      { id: "cr-2", title: "No-show", body: "I am sorry the professional did not arrive. I have opened a case and you will not be charged for the visit." },
      { id: "cr-3", title: "Verification delay", body: "Your documents are in the queue. Most checks finish within 24 hours." },
    ],
  } as SupportTicket;
});

/* --------------------------------------------------------------- catalog */

export const ADMIN_PLACES: AdminPlace[] = Array.from({ length: 18 }, (_, index) => ({
  id: `pl-${String(index + 1).padStart(3, "0")}`,
  name: ["Mama Eka's Kitchen", "Marina View Studio", "Uyo Suya Spot", "Bogobiri Lounge", "Calabar Pharmacy", "Ewet Gym"][index % 6]!,
  slug: `${["mama-ekas-kitchen", "marina-view-studio", "uyo-suya-spot", "bogobiri-lounge", "calabar-pharmacy", "ewet-gym"][index % 6]}-${index}`,
  city: city(index),
  category: ["restaurant", "hotel", "restaurant", "lounge", "pharmacy", "gym"][index % 6]!,
  area: areaFor(index, city(index)),
  verified: index % 3 === 0,
  claimed: index % 4 === 0,
  status: index === 7 ? "hidden" : "live",
}));

export const ADMIN_CATEGORIES: AdminCategory[] = [
  { id: "cat-1", name: "Plumbing", section: "services", icon: "wrench", order: 0, active: true, listings: 34 },
  { id: "cat-2", name: "Electrical", section: "services", icon: "zap", order: 1, active: true, listings: 41 },
  { id: "cat-3", name: "Tailoring", section: "services", icon: "scissors", order: 2, active: true, listings: 28 },
  { id: "cat-4", name: "Photography", section: "services", icon: "camera", order: 3, active: true, listings: 19 },
  { id: "cat-5", name: "Fabric", section: "marketplace", icon: "shirt", order: 0, active: true, listings: 52 },
  { id: "cat-6", name: "Phones", section: "marketplace", icon: "smartphone", order: 1, active: true, listings: 87 },
  { id: "cat-7", name: "Furniture", section: "marketplace", icon: "armchair", order: 2, active: false, listings: 12 },
  { id: "cat-8", name: "Halls", section: "spaces", icon: "building", order: 0, active: true, listings: 9 },
  { id: "cat-9", name: "Shortlets", section: "spaces", icon: "bed", order: 1, active: true, listings: 16 },
  { id: "cat-10", name: "Restaurants", section: "places", icon: "utensils", order: 0, active: true, listings: 63 },
  { id: "cat-11", name: "Pharmacies", section: "places", icon: "cross", order: 1, active: true, listings: 21 },
];

export const ADMIN_CITIES: AdminCityRecord[] = [
  {
    id: "city-1",
    slug: "calabar",
    name: "Calabar",
    state: "Cross River",
    active: true,
    areas: AREAS_CALABAR.map((area, index) => ({ id: `ar-c${index}`, name: area, slug: area.toLowerCase().replace(/\s+/g, "-"), listings: 40 + index * 11 })),
  },
  {
    id: "city-2",
    slug: "uyo",
    name: "Uyo",
    state: "Akwa Ibom",
    active: true,
    areas: AREAS_UYO.map((area, index) => ({ id: `ar-u${index}`, name: area, slug: area.toLowerCase().replace(/\s+/g, "-"), listings: 28 + index * 9 })),
  },
];

export const ADMIN_PLANS: AdminPlan[] = [
  { id: "plan-free", name: "Free", price_kobo: 0, cadence: "forever", limits: { quotes_per_month: 5, products: 10, spaces: 1 }, active: true, subscribers: 812 },
  { id: "plan-basic", name: "Basic", price_kobo: 300_000, cadence: "month", limits: { quotes_per_month: null, products: 50, spaces: 3 }, active: true, subscribers: 148 },
  { id: "plan-pro", name: "Pro", price_kobo: 750_000, cadence: "month", limits: { quotes_per_month: null, products: null, spaces: null }, active: true, subscribers: 39 },
];

/* -------------------------------------------------------------- integrity */

export const INTEGRITY_EVENTS: IntegrityEvent[] = Array.from({ length: 12 }, (_, index) => ({
  id: `ie-${String(index + 1).padStart(3, "0")}`,
  user_id: `usr-${String(index + 1).padStart(3, "0")}`,
  user_name: name(index),
  delta: [4, -6, 2, -12, 8, 3][index % 6]!,
  reason: ["Job completed on time", "Late cancellation", "Reply rate improved", "Chargeback upheld", "5-star review streak", "Onboarding bonus"][index % 6]!,
  decision_ref: `RC-${2201 + (index % 6)}`,
  at: at(-(index % 20), 11),
  by: "Edidiong Udo",
}));

/* ------------------------------------------------------------- promotions */

export const PROMOTIONS: PromotionSubmission[] = [
  { id: "pr-001", title: "Christmas agbada 10%", store_name: "Zainab Fabrics", city: "calabar", discount_percent: 10, starts_at: at(4, 8), ends_at: at(20, 20), status: "pending", note: "Seasonal, ends before New Year." },
  { id: "pr-002", title: "Lunch special 15%", store_name: "Mama Eka's Kitchen", city: "calabar", discount_percent: 15, starts_at: at(0, 10), ends_at: at(6, 16), status: "pending", note: "Weekday lunch only." },
  { id: "pr-003", title: "Generator weekend rate", store_name: "Iboro Rentals", city: "uyo", discount_percent: 20, starts_at: at(2, 8), ends_at: at(9, 18), status: "pending", note: "Two-day minimum." },
];

export const COMMUNITY_POSTS: CommunityPost[] = [
  { id: "cp-001", author: "Grace Etim", city: "calabar", kind: "post", body: "Anyone know a reliable electrician in State Housing? My socket keeps tripping.", reports: 0, created_at: at(-1, 10), status: "visible" },
  { id: "cp-002", author: "Aniekan Etuk", city: "uyo", kind: "status", body: "Selling my old generator, DM me. 0807 654 3210 — cheapest in Uyo.", reports: 4, created_at: at(-1, 16), status: "visible" },
  { id: "cp-003", author: "Chidi Ojo", city: "calabar", kind: "status", body: "This tailor is a scammer, do not use him. He took my money.", reports: 2, created_at: at(-2, 9), status: "hidden" },
];

export const AGENTS: AgentRecord[] = [
  { id: "ag-001", name: "Ini Asuquo", city: "calabar", kind: "agent", area: "Marian", referrals: 34, earnings_kobo: 1_700_000, active: true, onboarded_at: at(-180, 10) },
  { id: "ag-002", name: "Uduak Okon", city: "uyo", kind: "ambassador", area: "Itam", referrals: 61, earnings_kobo: 3_050_000, active: true, onboarded_at: at(-240, 10) },
  { id: "ag-003", name: "Ekemini Udo", city: "calabar", kind: "agent", area: "Etta Agbor", referrals: 12, earnings_kobo: 600_000, active: false, onboarded_at: at(-90, 10) },
];

export const FEATURE_FLAGS: FeatureFlag[] = [
  { id: "ff-1", key: "instant_book_spaces", description: "Guests can book a space without approval.", enabled: true, rollout_percent: 100, cities: ["calabar", "uyo"], updated_at: at(-4, 10), updated_by: "Tunde Ogun" },
  { id: "ff-2", key: "pay_data_plans", description: "Buy data bundles inside Proximart Pay.", enabled: true, rollout_percent: 50, cities: ["calabar"], updated_at: at(-9, 15), updated_by: "Amaka Obi" },
  { id: "ff-3", key: "pro_packages", description: "Service packages on professional profiles.", enabled: false, rollout_percent: 0, cities: [], updated_at: at(-20, 9), updated_by: "Tunde Ogun" },
  { id: "ff-4", key: "light_status", description: "24-hour light status posts.", enabled: true, rollout_percent: 25, cities: ["uyo"], updated_at: at(-2, 11), updated_by: "Amaka Obi" },
  { id: "ff-5", key: "ai_descriptions", description: "Draft product descriptions with AI.", enabled: false, rollout_percent: 0, cities: [], updated_at: at(-30, 9), updated_by: "Tunde Ogun" },
];

export const FREE_TIER: FreeTierMetric[] = [
  { key: "db", label: "Database size", used: 412, limit: 500, unit: "MB", cost_note: "Supabase Free: 500 MB" },
  { key: "storage", label: "File storage", used: 3.4, limit: 5, unit: "GB", cost_note: "Supabase Free: 5 GB" },
  { key: "egress", label: "Egress", used: 42, limit: 50, unit: "GB", cost_note: "Supabase Free: 50 GB" },
  { key: "functions", label: "Edge function calls", used: 320_000, limit: 500_000, unit: "calls", cost_note: "Supabase Free: 500k" },
  { key: "cloudflare", label: "Cloudflare requests", used: 720_000, limit: 1_000_000, unit: "requests", cost_note: "Free plan, per day" },
  { key: "sms", label: "SMS spend", used: 18_400, limit: 25_000, unit: "₦", cost_note: "Termii, this month" },
  { key: "ai", label: "AI spend", used: 7_600, limit: 20_000, unit: "₦", cost_note: "Description drafts, this month" },
];

/* ----------------------------------------------------------------- audit */

const AUDIT_ACTIONS = [
  { action: "user.suspend", record: "user", reason: "Chargeback investigation" },
  { action: "verification.approve", record: "verification_case", reason: "Documents matched the profile" },
  { action: "listing.remove", record: "listing", reason: "Counterfeit goods reported" },
  { action: "refund.approve", record: "refund_request", reason: "Duplicate charge confirmed by Paystack" },
  { action: "dispute.decide", record: "dispute", reason: "Evidence favoured the customer" },
  { action: "flag.update", record: "feature_flag", reason: "Rollout paused after errors" },
  { action: "document.view", record: "verification_case", reason: "Reviewing the uploaded NIN slip" },
];

export const AUDIT_LOG: AuditEntry[] = Array.from({ length: 40 }, (_, index) => {
  const entry = AUDIT_ACTIONS[index % AUDIT_ACTIONS.length]!;
  const staff = STAFF[index % 8]!;
  return {
    id: `au-${String(index + 1).padStart(3, "0")}`,
    at: at(-Math.floor(index / 4), 9 + (index % 8)),
    actor: staff.name,
    role: staff.role,
    action: entry.action,
    record_type: entry.record,
    record_label: entry.record === "user" ? `${name(index)} · usr-${String(index + 1).padStart(3, "0")}` : `${entry.record}-${1000 + index}`,
    reason: entry.reason,
    ip: `102.89.${20 + (index % 40)}.${10 + (index % 90)}`,
    before: { status: "active" },
    after: { status: entry.action.includes("suspend") ? "suspended" : "updated" },
  };
});

/* -------------------------------------------------------------------- KPIs */

/**
 * Every number below is counted from the fixture rows above.
 *
 * The earlier version of this file promised that in a comment and then returned
 * hardcoded city splits, a fixed `open_requests: 23` (no service-request
 * fixture exists at all) and random trend lines. A dashboard that disagrees
 * with the tables behind it is worse than no dashboard, so the point values
 * here are the only source: a window selects rows, a window labels a number.
 */

const DAY_MS = 86_400_000;
const NOW_MS = new Date(DEMO_NOW).getTime();

type Point = { at: string; value: number };

const rangeWindow = (range: AdminRange) => {
  const meta = ADMIN_RANGES.find((entry) => entry.value === range) ?? ADMIN_RANGES[1]!;
  const start = NOW_MS - meta.days * DAY_MS;
  return { days: meta.days, start, end: NOW_MS, previousStart: start - meta.days * DAY_MS };
};

const sumBetween = (points: Point[], start: number, end: number) =>
  points.reduce((sum, point) => {
    const time = Date.parse(point.at);
    return time >= start && time < end ? sum + point.value : sum;
  }, 0);

const countPoints = (timestamps: string[]): Point[] => timestamps.map((at) => ({ at, value: 1 }));

/** Flow metrics are counted per day; stock metrics are cumulative to that day. */
function seriesOf(points: Point[], window: { start: number; days: number }, mode: "stock" | "flow") {
  return Array.from({ length: window.days }, (_, index) => {
    const dayStart = window.start + index * DAY_MS;
    const dayEnd = dayStart + DAY_MS;
    return {
      date: new Date(dayStart).toISOString().slice(0, 10),
      value:
        mode === "flow"
          ? sumBetween(points, dayStart, dayEnd)
          : sumBetween(points, 0, dayEnd),
    };
  });
}

const percentChange = (current: number, previous: number) =>
  previous === 0 ? (current === 0 ? 0 : 100) : Math.round(((current - previous) / previous) * 1000) / 10;

const citySplit = (rows: { city: AdminCity }[], value: (row: { city: AdminCity }) => number = () => 1): Record<AdminCity, number> => ({
  calabar: rows.filter((row) => row.city === "calabar").reduce((sum, row) => sum + value(row), 0),
  uyo: rows.filter((row) => row.city === "uyo").reduce((sum, row) => sum + value(row), 0),
});

type KpiInput = {
  key: string;
  label: string;
  format: "number" | "kobo" | "percent";
  range: string;
  total: number;
  points: Point[];
  city: Record<AdminCity, number>;
  mode: "stock" | "flow";
  /** Comparable value for the previous window; omitted for right-now counts. */
  previous?: number;
  /** Percentages are already percent — do not add their deltas twice. */
  deltaBase?: number;
  /** Tiles with their own range ("Today") keep a trend of that length. */
  trendDays?: number;
};

type Window = ReturnType<typeof rangeWindow>;

const buildKpi = (input: KpiInput, window: Window): AdminKpi => ({
  key: input.key,
  label: input.label,
  format: input.format,
  range: input.range,
  total: input.total,
  by_city: input.city,
  trend: seriesOf(
    input.points,
    input.trendDays ? { days: input.trendDays, start: window.end - input.trendDays * DAY_MS } : window,
    input.mode,
  ),
  delta_pct: input.previous === undefined ? 0 : percentChange(input.total, input.previous),
});

export function buildKpis(range: AdminRange = "30d"): AdminKpi[] {
  const window = rangeWindow(range);
  const days = window.days;
  const rangeLabel = `Last ${days} days`;

  const users = USERS;
  const phoneVerified = users.filter((user) => user.phone_verified);
  const providers = users.filter((user) => user.roles.length > 1);
  const activeProviders = providers.filter((user) => user.status === "active");
  const todayIso = DEMO_NOW.slice(0, 10);
  const newToday = users.filter((user) => user.joined_at.slice(0, 10) === todayIso);
  const weekStart = NOW_MS - 7 * DAY_MS;
  const newWeek = users.filter((user) => Date.parse(user.joined_at) >= weekStart && Date.parse(user.joined_at) < NOW_MS);

  const attempts = PAYMENTS.filter((payment) => {
    const time = Date.parse(payment.created_at);
    return time >= window.start && time < window.end;
  });
  const settled = attempts.filter((payment) => payment.status === "success" || payment.status === "refunded");
  const payVolume = settled.reduce((sum, payment) => sum + payment.amount_kobo, 0);
  const previousVolume = sumBetween(
    settled.map((payment) => ({ at: payment.created_at, value: payment.amount_kobo })),
    window.previousStart,
    window.start,
  );
  const successRate = attempts.length === 0 ? 0 : Math.round((settled.length / attempts.length) * 1000) / 10;

  const openDisputes = DISPUTES.filter((dispute) => dispute.status !== "decided");
  const pendingVerifications = VERIFICATION_CASES.filter((item) => item.status === "pending");
  const reportedListings = LISTINGS.filter((listing) => listing.reports > 0 && listing.status !== "removed");
  const openTickets = SUPPORT_TICKETS.filter((ticket) => ticket.status !== "resolved");

  const inWindow = (timestamps: string[]) =>
    timestamps.filter((iso) => {
      const time = Date.parse(iso);
      return time >= window.start && time < window.end;
    });

  const stock = (total: number, created: number): number => total - created;

  const growth = (rows: { joined_at: string }[], total: number) => {
    const created = inWindow(rows.map((row) => row.joined_at)).length;
    return percentChange(total, Math.max(0, stock(total, created)));
  };

  const newTodayPoints = countPoints(newToday.map((user) => user.joined_at));
  const newWeekPoints = countPoints(newWeek.map((user) => user.joined_at));

  return [
    {
      key: "users",
      label: "Users",
      format: "number",
      range: "All time",
      total: users.length,
      by_city: citySplit(users),
      trend: seriesOf(countPoints(users.map((user) => user.joined_at)), window, "stock"),
      delta_pct: growth(users, users.length),
    },
    {
      key: "phone_verified",
      label: "Phone-verified users",
      format: "number",
      range: "All time",
      total: phoneVerified.length,
      by_city: citySplit(phoneVerified),
      trend: seriesOf(countPoints(phoneVerified.map((user) => user.joined_at)), window, "stock"),
      delta_pct: growth(phoneVerified, phoneVerified.length),
    },
    {
      key: "providers",
      label: "Active providers",
      format: "number",
      range: "Right now",
      total: activeProviders.length,
      by_city: citySplit(activeProviders),
      trend: seriesOf(countPoints(activeProviders.map((user) => user.joined_at)), window, "stock"),
      delta_pct: growth(activeProviders, activeProviders.length),
    },
    buildKpi({
      key: "new_today",
      label: "New registrations",
      format: "number",
      range: "Today",
      total: newToday.length,
      points: newTodayPoints,
      city: citySplit(newToday),
      mode: "flow",
      trendDays: 1,
      previous: users.filter((user) => user.joined_at.slice(0, 10) === daysFrom(DEMO_NOW, -1).slice(0, 10)).length,
    }, window),
    buildKpi({
      key: "new_week",
      label: "New registrations",
      format: "number",
      range: "Last 7 days",
      total: newWeek.length,
      points: newWeekPoints,
      city: citySplit(newWeek),
      mode: "flow",
      trendDays: 7,
      previous: users.filter((user) => {
        const time = Date.parse(user.joined_at);
        return time >= weekStart - 7 * DAY_MS && time < weekStart;
      }).length,
    }, window),
    buildKpi({
      key: "pay_volume",
      label: "Pay volume",
      format: "kobo",
      range: rangeLabel,
      total: payVolume,
      points: settled.map((payment) => ({ at: payment.created_at, value: payment.amount_kobo })),
      city: citySplit(settled, (payment) => (payment as AdminPayment).amount_kobo),
      mode: "flow",
      previous: previousVolume,
    }, window),
    buildKpi({
      key: "pay_count",
      label: "Pay attempts",
      format: "number",
      range: rangeLabel,
      total: attempts.length,
      points: countPoints(attempts.map((payment) => payment.created_at)),
      city: citySplit(attempts),
      mode: "flow",
      previous: PAYMENTS.filter((payment) => {
        const time = Date.parse(payment.created_at);
        return time >= window.previousStart && time < window.start;
      }).length,
    }, window),
    buildKpi({
      key: "pay_success",
      label: "Payment success rate",
      format: "percent",
      range: rangeLabel,
      total: successRate,
      points: countPoints(settled.map((payment) => payment.created_at)),
      city: {
        calabar: (() => {
          const rows = attempts.filter((payment) => payment.city === "calabar");
          const ok = rows.filter((payment) => payment.status === "success" || payment.status === "refunded");
          return rows.length === 0 ? 0 : Math.round((ok.length / rows.length) * 1000) / 10;
        })(),
        uyo: (() => {
          const rows = attempts.filter((payment) => payment.city === "uyo");
          const ok = rows.filter((payment) => payment.status === "success" || payment.status === "refunded");
          return rows.length === 0 ? 0 : Math.round((ok.length / rows.length) * 1000) / 10;
        })(),
      },
      mode: "flow",
    }, window),
    {
      key: "open_disputes",
      label: "Open disputes",
      format: "number",
      range: "Right now",
      total: openDisputes.length,
      by_city: citySplit(openDisputes),
      trend: seriesOf(countPoints(openDisputes.map((dispute) => dispute.opened_at)), window, "stock"),
      delta_pct: percentChange(
        openDisputes.length,
        stock(openDisputes.length, inWindow(openDisputes.map((dispute) => dispute.opened_at)).length),
      ),
    },
    {
      key: "pending_verifications",
      label: "Pending verifications",
      format: "number",
      range: "Right now",
      total: pendingVerifications.length,
      by_city: citySplit(pendingVerifications),
      trend: seriesOf(countPoints(pendingVerifications.map((item) => item.submitted_at)), window, "stock"),
      delta_pct: percentChange(
        pendingVerifications.length,
        stock(
          pendingVerifications.length,
          inWindow(pendingVerifications.map((item) => item.submitted_at)).length,
        ),
      ),
    },
    {
      key: "reported_listings",
      label: "Reported listings",
      format: "number",
      range: "Right now",
      total: reportedListings.length,
      by_city: citySplit(reportedListings),
      trend: seriesOf(countPoints(reportedListings.map((listing) => listing.created_at)), window, "stock"),
      delta_pct: 0,
    },
    {
      key: "open_tickets",
      label: "Open support tickets",
      format: "number",
      range: "Right now",
      total: openTickets.length,
      by_city: citySplit(openTickets),
      trend: seriesOf(countPoints(openTickets.map((ticket) => ticket.created_at)), window, "stock"),
      delta_pct: 0,
    },
  ];
}

/** Hours between an ISO timestamp and the demo clock, floored at zero. */
const ageHours = (iso: string) => Math.max(0, Math.round((NOW_MS - Date.parse(iso)) / 3_600_000));

/**
 * The attention list, counted rather than written.
 *
 * Each item appears only when its fixture actually has rows, so an empty queue
 * disappears instead of showing a decorative "3 waiting".
 */
export function buildAttention(): AttentionItem[] {
  const items: AttentionItem[] = [];

  const pending = VERIFICATION_CASES.filter((item) => item.status === "pending");
  if (pending.length > 0) {
    const oldest = pending.reduce((min, item) => (item.submitted_at < min ? item.submitted_at : min), pending[0]!.submitted_at);
    items.push({
      id: "att-verification",
      kind: "verification",
      title: `${pending.length} verification${pending.length === 1 ? "" : "s"} waiting`,
      detail: `Oldest submitted ${ageHours(oldest)}h ago`,
      href: "/admin/verification",
      city: null,
      priority: ageHours(oldest) >= 24 ? "high" : "medium",
      age_hours: ageHours(oldest),
    });
  }

  const overdue = DISPUTES.filter((dispute) => dispute.status !== "decided" && Date.parse(dispute.sla_due_at) < NOW_MS);
  if (overdue.length > 0) {
    items.push({
      id: "att-disputes",
      kind: "dispute",
      title: `${overdue.length} dispute${overdue.length === 1 ? "" : "s"} past SLA`,
      detail: "The 48-hour promise has lapsed — decide or extend with a reason",
      href: "/admin/disputes",
      city: null,
      priority: "high",
      age_hours: Math.max(...overdue.map((dispute) => ageHours(dispute.opened_at))),
    });
  }

  const refunds = REFUND_REQUESTS.filter((request) => request.status === "pending");
  if (refunds.length > 0) {
    items.push({
      id: "att-refunds",
      kind: "refund",
      title: `${refunds.length} refund${refunds.length === 1 ? "" : "s"} awaiting a decision`,
      detail: "Money is held until finance or an admin approves",
      href: "/admin/payments",
      city: null,
      priority: "high",
      age_hours: Math.max(...refunds.map((request) => ageHours(request.requested_at))),
    });
  }

  const stuck = PAY_TRANSACTIONS.filter((transaction) => transaction.status === "stuck");
  if (stuck.length > 0) {
    items.push({
      id: "att-stuck",
      kind: "stuck_purchase",
      title: `${stuck.length} stuck Pay purchase${stuck.length === 1 ? "" : "s"}`,
      detail: "Customer paid, product not delivered — reverse or retry",
      href: "/admin/pay",
      city: null,
      priority: "medium",
      age_hours: Math.max(...stuck.map((transaction) => ageHours(transaction.created_at))),
    });
  }

  const reported = LISTINGS.filter((listing) => listing.reports > 0 && listing.status !== "removed");
  if (reported.length > 0) {
    items.push({
      id: "att-listings",
      kind: "reported_listing",
      title: `${reported.length} listing${reported.length === 1 ? "" : "s"} with open reports`,
      detail: "Review before the next buyer sees them",
      href: "/admin/catalog",
      city: null,
      priority: "medium",
      age_hours: Math.max(...reported.map((listing) => ageHours(listing.created_at))),
    });
  }

  const breaching = SUPPORT_TICKETS.filter((ticket) => ticket.status !== "resolved" && Date.parse(ticket.sla_due_at) < NOW_MS);
  if (breaching.length > 0) {
    items.push({
      id: "att-tickets",
      kind: "ticket",
      title: `${breaching.length} ticket${breaching.length === 1 ? "" : "s"} past the 4-hour SLA`,
      detail: "Support replies are timed from ticket creation",
      href: "/admin/support",
      city: null,
      priority: "high",
      age_hours: Math.max(...breaching.map((ticket) => ageHours(ticket.created_at))),
    });
  }

  const claims = BUSINESS_CLAIMS.filter((claim) => claim.status === "pending" || claim.status === "needs_call");
  if (claims.length > 0) {
    items.push({
      id: "att-claims",
      kind: "claim",
      title: `${claims.length} business claim${claims.length === 1 ? "" : "s"} to check`,
      detail: "A call confirms the owner before the place changes hands",
      href: "/admin/claims",
      city: null,
      priority: claims.some((claim) => claim.status === "needs_call") ? "medium" : "low",
      age_hours: Math.max(...claims.map((claim) => ageHours(claim.submitted_at))),
    });
  }

  const order: Record<AttentionItem["priority"], number> = { high: 0, medium: 1, low: 2 };
  return items.sort((a, b) => order[a.priority] - order[b.priority] || b.age_hours - a.age_hours);
}

/** One call, one consistent set of numbers for the dashboard page. */
export function buildDashboard(range: AdminRange = "30d"): AdminDashboard {
  const bookings = TRANSACTIONS.filter((transaction) => transaction.kind === "booking" || transaction.kind === "space");
  const orders = TRANSACTIONS.filter((transaction) => transaction.kind === "order");

  const group = (rows: AdminTransaction[]) =>
    Array.from(new Set(rows.map((row) => row.status))).map((status) => ({
      status,
      count: rows.filter((row) => row.status === status).length,
    }));

  const providers = USERS.filter((user) => user.roles.length > 1);
  const window = rangeWindow(range);
  const settled = PAYMENTS.filter(
    (payment) =>
      (payment.status === "success" || payment.status === "refunded") &&
      Date.parse(payment.created_at) >= window.start &&
      Date.parse(payment.created_at) < window.end,
  );

  return {
    range,
    kpis: buildKpis(range),
    attention: buildAttention(),
    bookings_by_status: group(bookings),
    orders_by_status: group(orders),
    city_split: (["calabar", "uyo"] as AdminCity[]).map((city) => ({
      city,
      users: USERS.filter((user) => user.city === city).length,
      providers: providers.filter((user) => user.city === city).length,
      gmv_kobo: settled.filter((payment) => payment.city === city).reduce((sum, payment) => sum + payment.amount_kobo, 0),
    })),
  };
}

import {
  PROFESSIONAL_CATEGORY_LABELS,
  STORE_CATEGORY_LABELS,
  type ActiveItem,
  type Address,
  type Booking,
  type BookingDetail,
  type Dispute,
  type Message,
  type OrderDetail,
  type PointsEntry,
  type PointsSummary,
  type QuoteComparison,
  type Referral,
  type RequestDetail,
  type RequestDraft,
  type SavedSearch,
  type SearchCounts,
  type SearchSuggestion,
  type ServiceRequest,
  type Ticket,
} from "@proximart/shared";
import type { CustomerRepo, DisputesRepo, SearchRepo } from "../types";
import { DEMO_NOW, daysFrom } from "./random";
import {
  AREAS,
  BOOKINGS,
  CONVERSATIONS,
  DEMO_USER_IDS,
  MESSAGES,
  NOTIFICATIONS,
  ORDERS,
  PLACES,
  PRODUCTS,
  PROFESSIONALS,
  QUOTES,
  REVIEWS,
  RENTALS,
  SERVICE_REQUESTS,
  SPACES,
  STORES,
  USED_ITEMS,
} from "./seed";
import { simulate } from "./utils";

/**
 * The signed-in customer's own state.
 *
 * Mutations land in localStorage so a reload keeps them; reads start from the
 * seeds and fold the mutations on top. That is exactly the shape the Supabase
 * version will have (rows + user-owned writes), which keeps the swap honest.
 */

const KEY = "proximart.customer.v1";
const NOW = DEMO_NOW;

type StoredMessage = Message & { conversation_id: string };

type CustomerState = {
  addresses: Address[];
  /** Requests created in this browser, newest first. */
  requests: ServiceRequest[];
  /** quote id → accepted | declined */
  quoteStatus: Record<string, "accepted" | "declined">;
  declineReasons: Record<string, string>;
  /** bookings created by accepting a quote. */
  bookings: Booking[];
  /** booking id → decision */
  decisions: Record<string, "complete" | "correction" | "problem">;
  /** booking id → true once a review exists. */
  reviewed: Record<string, boolean>;
  /** order id → receipt confirmed. */
  receiptsConfirmed: Record<string, boolean>;
  disputes: Dispute[];
  tickets: Ticket[];
  savedSearches: SavedSearch[];
  recentlyViewed: { kind: string; id: string; label: string; href: string; at: string }[];
  follows: string[];
  pointsLedger: PointsEntry[];
  sentMessages: StoredMessage[];
  readConversations: string[];
  reports: { conversationId: string; reason: string; at: string }[];
  blocked: string[];
  prefs: {
    channels: { push: boolean; sms: boolean; email: boolean; whatsapp: boolean };
    categories: Record<string, boolean>;
    quiet_hours: { enabled: boolean; from: string; to: string };
  } | null;
  deletedAt: string | null;
};

const DEFAULTS: CustomerState = {
  addresses: [],
  requests: [],
  quoteStatus: {},
  declineReasons: {},
  bookings: [],
  decisions: {},
  reviewed: {},
  receiptsConfirmed: {},
  disputes: [],
  tickets: [],
  savedSearches: [],
  recentlyViewed: [],
  follows: [],
  pointsLedger: [],
  sentMessages: [],
  readConversations: [],
  reports: [],
  blocked: [],
  prefs: null,
  deletedAt: null,
};

const isBrowser = () => typeof window !== "undefined";

function readState(): CustomerState {
  if (!isBrowser()) return { ...DEFAULTS };
  try {
    const raw = window.localStorage.getItem(KEY);
    if (!raw) return { ...DEFAULTS };
    return { ...DEFAULTS, ...(JSON.parse(raw) as Partial<CustomerState>) };
  } catch {
    return { ...DEFAULTS };
  }
}

function writeState(next: CustomerState): void {
  if (!isBrowser()) return;
  try {
    window.localStorage.setItem(KEY, JSON.stringify(next));
  } catch {
    // Storage full or blocked. The in-memory read still serves this document.
  }
}

function update(mutate: (state: CustomerState) => CustomerState): CustomerState {
  const next = mutate(readState());
  writeState(next);
  return next;
}

/** Ids for things created here. Prefix keeps them recognisable in logs. */
let counter = 0;
function newId(prefix: string): string {
  counter += 1;
  return `${prefix}-${Date.now().toString(36)}-${counter}`;
}

function hoursAgo(hours: number): string {
  return new Date(new Date(NOW).getTime() - hours * 3_600_000).toISOString();
}

/* -------------------------------------------------------------------------- */
/* Addresses                                                                  */
/* -------------------------------------------------------------------------- */

const SEED_ADDRESSES: Address[] = [
  {
    id: "addr-home",
    label: "Home",
    line: "12 Marian Road, off Etta Agbor",
    area_slug: "marian",
    area_label: "Marian",
    city_slug: "calabar",
    landmark: "Opposite the Zenith Bank branch",
    is_default: true,
    is_demo: true,
  },
  {
    id: "addr-work",
    label: "Work",
    line: "4 Ndidem Usang Iso Road",
    area_slug: "gra",
    area_label: "State Housing",
    city_slug: "calabar",
    landmark: "Third floor, the blue building",
    is_default: false,
    is_demo: true,
  },
];

const addresses: CustomerRepo["listAddresses"] = async () => {
  const state = readState();
  return simulate(() => (state.addresses.length ? state.addresses : SEED_ADDRESSES));
};

/* -------------------------------------------------------------------------- */
/* Requests, quotes and the booking they become                                */
/* -------------------------------------------------------------------------- */

function quoteComparison(request: ServiceRequest): QuoteComparison[] {
  const state = readState();
  return QUOTES.filter((quote) => quote.request_id === request.id)
    .map((quote, index) => {
      const professional =
        PROFESSIONALS.find((entry) => entry.id === quote.professional_id) ?? PROFESSIONALS[index];
      const status = state.quoteStatus[quote.id] ?? quote.status;
      return {
        quote_id: quote.id,
        professional_id: quote.professional_id,
        professional_name: professional?.display_name ?? quote.professional_name,
        professional_slug: professional?.slug ?? "professional",
        avatar_url: professional?.avatar_url ?? "",
        rating: professional?.rating ?? 4.6,
        review_count: professional?.review_count ?? 0,
        integrity_score: professional?.integrity_score ?? 70,
        jobs_completed: professional?.jobs_completed ?? 0,
        amount_kobo: quote.amount_kobo,
        breakdown: [
          { label: "Labour", amount_kobo: Math.round(quote.amount_kobo * 0.7) },
          { label: "Materials", amount_kobo: Math.round(quote.amount_kobo * 0.3) },
        ],
        materials_included: index % 2 === 0,
        correction_days: [7, 14, 3][index % 3] ?? 7,
        arrives_within: ["Today, within 2 hours", "Tomorrow morning", "Within 3 days"][index % 3] ?? "Today",
        message: quote.message,
        valid_until: quote.valid_until,
        status: status === "accepted" || status === "declined" ? status : "sent",
      } satisfies QuoteComparison;
    })
    .sort((a, b) => a.amount_kobo - b.amount_kobo);
}

function requestDetail(request: ServiceRequest): RequestDetail {
  const area = AREAS.find((entry) => entry.id === request.area_id);
  return {
    ...request,
    area_label: area?.name ?? "Calabar",
    city_label: "Calabar",
    photos: [],
    window_label: "Today, 9am – 12pm",
    quotes: QUOTES.filter((quote) => quote.request_id === request.id),
  };
}

function allRequests(): ServiceRequest[] {
  const state = readState();
  return [...state.requests, ...SERVICE_REQUESTS];
}

/* -------------------------------------------------------------------------- */
/* Bookings                                                                   */
/* -------------------------------------------------------------------------- */

const STAGES = [
  { stage: "confirmed", hours: 26 },
  { stage: "on_the_way", hours: 2.5 },
  { stage: "arrived", hours: 2 },
  { stage: "work_started", hours: 1.8 },
  { stage: "work_completed", hours: 0.4 },
  { stage: "confirmed_by_customer", hours: 0 },
] as const;

function bookingDetail(booking: Booking): BookingDetail {
  const state = readState();
  const professional = PROFESSIONALS.find((entry) => entry.id === booking.professional_id);
  const decision = state.decisions[booking.id] ?? null;
  const reached = (stage: string) =>
    ["completed", "disputed"].includes(booking.status)
      ? true
      : ["confirmed", "in_progress"].includes(booking.status)
        ? stage !== "work_completed" && stage !== "confirmed_by_customer"
        : stage === "confirmed";

  return {
    ...booking,
    area_label: professional ? areaName(professional.area_id) : "Calabar",
    city_label: "Calabar",
    customer_name: "Ada Bassey",
    customer_phone: "08031234567",
    decision,
    reviewed: Boolean(state.reviewed[booking.id]),
    payment_status: booking.status === "completed" ? "paid" : "authorised",
    quote_breakdown: [
      { label: "Labour", amount_kobo: Math.round(booking.amount_kobo * 0.7) },
      { label: "Materials", amount_kobo: Math.round(booking.amount_kobo * 0.3) },
    ],
    events: STAGES.map((entry) => ({
      stage: entry.stage,
      at: reached(entry.stage) ? hoursAgo(entry.hours) : null,
      note:
        entry.stage === "on_the_way"
          ? "Emeka is on his way. Call him if the gate is locked."
          : entry.stage === "work_completed"
            ? "Work is finished. Check it before you confirm."
            : undefined,
    })),
  };
}

function areaName(areaId: string): string {
  return AREAS.find((area) => area.id === areaId)?.name ?? "Calabar";
}

function allBookings(): Booking[] {
  const state = readState();
  return [...state.bookings, ...BOOKINGS.filter((booking) => booking.customer_id === DEMO_USER_IDS.customer)];
}

/* -------------------------------------------------------------------------- */
/* Home: what is live right now                                               */
/* -------------------------------------------------------------------------- */

const activeItems: CustomerRepo["activeItems"] = async () => {
  const state = readState();
  const items: ActiveItem[] = [];

  const liveBooking = allBookings().find((booking) =>
    ["confirmed", "in_progress", "pending"].includes(booking.status),
  );
  if (liveBooking) {
    items.push({
      id: liveBooking.id,
      kind: "booking",
      title: liveBooking.service_name,
      detail:
        liveBooking.status === "in_progress"
          ? "Emeka is working now — you will confirm when he finishes"
          : "Today, 9:00am – 12:00pm",
      action_label: "Track booking",
      href: `/activity/bookings/${liveBooking.id}`,
      tone: "attention",
    });
  }

  const openRequest = allRequests().find((request) => request.status === "quoted");
  if (openRequest) {
    const comparisons = quoteComparison(openRequest);
    items.push({
      id: openRequest.id,
      kind: "quote",
      title: `${comparisons.length} quotes for ${openRequest.title}`,
      detail: `From ${comparisons[0] ? formatKobo(comparisons[0].amount_kobo) : "—"} · waiting on you`,
      action_label: "Compare quotes",
      href: `/activity/requests/${openRequest.id}`,
      tone: "attention",
    });
  }

  const liveOrder = ORDERS.find((order) =>
    ["paid", "packing", "out_for_delivery"].includes(order.status),
  );
  if (liveOrder) {
    items.push({
      id: liveOrder.id,
      kind: "order",
      title: `${liveOrder.store_name} order`,
      detail:
        liveOrder.status === "out_for_delivery"
          ? "On the way — rider is 12 minutes out"
          : "Being packed now",
      action_label: "Track order",
      href: `/activity/orders/${liveOrder.id}`,
      tone: "neutral",
    });
  }

  const dispute = state.disputes.find((entry) => entry.status !== "resolved");
  if (dispute) {
    items.push({
      id: dispute.id,
      kind: "dispute",
      title: dispute.subject_label,
      detail: "Proximart asked you a question",
      action_label: "Reply",
      href: `/activity/disputes/${dispute.id}`,
      tone: "attention",
    });
  }

  return simulate(() => items);
};

function formatKobo(kobo: number): string {
  return `₦${Math.round(kobo / 100).toLocaleString("en-NG")}`;
}

/* -------------------------------------------------------------------------- */
/* Repositories                                                               */
/* -------------------------------------------------------------------------- */

export const mockCustomerRepo: CustomerRepo = {
  listAddresses: addresses,

  async addAddress(input) {
    return simulate(() =>
      update((state) => ({
        ...state,
        addresses: [
          ...(state.addresses.length ? state.addresses : SEED_ADDRESSES),
          { ...input, id: newId("addr"), is_demo: true },
        ],
      })).addresses,
    );
  },

  async removeAddress(id) {
    return simulate(() =>
      update((state) => {
        const current = state.addresses.length ? state.addresses : SEED_ADDRESSES;
        const next = current.filter((address) => address.id !== id);
        return { ...state, addresses: next.length ? next : [current[0]!] };
      }).addresses,
    );
  },

  activeItems,

  async recentlyViewed() {
    return simulate(() => readState().recentlyViewed.slice(0, 8));
  },

  async recordView(kind, id, label, href) {
    update((state) => ({
      ...state,
      recentlyViewed: [
        { kind, id, label, href, at: new Date().toISOString() },
        ...state.recentlyViewed.filter((entry) => entry.id !== id),
      ].slice(0, 12),
    }));
  },

  async points() {
    const state = readState();
    const entries: PointsEntry[] = [
      ...state.pointsLedger,
      { id: "p1", label: "Booked Emeka for a rewire", points: 120, at: hoursAgo(30) },
      { id: "p2", label: "Left a review", points: 40, at: hoursAgo(28) },
      { id: "p3", label: "Recharged airtime", points: 15, at: hoursAgo(70) },
      { id: "p4", label: "7-day streak", points: 50, at: hoursAgo(90) },
    ];
    const earned = entries.reduce((total, entry) => total + entry.points, 0);
    const summary: PointsSummary = {
      balance: 1_240 + earned,
      lifetime: 3_180 + earned,
      next_tier_at: 5_000,
      tier_label: "Silver",
      streak_days: 4,
      streak_best: 11,
      earned_this_month: 325 + earned,
    };
    return simulate(() => ({ summary, entries: entries.slice(0, 6) }));
  },

  async referral(): Promise<Referral> {
    return simulate(() => ({
      code: "ADA2026",
      invited: 6,
      joined: 4,
      rewarded: 2,
      points_earned: 1_000,
      friends: [
        { id: "f1", name: "Mfon Okon", initials: "MO", status: "rewarded", at: hoursAgo(200) },
        { id: "f2", name: "Blessing Akpan", initials: "BA", status: "first_booking", at: hoursAgo(120) },
        { id: "f3", name: "Tunde Adeyemi", initials: "TA", status: "joined", at: hoursAgo(60) },
        { id: "f4", name: "Grace Ita", initials: "GI", status: "invited", at: hoursAgo(20) },
      ],
    }));
  },

  async tickets() {
    const state = readState();
    return simulate(() => state.tickets);
  },

  async createTicket(input) {
    return simulate(() =>
      update((state) => {
        const ticket: Ticket = {
          id: newId("ticket"),
          reference: `PM-${Math.floor(100000 + Math.random() * 899999)}`,
          subject: input.subject,
          category: input.category,
          status: "open",
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
          messages: [
            { id: newId("msg"), from: "you", body: input.body, at: new Date().toISOString() },
            {
              id: newId("msg"),
              from: "support",
              body: "Thanks for writing in. A person — not a bot — will reply within one working day.",
              at: new Date().toISOString(),
            },
          ],
          is_demo: true,
        };
        return { ...state, tickets: [ticket, ...state.tickets] };
      }).tickets[0]!,
    );
  },

  async replyTicket(id, body) {
    return simulate(() =>
      update((state) => ({
        ...state,
        tickets: state.tickets.map((ticket) =>
          ticket.id === id
            ? {
                ...ticket,
                status: "open",
                updated_at: new Date().toISOString(),
                messages: [
                  ...ticket.messages,
                  { id: newId("msg"), from: "you", body, at: new Date().toISOString() },
                ],
              }
            : ticket,
        ),
      })).tickets.find((ticket) => ticket.id === id) ?? ({} as Ticket),
    );
  },

  async deleteBlockers() {
    return simulate(() => {
      const blockers = [];
      const live = allBookings().find((booking) => ["confirmed", "in_progress"].includes(booking.status));
      if (live) {
        blockers.push({
          kind: "booking" as const,
          label: live.service_name,
          detail: "A booking is happening now. Cancel or finish it first.",
          href: `/activity/bookings/${live.id}`,
        });
      }
      const order = ORDERS.find((entry) => ["paid", "out_for_delivery"].includes(entry.status));
      if (order) {
        blockers.push({
          kind: "order" as const,
          label: `${order.store_name} order`,
          detail: "An order is still on its way.",
          href: `/activity/orders/${order.id}`,
        });
      }
      const dispute = readState().disputes.find((entry) => entry.status !== "resolved");
      if (dispute) {
        blockers.push({
          kind: "dispute" as const,
          label: dispute.subject_label,
          detail: "A case is open. It closes within 7 days.",
          href: `/activity/disputes/${dispute.id}`,
        });
      }
      return blockers;
    });
  },

  async requestDeletion() {
    return simulate(() => {
      update((state) => ({ ...state, deletedAt: new Date().toISOString() }));
      return { scheduled_for: daysFrom(NOW, 14), grace_days: 14 };
    });
  },

} as CustomerRepo;

/* -------------------------------------------------------------------------- */
/* Requests                                                                   */
/* -------------------------------------------------------------------------- */

export const mockRequestsRepo = {
  async listMine() {
    return simulate(() => allRequests());
  },

  async listQuotes(requestId: string) {
    return simulate(() => QUOTES.filter((quote) => quote.request_id === requestId));
  },

  async get(id: string) {
    return simulate(() => {
      const request = allRequests().find((entry) => entry.id === id);
      return request ? requestDetail(request) : null;
    });
  },

  async create(draft: RequestDraft) {
    return simulate(() =>
      update((state) => {
        const request: ServiceRequest = {
          id: newId("req"),
          customer_id: DEMO_USER_IDS.customer,
          professional_id: null,
          category: draft.category ?? "general",
          title: draft.title,
          description: draft.description,
          area_id:
            AREAS.find((area) => area.slug === draft.new_address?.area_slug)?.id ??
            AREAS[0]?.id ??
            "calabar",
          budget_min_kobo: draft.budget_min_kobo ?? 0,
          budget_max_kobo: draft.budget_max_kobo ?? 0,
          preferred_date: draft.preferred_date,
          status: "open",
          quote_count: 0,
          created_at: new Date().toISOString(),
          is_demo: true,
        };
        return { ...state, requests: [request, ...state.requests] };
      }).requests[0]!,
    );
  },

  async compare(requestId: string) {
    return simulate(() => {
      const request = allRequests().find((entry) => entry.id === requestId);
      return request ? quoteComparison(request) : [];
    });
  },

  async acceptQuote(quoteId: string) {
    return simulate(() => {
      const state = update((current) => ({
        ...current,
        quoteStatus: { ...current.quoteStatus, [quoteId]: "accepted" },
      }));
      const quote = QUOTES.find((entry) => entry.id === quoteId);
      const request = allRequests().find((entry) => entry.id === quote?.request_id);
      const professional = PROFESSIONALS.find((entry) => entry.id === quote?.professional_id);
      const booking: Booking = {
        id: newId("booking"),
        reference: `PM-B${Math.floor(10000 + Math.random() * 89999)}`,
        customer_id: DEMO_USER_IDS.customer,
        professional_id: quote?.professional_id ?? "",
        professional_name: professional?.display_name ?? quote?.professional_name ?? "Professional",
        professional_slug: professional?.slug ?? "professional",
        professional_avatar_url: professional?.avatar_url ?? "",
        service_name: request?.title ?? "Service",
        scheduled_for: daysFrom(NOW, 1, 3),
        duration_minutes: 180,
        address: SEED_ADDRESSES[0]!.line,
        amount_kobo: quote?.amount_kobo ?? 0,
        status: "confirmed",
        created_at: new Date().toISOString(),
        is_demo: true,
      };
      update((current) => ({
        ...current,
        bookings: [booking, ...state.bookings],
        requests: current.requests.map((entry) =>
          entry.id === request?.id ? { ...entry, status: "booked" as const } : entry,
        ),
      }));
      return booking;
    });
  },

  async declineQuote(quoteId: string, reason: string) {
    return simulate(() => {
      update((state) => ({
        ...state,
        quoteStatus: { ...state.quoteStatus, [quoteId]: "declined" },
        // The reason is what the professional reads, so it has to survive.
        declineReasons: { ...state.declineReasons, [quoteId]: reason },
      }));
    });
  },
};

/* -------------------------------------------------------------------------- */
/* Bookings                                                                   */
/* -------------------------------------------------------------------------- */

const SEED_DECISIONS: Record<string, "complete" | "correction" | "problem"> = {};

export const mockBookingsRepo = {
  async listMine() {
    return simulate(() => [...allBookings()].sort((a, b) => b.scheduled_for.localeCompare(a.scheduled_for)));
  },

  async get(id: string) {
    return simulate(() => allBookings().find((booking) => booking.id === id) ?? null);
  },

  async getDetail(id: string) {
    const booking = allBookings().find((entry) => entry.id === id);
    if (!booking) return simulate(() => null);
    return simulate(() => bookingDetail(booking));
  },

  async decide(id: string, decision: "complete" | "correction" | "problem") {
    const booking = allBookings().find((entry) => entry.id === id);
    if (!booking) return simulate(() => null);
    return simulate(() => {
      update((state) => ({
        ...state,
        decisions: { ...SEED_DECISIONS, ...state.decisions, [id]: decision },
      }));
      return bookingDetail({ ...booking, status: decision === "complete" ? "completed" : booking.status });
    });
  },

  async submitReview(input: {
    subject_id: string;
    booking_id: string | null;
    rating: number;
    body: string;
  }) {
    return simulate(() => {
      if (input.booking_id) {
        update((state) => ({
          ...state,
          reviewed: { ...state.reviewed, [input.booking_id!]: true },
          pointsLedger: [
            {
              id: newId("pts"),
              label: "Left a review",
              points: 40,
              at: new Date().toISOString(),
            },
            ...state.pointsLedger,
          ],
        }));
      }
      return { review_id: newId("review"), points_awarded: 40 };
    });
  },
};

/* -------------------------------------------------------------------------- */
/* Orders                                                                     */
/* -------------------------------------------------------------------------- */

export const mockOrdersRepo = {
  async listMine() {
    return simulate(() => [...ORDERS].sort((a, b) => b.placed_at.localeCompare(a.placed_at)));
  },

  async get(id: string) {
    return simulate(() => ORDERS.find((order) => order.id === id) ?? null);
  },

  async getDetail(id: string): Promise<OrderDetail | null> {
    const order = ORDERS.find((entry) => entry.id === id);
    if (!order) return simulate(() => null);
    const store = STORES.find((entry) => entry.id === order.store_id);
    return simulate(() => ({
      ...order,
      store_slug: store?.slug,
      pickup: order.status === "delivered",
      pickup_address: store ? `${store.name}, Calabar` : undefined,
      confirmed_receipt: readState().receiptsConfirmed[id] ?? false,
      delivery_notes: "Call when you reach the junction.",
      timeline: [
        { stage: "Order placed", at: order.placed_at },
        { stage: "Payment confirmed", at: order.placed_at },
        ...(order.status !== "pending_payment" ? [{ stage: "Packed", at: order.placed_at }] : []),
        ...(order.status === "out_for_delivery" || order.status === "delivered"
          ? [{ stage: "Out for delivery", at: order.eta ?? order.placed_at }]
          : []),
        ...(order.status === "delivered" ? [{ stage: "Delivered", at: order.eta ?? order.placed_at }] : []),
      ],
    }));
  },

  async confirmReceipt(id: string) {
    const detail = await mockOrdersRepo.getDetail(id);
    if (!detail) throw new Error("Order not found");
    update((state) => ({
      ...state,
      receiptsConfirmed: { ...state.receiptsConfirmed, [id]: true },
    }));
    return { ...detail, confirmed_receipt: true };
  },
};

/* -------------------------------------------------------------------------- */
/* Disputes                                                                   */
/* -------------------------------------------------------------------------- */

export const mockDisputesRepo: DisputesRepo = {
  async listMine() {
    return simulate(() => readState().disputes);
  },

  async get(id) {
    return simulate(() => readState().disputes.find((dispute) => dispute.id === id) ?? null);
  },

  async create(input) {
    return simulate(() =>
      update((state) => {
        const dispute: Dispute = {
          id: newId("case"),
          reference: `PM-C${Math.floor(10000 + Math.random() * 89999)}`,
          subject_kind: input.subject_kind,
          subject_id: input.subject_id,
          subject_label: subjectLabel(input.subject_kind, input.subject_id),
          other_party_name: otherParty(input.subject_kind, input.subject_id),
          issue: input.issue as Dispute["issue"],
          description: input.description,
          desired_outcome: input.desired_outcome as Dispute["desired_outcome"],
          evidence: input.evidence.map((url, index) => ({ url, alt: `Evidence ${index + 1}` })),
          status: "awaiting_response",
          opened_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
          timeline: [
            {
              at: new Date().toISOString(),
              actor: "you",
              title: "Case opened",
              body: input.description,
            },
            {
              at: new Date().toISOString(),
              actor: "proximart",
              title: "We asked them for their side",
              body: "Most cases close within 72 hours. You will get a notification either way.",
            },
          ],
          decision: null,
          can_appeal: false,
          is_demo: true,
        };
        return { ...state, disputes: [dispute, ...state.disputes] };
      }).disputes[0]!,
    );
  },

  async appeal(id, body) {
    return simulate(() =>
      update((state) => ({
        ...state,
        disputes: state.disputes.map((dispute) =>
          dispute.id === id
            ? {
                ...dispute,
                status: "appealed",
                can_appeal: false,
                updated_at: new Date().toISOString(),
                timeline: [
                  ...dispute.timeline,
                  { at: new Date().toISOString(), actor: "you", title: "Appeal sent", body },
                  {
                    at: new Date().toISOString(),
                    actor: "proximart",
                    title: "A person is reviewing the appeal",
                    body: "We will reply within two working days.",
                  },
                ],
              }
            : dispute,
        ),
      })).disputes.find((dispute) => dispute.id === id)!,
    );
  },
};

function subjectLabel(kind: string, id: string): string {
  const booking = BOOKINGS.find((entry) => entry.id === id);
  if (booking) return booking.service_name;
  const order = ORDERS.find((entry) => entry.id === id);
  if (order) return `${order.store_name} order`;
  const rental = RENTALS.find((entry) => entry.id === id);
  if (rental) return rental.name;
  const space = SPACES.find((entry) => entry.id === id);
  if (space) return space.name;
  return kind === "order" ? "Your order" : "Your booking";
}

function otherParty(_kind: string, id: string): string {
  const booking = BOOKINGS.find((entry) => entry.id === id);
  if (booking) return booking.professional_name;
  const order = ORDERS.find((entry) => entry.id === id);
  if (order) return order.store_name;
  const rental = RENTALS.find((entry) => entry.id === id);
  if (rental) return rental.owner_name;
  const space = SPACES.find((entry) => entry.id === id);
  if (space) return space.host_name;
  return "The other side";
}

/* -------------------------------------------------------------------------- */
/* Chat                                                                       */
/* -------------------------------------------------------------------------- */

export const mockChatRepo = {
  async list() {
    return simulate(() =>
      [...CONVERSATIONS].sort((a, b) => b.last_message_at.localeCompare(a.last_message_at)),
    );
  },

  async get(id: string) {
    return simulate(() => CONVERSATIONS.find((conversation) => conversation.id === id) ?? null);
  },

  async listMessages(conversationId: string) {
    const sent = readState().sentMessages.filter((message) => message.conversation_id === conversationId);
    return simulate(() =>
      [...MESSAGES.filter((message) => message.conversation_id === conversationId), ...sent].sort(
        (a, b) => a.sent_at.localeCompare(b.sent_at),
      ),
    );
  },

  async send(
    conversationId: string,
    input: {
      body: string;
      kind?: Message["kind"];
      attachments?: Message["attachments"];
      duration_seconds?: number;
    },
  ) {
    return simulate(() => {
      const message: StoredMessage = {
        id: `msg-${Date.now().toString(36)}`,
        conversation_id: conversationId,
        sender_id: DEMO_USER_IDS.customer,
        body: input.body,
        sent_at: new Date().toISOString(),
        read_at: null,
        attachment_url: input.attachments?.[0]?.url ?? null,
        kind: input.kind ?? "text",
        status: "sent",
        attachments: input.attachments,
        duration_seconds: input.duration_seconds,
      };
      update((state) => ({ ...state, sentMessages: [...state.sentMessages, message] }));
      return message;
    });
  },

  async markRead(conversationId: string) {
    update((state) => ({
      ...state,
      readConversations: state.readConversations.includes(conversationId)
        ? state.readConversations
        : [...state.readConversations, conversationId],
    }));
    return simulate(() => undefined);
  },

  async report(conversationId: string, reason: string) {
    update((state) => ({
      ...state,
      reports: [...state.reports, { conversationId, reason, at: new Date().toISOString() }],
    }));
    return simulate(() => undefined);
  },

  async block(conversationId: string) {
    update((state) => ({
      ...state,
      blocked: [...new Set([...state.blocked, conversationId])],
    }));
    return simulate(() => undefined);
  },
};

/* -------------------------------------------------------------------------- */
/* Notifications                                                              */
/* -------------------------------------------------------------------------- */

const NOTIF_KEY = "proximart.notifications.read.v1";

function readNotifications() {
  const raw = isBrowser() ? window.localStorage.getItem(NOTIF_KEY) : null;
  const read: string[] = raw ? (JSON.parse(raw) as string[]) : [];
  return NOTIFICATIONS.map((notification) => ({
    ...notification,
    read: notification.read || read.includes(notification.id),
  }));
}

export const mockNotificationsRepo = {
  async list() {
    return simulate(() => readNotifications());
  },

  async unreadCount() {
    return simulate(() => readNotifications().filter((notification) => !notification.read).length);
  },

  async markRead(id: string) {
    if (isBrowser()) {
      const raw = window.localStorage.getItem(NOTIF_KEY);
      const read: string[] = raw ? (JSON.parse(raw) as string[]) : [];
      window.localStorage.setItem(NOTIF_KEY, JSON.stringify([...new Set([...read, id])]));
    }
    return simulate(() => readNotifications());
  },

  async markAllRead() {
    if (isBrowser()) {
      window.localStorage.setItem(NOTIF_KEY, JSON.stringify(NOTIFICATIONS.map((entry) => entry.id)));
    }
    return simulate(() => readNotifications());
  },

  async preferences() {
    return simulate(() => ({
      channels: { push: true, sms: false, email: true, whatsapp: false },
      categories: {
        bookings: true,
        orders: true,
        payments: true,
        messages: true,
        trust: true,
        account: true,
        promos: false,
      },
      quiet_hours: { enabled: true, from: "22:00", to: "07:00" },
      ...(readState().prefs ?? {}),
    }));
  },

  async savePreferences(next: {
    channels: { push: boolean; sms: boolean; email: boolean; whatsapp: boolean };
    categories: Record<string, boolean>;
    quiet_hours: { enabled: boolean; from: string; to: string };
  }) {
    update((state) => ({ ...state, prefs: next }));
    return simulate(() => next);
  },
};

/* -------------------------------------------------------------------------- */
/* Search: counts, suggestions, saved searches                                */
/* -------------------------------------------------------------------------- */

const CATEGORY_WORDS: string[] = [
  ...Object.values(PROFESSIONAL_CATEGORY_LABELS),
  ...Object.values(STORE_CATEGORY_LABELS),
  "electricians",
  "plumbers",
  "carpenters",
  "cleaners",
  "photographers",
  "tailors",
  "generators",
  "airtime",
  "data",
  "electricity",
];

function normalise(value: string): string {
  return value.trim().toLowerCase();
}

function countMatches(query: string): SearchCounts {
  const needle = normalise(query);
  if (!needle) {
    return { professionals: 0, products: 0, used: 0, rentals: 0, spaces: 0, places: 0 };
  }
  const has = (haystack: string[]) => haystack.some((entry) => normalise(entry).includes(needle));
  return {
    professionals: PROFESSIONALS.filter((entry) =>
      has([entry.display_name, entry.headline, entry.category, entry.bio]),
    ).length,
    products: PRODUCTS.filter((entry) => has([entry.name, entry.category, entry.description])).length,
    used: USED_ITEMS.filter((entry) => has([entry.title, entry.category, entry.description])).length,
    rentals: RENTALS.filter((entry) => has([entry.name, entry.category, entry.description])).length,
    spaces: SPACES.filter((entry) => has([entry.name, entry.type, entry.description])).length,
    places: PLACES.filter((entry) => has([entry.name, entry.category, entry.address])).length,
  };
}

/** Edit distance 1: a swap, an insertion, a deletion or a substitution. */
function near(a: string, b: string): boolean {
  if (Math.abs(a.length - b.length) > 1) return false;
  if (a === b) return false;
  let i = 0;
  let j = 0;
  let edits = 0;
  while (i < a.length && j < b.length) {
    if (a[i] === b[j]) {
      i += 1;
      j += 1;
      continue;
    }
    edits += 1;
    if (edits > 1) return false;
    if (a.length > b.length) i += 1;
    else if (b.length > a.length) j += 1;
    else {
      i += 1;
      j += 1;
    }
  }
  return true;
}

function suggest(query: string): SearchSuggestion | null {
  const needle = normalise(query);
  if (needle.length < 3) return null;
  const words = new Set<string>();
  for (const professional of PROFESSIONALS) words.add(professional.category.replace(/_/g, " "));
  for (const word of CATEGORY_WORDS) words.add(normalise(word));

  const direct = [...words].find((word) => word.includes(needle));
  if (direct) return null;

  const close = [...words].find((word) => near(needle, word) || near(needle, word.replace(/s$/, "")));
  if (close) return { term: close, original: query, reason: "typo" };

  const root = [...words].find((word) => word.startsWith(needle.slice(0, Math.max(4, needle.length - 2))));
  if (root) return { term: root, original: query, reason: "root" };

  return null;
}

export const mockSearchRepo: SearchRepo = {
  async counts(query: string) {
    return simulate(() => countMatches(query));
  },

  async suggest(query: string) {
    return simulate(() => suggest(query));
  },

  async listSaved() {
    return simulate(() => readState().savedSearches);
  },

  async save(input: { label: string; queryString: string; resultCount: number }) {
    return simulate(() =>
      update((state) => ({
        ...state,
        savedSearches: [
          {
            id: newId("search"),
            label: input.label,
            query_string: input.queryString,
            created_at: new Date().toISOString(),
            alert_enabled: true,
            result_count: input.resultCount,
          },
          ...state.savedSearches,
        ],
      })).savedSearches,
    );
  },

  async remove(id: string) {
    return simulate(() =>
      update((state) => ({
        ...state,
        savedSearches: state.savedSearches.filter((search) => search.id !== id),
      })).savedSearches,
    );
  },
};

/* -------------------------------------------------------------------------- */
/* Exports the seed layer needs                                               */
/* -------------------------------------------------------------------------- */

export const customerCounts = countMatches;
export const customerSuggest = suggest;
export const seedReviews = REVIEWS;

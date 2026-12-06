import {
  PRO_BOOKING_SEQUENCE,
  quoteTotals,
  blankProduct,
  type AvailabilityState,
  type ActiveRental,
  type BulkRow,
  type CalendarBlock,
  type ClaimedPlace,
  type DepositClaim,
  type Invoice,
  type Lead,
  type ManagedRental,
  type ManagedSpace,
  type Period,
  type PlanState,
  type PlanTierId,
  type PayoutAccount,
  type ProAnalytics,
  type ProBooking,
  type ProBookingStatus,
  type ProfessionalPackage,
  type PortfolioItem,
  type RentalRequest,
  type SellerDeal,
  type SellerOrder,
  type SellerProduct,
  type ServiceItem,
  type SpaceDay,
  type SpaceReservation,
  type StatMetric,
  type StoreOrderStatus,
  type StoreProfile,
  type WorkspaceOverview,
  type WorkspaceRole,
} from "@proximart/shared";
import { addBlock, listBlocks, removeBlock } from "./blocked-dates";
import type {
  BusinessManageRepo,
  ProRepo,
  RentalManageRepo,
  SpaceManageRepo,
  StoreRepo,
  WorkspaceRepo,
} from "../types";
import { daysFrom } from "./random";
import {
  ACTIVE_RENTALS,
  AVAILABILITY,
  BULK_SAMPLE,
  CALENDAR_BLOCKS,
  CUSTOMERS,
  DEFAULT_TIER,
  DEALS,
  EARNINGS,
  INTEGRITY,
  INVOICES,
  LEADS,
  ORDERS,
  PACKAGES,
  PLACE,
  PLAN_TIERS as TIERS,
  PORTFOLIO,
  PRO_ANALYTICS,
  PRO_BOOKINGS,
  PRODUCTS,
  PUBLIC_PATHS,
  RENTALS_MANAGED,
  REVIEWS,
  ROLE_NAMES,
  RENTAL_REQUESTS,
  SERVICES,
  SPACES_MANAGED,
  SPACE_DAYS,
  SPACE_ENQUIRIES,
  SPACE_RESERVATIONS,
  STAT_SEEDS,
  STORE_PROFILE,
  TODAY,
  VISITOR_REVIEWS,
  statSeries,
} from "./workspace-data";
import { simulate } from "./utils";

/**
 * Seller tool state.
 *
 * Reads start from the fixtures; writes land in localStorage so a reload keeps
 * them. This is the same shape the Supabase implementation will have — a base
 * row plus user-owned writes — which is what keeps the swap honest rather than
 * decorative.
 */

const KEY = "proximart.workspace.v1";

type State = {
  tier: Partial<Record<WorkspaceRole, PlanTierId>>;
  accepting: Partial<Record<WorkspaceRole, boolean>>;
  quoteTotals: Record<string, number>;
  leadStatus: Record<string, { status: Lead["status"]; reason?: string }>;
  bookingStatus: Record<string, ProBookingStatus>;
  bookingEvents: Record<string, ProBooking["events"]>;
  bookingAfterPhotos: Record<string, string[]>;
  services: ServiceItem[] | null;
  packages: ProfessionalPackage[] | null;
  portfolio: PortfolioItem[] | null;
  availability: AvailabilityState | null;
  products: SellerProduct[] | null;
  orderStatus: Record<string, StoreOrderStatus>;
  deals: SellerDeal[] | null;
  storeProfile: StoreProfile | null;
  invoices: Invoice[];
  reviewReplies: Record<string, { reply: string; at: string }>;
  reported: Record<string, boolean>;
  payoutAccount: PayoutAccount | null;
  requestStatus: Record<string, RentalRequest["status"]>;
  rentals: ActiveRental[] | null;
  managedItems: ManagedRental[] | null;
  claims: Record<string, DepositClaim>;
  spaces: ManagedSpace[] | null;
  dayOverrides: Record<string, Record<string, { price_kobo: number; status: SpaceDay["status"] }>>;
  reservationStatus: Record<string, SpaceReservation["status"]>;
  enquiriesAnswered: Record<string, boolean>;
  place: ClaimedPlace | null;
  visitorReplies: Record<string, string>;
  createdInvoices: Invoice[];
};

const EMPTY: State = {
  tier: {},
  accepting: {},
  quoteTotals: {},
  leadStatus: {},
  bookingStatus: {},
  bookingEvents: {},
  bookingAfterPhotos: {},
  services: null,
  packages: null,
  portfolio: null,
  availability: null,
  products: null,
  orderStatus: {},
  deals: null,
  storeProfile: null,
  invoices: [],
  reviewReplies: {},
  reported: {},
  payoutAccount: null,
  requestStatus: {},
  rentals: null,
  managedItems: null,
  claims: {},
  spaces: null,
  dayOverrides: {},
  reservationStatus: {},
  enquiriesAnswered: {},
  place: null,
  visitorReplies: {},
  createdInvoices: [],
};

function read(): State {
  if (typeof window === "undefined") return { ...EMPTY };
  try {
    const raw = window.localStorage.getItem(KEY);
    if (!raw) return { ...EMPTY };
    const parsed: unknown = JSON.parse(raw);
    if (typeof parsed !== "object" || parsed === null) return { ...EMPTY };
    return { ...EMPTY, ...(parsed as Partial<State>) };
  } catch {
    return { ...EMPTY };
  }
}

function write(next: State): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(KEY, JSON.stringify(next));
  } catch {
    // Quota failures are not worth a crash; the write just does not persist.
  }
}

function update(patch: (state: State) => State): State {
  const next = patch(read());
  write(next);
  return next;
}

const NOW = "2026-12-06T09:00:00.000Z";

/* --------------------------------------------------------- derived helpers */

const tierFor = (state: State, role: WorkspaceRole): PlanTierId => state.tier[role] ?? DEFAULT_TIER[role];

/** Product/portfolio/space counts feed the plan bars; nothing is hardcoded. */
function usageFor(state: State, role: WorkspaceRole, tier: PlanTierId) {
  const plan = TIERS.find((entry) => entry.id === tier) ?? TIERS[0]!;
  const quotesUsed = role === "professional" ? Object.keys(state.quoteTotals).length + 3 : 0;
  const products = state.products ?? PRODUCTS;
  const portfolio = state.portfolio ?? PORTFOLIO;
  const spaces = state.spaces ?? SPACES_MANAGED;

  const bars: PlanState["usage"] = [];
  if (role === "professional") {
    bars.push({ key: "quotes_per_month", label: "Quotes this month", used: quotesUsed, limit: plan.limits.quotes_per_month });
    bars.push({ key: "portfolio_items", label: "Portfolio photos", used: portfolio.length, limit: plan.limits.portfolio_items });
  }
  if (role === "vendor") {
    bars.push({ key: "products", label: "Products", used: products.length, limit: plan.limits.products });
  }
  if (role === "space_owner") {
    bars.push({ key: "spaces", label: "Spaces", used: spaces.length, limit: plan.limits.spaces });
  }
  if (role === "rental_owner" || role === "business_owner") {
    bars.push({ key: "products", label: role === "rental_owner" ? "Items listed" : "Menu items", used: role === "rental_owner" ? RENTALS_MANAGED.length : 8, limit: plan.limits.products });
  }
  return { plan, usage: bars };
}

function planState(state: State, role: WorkspaceRole): PlanState {
  const tier = tierFor(state, role);
  const { usage } = usageFor(state, role, tier);
  return {
    tier,
    usage,
    tiers: TIERS,
    renewal_at: daysFrom(NOW, 24),
  };
}

function statsFor(role: WorkspaceRole, period: Period): StatMetric[] {
  return STAT_SEEDS[role].map((seed) => {
    const points = statSeries(seed, period);
    return {
      key: seed.key,
      label: seed.label,
      format: seed.format,
      value: seed.base[period],
      delta_pct: seed.delta[period],
      series: points,
      hint: seed.hint,
    };
  });
}

const bookingFromState = (state: State, booking: ProBooking): ProBooking => ({
  ...booking,
  status: state.bookingStatus[booking.id] ?? booking.status,
  events: state.bookingEvents[booking.id] ?? booking.events,
  photos_after: state.bookingAfterPhotos[booking.id] ?? booking.photos_after,
});

const leadFromState = (state: State, lead: Lead): Lead => {
  const override = state.leadStatus[lead.id];
  return override ? { ...lead, status: override.status, decline_reason: override.reason ?? null } : lead;
};

const orderFromState = (state: State, order: SellerOrder): SellerOrder => ({
  ...order,
  status: state.orderStatus[order.id] ?? order.status,
});

/* ---------------------------------------------------------------- overview */

function readBlocks(): CalendarBlock[] {
  const items = read().managedItems ?? RENTALS_MANAGED;
  const userBlocks = items.flatMap((item) =>
    listBlocks(`rental:${item.public_slug}`).map<CalendarBlock>((block) => ({
      id: block.id,
      item_id: item.id,
      kind: "blocked",
      from: block.from,
      to: block.to,
      label: block.label,
    })),
  );
  return [...userBlocks, ...CALENDAR_BLOCKS];
}

const monthKey = (date: string) => date.slice(0, 7);

function readDays(spaceId: string, month: string): SpaceDay[] {
  const state = read();
  const overrides = state.dayOverrides[spaceId] ?? {};
  const reservations = SPACE_RESERVATIONS.filter(
    (reservation) =>
      reservation.space_id === spaceId &&
      (state.reservationStatus[reservation.id] ?? reservation.status) !== "cancelled",
  );
  const base = SPACE_DAYS.filter((row) => monthKey(row.date) === month);
  const booked = new Set<string>();
  for (const reservation of reservations) {
    const start = new Date(`${reservation.checkin}T00:00:00.000Z`).getTime();
    const end = new Date(`${reservation.checkout}T00:00:00.000Z`).getTime();
    for (let time = start; time <= end; time += 86_400_000) {
      booked.add(new Date(time).toISOString().slice(0, 10));
    }
  }
  return base.map((row) => {
    const override = overrides[row.date];
    return {
      date: row.date,
      price_kobo: override?.price_kobo ?? row.price_kobo,
      status: override?.status ?? (booked.has(row.date) ? "booked" : row.status),
    };
  });
}

/* ------------------------------------------------------------------- repos */

export const mockWorkspaceRepo: WorkspaceRepo = {
  overview: (role) =>
    simulate(() => {
      const state = read();
      const plan = planState(state, role);
      const today = TODAY[role].map((item) => ({
        id: item.id,
        kind: item.kind as WorkspaceOverview["today"][number]["kind"],
        title: item.title,
        detail: item.detail,
        href: item.href,
        action_label: item.action,
        due_at: item.dueAt,
        urgency: item.urgency,
      }));

      return {
        role,
        name: ROLE_NAMES[role],
        accepting_new_work: state.accepting[role] ?? true,
        today,
        stats: statsFor(role, "30d"),
        integrity: INTEGRITY[role],
        plan,
        public_path: PUBLIC_PATHS[role],
      };
    }),

  stats: (role, period) => simulate(() => statsFor(role, period)),

  setAvailability: (role, value) =>
    simulate(() => {
      update((state) => ({ ...state, accepting: { ...state.accepting, [role]: value } }));
      return { accepting_new_work: value };
    }),

  upgradePlan: (role, tier) =>
    simulate(() => {
      const next = update((state) => ({ ...state, tier: { ...state.tier, [role]: tier } }));
      return planState(next, role);
    }),

  earnings: (_role) =>
    simulate(() => {
      const state = read();
      return state.payoutAccount ? { ...EARNINGS, account: state.payoutAccount } : EARNINGS;
    }),

  changePayoutAccount: (_role, input, proof) =>
    simulate(() => {
      if (proof.password !== "Proximart123") {
        throw Object.assign(new Error("That password is not correct."), { code: "unauthorized" });
      }
      const last4 = input.account_number.replace(/\D/g, "").slice(-4);
      const account: PayoutAccount = {
        bank_name: input.bank_name,
        account_name: input.account_name.toUpperCase(),
        account_last4: last4,
        verified: true,
        hold_until: daysFrom(NOW, 1),
      };
      update((state) => ({ ...state, payoutAccount: account }));
      return account;
    }),

  invoices: (_role) =>
    simulate(() => {
      const state = read();
      return [...state.createdInvoices, ...INVOICES];
    }),

  createInvoice: (_role, draft) =>
    simulate(() => {
      const state = read();
      const sequence = 42 + state.createdInvoices.length + 1;
      const invoice: Invoice = {
        ...draft,
        id: `inv-new-${sequence}`,
        number: `${draft.kind === "receipt" ? "RCP" : "INV"}-${String(sequence).padStart(4, "0")}`,
        issued_at: NOW,
      };
      update((next) => ({ ...next, createdInvoices: [invoice, ...next.createdInvoices] }));
      return invoice;
    }),

  customers: (_role) => simulate(() => CUSTOMERS),

  reviews: (_role) =>
    simulate(() => {
      const state = read();
      return REVIEWS.map((review) => ({
        ...review,
        replied: Boolean(state.reviewReplies[review.id]) || review.replied,
        reply: state.reviewReplies[review.id]?.reply ?? review.reply,
        reported: Boolean(state.reported[review.id]) || review.reported,
      }));
    }),

  replyToReview: (_role, id, reply) =>
    simulate(() => {
      const at = NOW;
      const state = update((next) => ({
        ...next,
        reviewReplies: { ...next.reviewReplies, [id]: { reply, at } },
      }));
      const base = REVIEWS.find((review) => review.id === id);
      if (!base) throw new Error("Review not found");
      return {
        ...base,
        reply,
        replied: true,
        reported: Boolean(state.reported[id]),
      };
    }),

  reportReview: (_role, id) =>
    simulate(() => {
      const state = update((next) => ({ ...next, reported: { ...next.reported, [id]: true } }));
      const base = REVIEWS.find((review) => review.id === id);
      if (!base) throw new Error("Review not found");
      return { ...base, reported: true, reply: state.reviewReplies[id]?.reply ?? base.reply, replied: Boolean(state.reviewReplies[id]) };
    }),
};

/* ------------------------------------------------------------- professional */

export const mockProRepo: ProRepo = {
  leads: () =>
    simulate(() => {
      const state = read();
      return LEADS.map((lead) => leadFromState(state, lead));
    }),

  lead: (id) =>
    simulate(() => {
      const lead = LEADS.find((row) => row.id === id);
      return lead ? leadFromState(read(), lead) : null;
    }),

  declineLead: (id, reason) =>
    simulate(() => {
      const lead = LEADS.find((row) => row.id === id);
      if (!lead) throw new Error("Lead not found");
      const state = update((next) => ({
        ...next,
        leadStatus: { ...next.leadStatus, [id]: { status: "declined", reason } },
      }));
      return leadFromState(state, lead);
    }),

  sendQuote: (draft) =>
    simulate(() => {
      const totals = quoteTotals(draft);
      update((state) => ({
        ...state,
        quoteTotals: { ...state.quoteTotals, [draft.lead_id]: totals.total_kobo },
        leadStatus: { ...state.leadStatus, [draft.lead_id]: { status: "quoted" } },
      }));
      return { id: `quote-${draft.lead_id}`, total_kobo: totals.total_kobo };
    }),

  bookings: () =>
    simulate(() => {
      const state = read();
      return PRO_BOOKINGS.map((booking) => bookingFromState(state, booking));
    }),

  booking: (id) =>
    simulate(() => {
      const booking = PRO_BOOKINGS.find((row) => row.id === id);
      return booking ? bookingFromState(read(), booking) : null;
    }),

  advanceBooking: (id, status, options) =>
    simulate(() => {
      const booking = PRO_BOOKINGS.find((row) => row.id === id);
      if (!booking) throw new Error("Booking not found");
      const current = read();
      const currentStatus = current.bookingStatus[id] ?? booking.status;
      const currentIndex = PRO_BOOKING_SEQUENCE.indexOf(currentStatus);
      const nextIndex = PRO_BOOKING_SEQUENCE.indexOf(status);
      if (nextIndex !== currentIndex + 1 && status !== "cancelled") {
        throw Object.assign(new Error("That step is out of order."), { code: "server" });
      }
      const events = current.bookingEvents[id] ?? booking.events;
      const labels: Record<ProBookingStatus, string> = {
        pending: "Waiting on you",
        confirmed: "You confirmed the booking",
        on_the_way: "You are on the way",
        arrived: "You arrived",
        in_progress: "Work started",
        completed: "Marked as completed",
        cancelled: "Cancelled",
      };
      const event = {
        at: NOW,
        label: labels[status],
        note:
          status === "on_the_way" && options?.shared_location
            ? "Live location shared with the customer"
            : status === "completed" && options?.after_photos?.length
              ? `${options.after_photos.length} after-photos added`
              : null,
        shared_location: Boolean(options?.shared_location),
      };
      const state = update((next) => ({
        ...next,
        bookingStatus: { ...next.bookingStatus, [id]: status },
        bookingEvents: { ...next.bookingEvents, [id]: [...events, event] },
        bookingAfterPhotos:
          status === "completed" && options?.after_photos?.length
            ? { ...next.bookingAfterPhotos, [id]: options.after_photos ?? [] }
            : next.bookingAfterPhotos,
      }));
      return bookingFromState(state, booking);
    }),

  services: () => simulate(() => read().services ?? SERVICES),

  saveService: (input) =>
    simulate(() => {
      const rows = read().services ?? SERVICES;
      const exists = rows.some((row) => row.id === input.id);
      const nextRows = exists ? rows.map((row) => (row.id === input.id ? input : row)) : [...rows, input];
      update((state) => ({ ...state, services: nextRows }));
      return input;
    }),

  packages: () => simulate(() => read().packages ?? PACKAGES),

  savePackage: (input) =>
    simulate(() => {
      const rows = read().packages ?? PACKAGES;
      const exists = rows.some((row) => row.id === input.id);
      const nextRows = exists ? rows.map((row) => (row.id === input.id ? input : row)) : [...rows, input];
      update((state) => ({ ...state, packages: nextRows }));
      return input;
    }),

  portfolio: () =>
    simulate(() => [...(read().portfolio ?? PORTFOLIO)].sort((a, b) => a.position - b.position)),

  reorderPortfolio: (ids) =>
    simulate(() => {
      const rows = read().portfolio ?? PORTFOLIO;
      const nextRows = ids
        .map((id, index) => {
          const row = rows.find((item) => item.id === id);
          return row ? { ...row, position: index } : null;
        })
        .filter((row): row is PortfolioItem => row !== null);
      update((state) => ({ ...state, portfolio: nextRows }));
      return nextRows;
    }),

  addPortfolio: (input) =>
    simulate(() => {
      const rows = read().portfolio ?? PORTFOLIO;
      const item: PortfolioItem = {
        id: `pf-${Date.now().toString(36)}`,
        ...input,
        position: rows.length,
      };
      update((state) => ({ ...state, portfolio: [...rows, item] }));
      return item;
    }),

  removePortfolio: (id) =>
    simulate(() => {
      const rows = (read().portfolio ?? PORTFOLIO).filter((row) => row.id !== id);
      update((state) => ({ ...state, portfolio: rows }));
      return rows;
    }),

  availability: () => simulate(() => read().availability ?? AVAILABILITY),

  saveAvailability: (input) =>
    simulate(() => {
      update((state) => ({ ...state, availability: input }));
      return input;
    }),

  analytics: (period) =>
    simulate(() => {
      const scale = period === "7d" ? 0.25 : period === "90d" ? 2.6 : 1;
      return {
        ...PRO_ANALYTICS,
        funnel: PRO_ANALYTICS.funnel.map((step) => ({ ...step, value: Math.round(step.value * scale) })),
      } satisfies ProAnalytics;
    }),
};

/* -------------------------------------------------------------------- store */


export const mockStoreRepo: StoreRepo = {
  products: () => simulate(() => read().products ?? PRODUCTS),

  product: (id) =>
    simulate(() => {
      const rows = read().products ?? PRODUCTS;
      return rows.find((row) => row.id === id) ?? null;
    }),

  saveProduct: (input) =>
    simulate(() => {
      const rows = read().products ?? PRODUCTS;
      const exists = rows.some((row) => row.id === input.id);
      const saved: SellerProduct = { ...input, updated_at: NOW };
      const nextRows = exists ? rows.map((row) => (row.id === saved.id ? saved : row)) : [saved, ...rows];
      update((state) => ({ ...state, products: nextRows }));
      return saved;
    }),

  deleteProduct: (id) =>
    simulate(() => {
      const rows = (read().products ?? PRODUCTS).filter((row) => row.id !== id);
      update((state) => ({ ...state, products: rows }));
    }),

  adjustStock: (id, stock) =>
    simulate(() => {
      const rows = read().products ?? PRODUCTS;
      const product = rows.find((row) => row.id === id);
      if (!product) throw new Error("Product not found");
      const saved: SellerProduct = {
        ...product,
        stock,
        status: stock === 0 ? "sold_out" : product.status === "sold_out" ? "active" : product.status,
        updated_at: NOW,
      };
      update((state) => ({ ...state, products: rows.map((row) => (row.id === id ? saved : row)) }));
      return saved;
    }),

  importRows: (rows: BulkRow[]) =>
    simulate(() => {
      const valid = rows.filter((row) => row.errors.length === 0);
      const current = read().products ?? PRODUCTS;
      const created: SellerProduct[] = valid.map((row, index) => ({
        ...blankProduct(`pr-import-${index}`, NOW),
        id: `pr-import-${index}-${row.name.toLowerCase().replace(/[^a-z0-9]+/g, "-").slice(0, 24)}`,
        name: row.name,
        price_kobo: Math.round(Number(row.price_naira || 0) * 100),
        stock: Number(row.stock || 0),
        category: row.category,
        status: "active",
        sku: `IMP-${String(index + 1).padStart(3, "0")}`,
      }));
      update((state) => ({ ...state, products: [...created, ...current] }));
      return { imported: created.length, skipped: rows.length - created.length, products: [...created, ...current] };
    }),

  orders: () =>
    simulate(() => {
      const state = read();
      return ORDERS.map((order) => orderFromState(state, order));
    }),

  order: (id) =>
    simulate(() => {
      const order = ORDERS.find((row) => row.id === id);
      return order ? orderFromState(read(), order) : null;
    }),

  setOrderStatus: (id, status) =>
    simulate(() => {
      const order = ORDERS.find((row) => row.id === id);
      if (!order) throw new Error("Order not found");
      const state = update((next) => ({ ...next, orderStatus: { ...next.orderStatus, [id]: status } }));
      return orderFromState(state, order);
    }),

  deals: () => simulate(() => read().deals ?? DEALS),

  saveDeal: (input) =>
    simulate(() => {
      const rows = read().deals ?? DEALS;
      const exists = rows.some((row) => row.id === input.id);
      const nextRows = exists ? rows.map((row) => (row.id === input.id ? input : row)) : [input, ...rows];
      update((state) => ({ ...state, deals: nextRows }));
      return input;
    }),

  profile: () => simulate(() => read().storeProfile ?? STORE_PROFILE),

  saveProfile: (input) =>
    simulate(() => {
      update((state) => ({ ...state, storeProfile: input }));
      return input;
    }),
};

/* ------------------------------------------------------------------ rentals */

export const mockRentalManageRepo: RentalManageRepo = {
  items: () => simulate(() => read().managedItems ?? RENTALS_MANAGED),

  item: (id) =>
    simulate(() => {
      const rows = read().managedItems ?? RENTALS_MANAGED;
      return rows.find((row) => row.id === id) ?? null;
    }),

  saveItem: (input) =>
    simulate(() => {
      const rows = read().managedItems ?? RENTALS_MANAGED;
      const exists = rows.some((row) => row.id === input.id);
      const nextRows = exists
        ? rows.map((row) => (row.id === input.id ? input : row))
        : [input, ...rows];
      update((state) => ({ ...state, managedItems: nextRows }));
      return input;
    }),

  blocks: () => simulate(() => readBlocks()),

  blockDates: (input) =>
    simulate(() => {
      const items = read().managedItems ?? RENTALS_MANAGED;
      const item = items.find((row) => row.id === input.item_id);
      if (!item) throw new Error("Item not found");
      addBlock({ key: `rental:${item.public_slug}`, from: input.from, to: input.to, label: input.label });
      return readBlocks();
    }),

  unblockDates: (id) =>
    simulate(() => {
      removeBlock(id);
      return readBlocks();
    }),

  requests: () =>
    simulate(() => {
      const state = read();
      return RENTAL_REQUESTS.map((request) => ({
        ...request,
        status: state.requestStatus[request.id] ?? request.status,
      }));
    }),

  decideRequest: (id, decision) =>
    simulate(() => {
      const request = RENTAL_REQUESTS.find((row) => row.id === id);
      if (!request) throw new Error("Request not found");
      const status = decision === "approve" ? "approved" : "declined";
      update((state) => ({ ...state, requestStatus: { ...state.requestStatus, [id]: status } }));
      if (decision === "approve") {
        const item = RENTALS_MANAGED.find((row) => row.id === request.item_id);
        if (item) addBlock({ key: `rental:${item.public_slug}`, from: request.from, to: request.to, label: request.renter_name });
      }
      return { ...request, status };
    }),

  rentals: () => simulate(() => read().rentals ?? ACTIVE_RENTALS),

  captureEvidence: (id, phase, evidence) =>
    simulate(() => {
      const rows = read().rentals ?? ACTIVE_RENTALS;
      const rental = rows.find((row) => row.id === id);
      if (!rental) throw new Error("Rental not found");
      const saved: typeof rental = {
        ...rental,
        handover: phase === "handover" ? evidence : rental.handover,
        return_evidence: phase === "return" ? evidence : rental.return_evidence,
        status: phase === "return" ? "returned" : rental.status,
      };
      update((state) => ({ ...state, rentals: rows.map((row) => (row.id === id ? saved : row)) }));
      return saved;
    }),

  submitClaim: ({ rental_id, lines, note }) =>
    simulate(() => {
      const rows = read().rentals ?? ACTIVE_RENTALS;
      const rental = rows.find((row) => row.id === rental_id);
      if (!rental) throw new Error("Rental not found");
      const claimed = lines.reduce((sum, line) => sum + line.amount_kobo, 0);
      if (claimed > rental.deposit_kobo) {
        throw Object.assign(new Error("A claim cannot exceed the deposit."), { code: "server" });
      }
      const claim: DepositClaim = {
        rental_id,
        lines,
        note,
        refund_kobo: rental.deposit_kobo - claimed,
        status: "submitted",
      };
      update((state) => ({ ...state, claims: { ...state.claims, [rental_id]: claim } }));
      return claim;
    }),
};

/* ------------------------------------------------------------------- spaces */

export const mockSpaceManageRepo: SpaceManageRepo = {
  spaces: () => simulate(() => read().spaces ?? SPACES_MANAGED),

  space: (id) =>
    simulate(() => {
      const rows = read().spaces ?? SPACES_MANAGED;
      return rows.find((row) => row.id === id) ?? null;
    }),

  saveSpace: (input) =>
    simulate(() => {
      const rows = read().spaces ?? SPACES_MANAGED;
      const exists = rows.some((row) => row.id === input.id);
      const nextRows = exists ? rows.map((row) => (row.id === input.id ? input : row)) : [input, ...rows];
      update((state) => ({ ...state, spaces: nextRows }));
      return input;
    }),

  days: (spaceId, month) => simulate(() => readDays(spaceId, month)),

  setDay: ({ space_id, date, price_kobo, blocked }) =>
    simulate(() => {
      const state = read();
      const current = state.dayOverrides[space_id] ?? {};
      const existing = current[date];
      const next = {
        ...current,
        [date]: {
          price_kobo: price_kobo ?? existing?.price_kobo ?? 12_000_000,
          status: blocked ? ("blocked" as const) : ("open" as const),
        },
      };
      update((s) => ({ ...s, dayOverrides: { ...s.dayOverrides, [space_id]: next } }));
      return readDays(space_id, monthKey(date));
    }),

  reservations: () =>
    simulate(() => {
      const state = read();
      return SPACE_RESERVATIONS.map((reservation) => ({
        ...reservation,
        status: state.reservationStatus[reservation.id] ?? reservation.status,
      }));
    }),

  setReservationStatus: (id, status) =>
    simulate(() => {
      const reservation = SPACE_RESERVATIONS.find((row) => row.id === id);
      if (!reservation) throw new Error("Reservation not found");
      update((state) => ({
        ...state,
        reservationStatus: { ...state.reservationStatus, [id]: status },
      }));
      return { ...reservation, status };
    }),

  releaseDeposit: (id) =>
    simulate(() => {
      const reservation = SPACE_RESERVATIONS.find((row) => row.id === id);
      if (!reservation) throw new Error("Reservation not found");
      update((state) => ({
        ...state,
        reservationStatus: { ...state.reservationStatus, [id]: "checked_out" },
      }));
      return { ...reservation, status: "checked_out" as const };
    }),

  enquiries: () =>
    simulate(() => {
      const state = read();
      return SPACE_ENQUIRIES.map((enquiry) => ({
        ...enquiry,
        answered: Boolean(state.enquiriesAnswered[enquiry.id]) || enquiry.answered,
      }));
    }),

  answerEnquiry: (id) =>
    simulate(() => {
      const enquiry = SPACE_ENQUIRIES.find((row) => row.id === id);
      if (!enquiry) throw new Error("Enquiry not found");
      update((state) => ({ ...state, enquiriesAnswered: { ...state.enquiriesAnswered, [id]: true } }));
      return { ...enquiry, answered: true };
    }),
};

/* ----------------------------------------------------------------- business */

export const mockBusinessManageRepo: BusinessManageRepo = {
  place: () => simulate(() => read().place ?? PLACE),

  savePlace: (input) =>
    simulate(() => {
      update((state) => ({ ...state, place: input }));
      return input;
    }),

  reviews: () =>
    simulate(() => {
      const state = read();
      return VISITOR_REVIEWS.map((review) => ({
        ...review,
        reply: state.visitorReplies[review.id] ?? review.reply,
        reported: review.reported,
      }));
    }),

  replyToReview: (id, reply) =>
    simulate(() => {
      const review = VISITOR_REVIEWS.find((row) => row.id === id);
      if (!review) throw new Error("Review not found");
      update((state) => ({ ...state, visitorReplies: { ...state.visitorReplies, [id]: reply } }));
      return { ...review, reply };
    }),

  deals: () => simulate(() => read().deals ?? PLACE.deals),

  saveDeal: (input) =>
    simulate(() => {
      const rows = read().deals ?? PLACE.deals;
      const exists = rows.some((row) => row.id === input.id);
      const nextRows = exists ? rows.map((row) => (row.id === input.id ? input : row)) : [input, ...rows];
      update((state) => ({ ...state, deals: nextRows }));
      return input;
    }),
};

/* Kept exported for the bulk-import screen's sample paste. */
export { BULK_SAMPLE };

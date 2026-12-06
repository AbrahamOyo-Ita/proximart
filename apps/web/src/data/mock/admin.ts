import type {
  AdminCategory,
  AdminCityRecord,
  AdminDashboard,
  AdminListParams,
  AdminListing,
  AdminPage,
  AdminPlace,
  AdminPlan,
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
  RefundRequest,
  ReportedReview,
  StaffRole,
  SupportTicket,
  VerificationCase,
} from "@proximart/shared";
import type { AdminRepo } from "../types";
import {
  ADMIN_CATEGORIES,
  ADMIN_CITIES,
  ADMIN_PLACES,
  ADMIN_PLANS,
  AGENTS,
  AUDIT_LOG,
  BUSINESS_CLAIMS,
  COMMUNITY_POSTS,
  DISPUTES,
  FEATURE_FLAGS,
  FREE_TIER,
  FRAUD_REPORTS,
  INTEGRITY_EVENTS,
  LISTINGS,
  PAYMENTS,
  PAY_TRANSACTIONS,
  PAY_WALLET,
  PROMOTIONS,
  RECONCILIATION,
  REFUND_REQUESTS,
  REPORTED_REVIEWS,
  STAFF,
  SUPPORT_TICKETS,
  TRANSACTIONS,
  USERS,
  USER_ACTIVITY,
  USER_SESSIONS,
  VERIFICATION_CASES,
  buildKpis,
} from "./admin-data";
import { DEMO_NOW } from "./random";
import { simulate } from "./utils";

/**
 * Admin repository over fixtures plus user-owned writes.
 *
 * Two things are deliberate. Every write appends an audit entry — the audit log
 * is not a screen someone remembers to update, it is a side effect of the write.
 * And every list goes through one paginate/sort/filter helper, so the data table
 * behaves identically on all twenty screens.
 */

const KEY = "proximart.admin.v1";
const TODAY = DEMO_NOW;

type State = {
  userStatus: Record<string, { status: AdminUser["status"]; reason: string; at: string }>;
  mfaReset: Record<string, string>;
  docViews: { case_id: string; document_id: string; actor: string; role: StaffRole; reason: string; at: string }[];
  verification: Record<string, { status: VerificationCase["status"]; reason: string; by: string; at: string }>;
  claims: Record<string, { status: BusinessClaim["status"]; call_verified: boolean }>;
  listings: Record<string, { status: AdminListing["status"]; reason: string }>;
  txStatus: Record<string, string>;
  refunds: Record<string, { status: RefundRequest["status"]; amount_kobo: number; note: string; by: string }>;
  pay: Record<string, PayTransaction["status"]>;
  reviews: Record<string, ReportedReview["status"]>;
  disputes: Record<
    string,
    {
      status: DisputeCase["status"];
      assigned_to?: string | null;
      messages_reason?: string;
      decision?: DisputeCase["decision"];
    }
  >;
  reports: Record<string, FraudReport["status"]>;
  tickets: Record<string, { status?: SupportTicket["status"]; extra: SupportTicket["messages"] }>;
  places: Record<string, AdminPlace>;
  categories: AdminCategory[];
  cities: AdminCityRecord[];
  plans: AdminPlan[];
  integrity: IntegrityEvent[];
  promotions: Record<string, PromotionSubmission["status"]>;
  posts: Record<string, CommunityPost["status"]>;
  agents: Record<string, AgentRecord>;
  flags: Record<string, FeatureFlag>;
  audit: AuditEntry[];
};

const EMPTY: State = {
  userStatus: {},
  mfaReset: {},
  docViews: [],
  verification: {},
  claims: {},
  listings: {},
  txStatus: {},
  refunds: {},
  pay: {},
  reviews: {},
  disputes: {},
  reports: {},
  tickets: {},
  places: {},
  categories: ADMIN_CATEGORIES,
  cities: ADMIN_CITIES,
  plans: ADMIN_PLANS,
  integrity: INTEGRITY_EVENTS,
  promotions: {},
  posts: {},
  agents: {},
  flags: {},
  audit: AUDIT_LOG,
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
    // A full quota must not break a moderation action.
  }
}

let auditSequence = 0;

function appendAudit(
  state: State,
  entry: Omit<AuditEntry, "id" | "at" | "ip" | "before" | "after"> & {
    before?: Record<string, unknown>;
    after?: Record<string, unknown>;
  },
): State {
  auditSequence += 1;
  const record: AuditEntry = {
    id: `au-new-${Date.now().toString(36)}-${auditSequence}`,
    at: new Date().toISOString(),
    ip: "102.89.41.7",
    before: entry.before ?? {},
    after: entry.after ?? {},
    ...entry,
  };
  return { ...state, audit: [record, ...state.audit] };
}

function mutate(fn: (state: State) => State): State {
  const next = fn(read());
  write(next);
  return next;
}

/* ------------------------------------------------------------ list helper */

function encodeCursor(offset: number): string {
  return `c${offset}`;
}
function decodeCursor(cursor?: string | null): number {
  if (!cursor) return 0;
  const parsed = Number(cursor.replace(/^c/, ""));
  return Number.isFinite(parsed) && parsed >= 0 ? parsed : 0;
}

function field<T>(row: T, path: string): unknown {
  return path.split(".").reduce<unknown>((current, key) => {
    if (current && typeof current === "object") return (current as Record<string, unknown>)[key];
    return undefined;
  }, row);
}

export function paginateAdmin<T>(
  rows: T[],
  params: AdminListParams = {},
  search: (row: T, query: string) => boolean = () => true,
): AdminPage<T> {
  let filtered = rows;

  if (params.query) {
    const query = params.query.toLowerCase();
    filtered = filtered.filter((row) => search(row, query));
  }
  if (params.city) {
    filtered = filtered.filter((row) => field(row, "city") === params.city);
  }
  for (const [key, value] of Object.entries(params.filters ?? {})) {
    if (!value) continue;
    filtered = filtered.filter((row) => {
      const actual = field(row, key);
      if (Array.isArray(actual)) return actual.map(String).includes(value);
      return String(actual) === value;
    });
  }

  if (params.sort) {
    const direction = params.direction === "asc" ? 1 : -1;
    filtered = [...filtered].sort((a, b) => {
      const left = field(a, params.sort!);
      const right = field(b, params.sort!);
      if (typeof left === "number" && typeof right === "number") return (left - right) * direction;
      return String(left ?? "").localeCompare(String(right ?? "")) * direction;
    });
  }

  const limit = Math.min(params.limit ?? 20, 100);
  const offset = decodeCursor(params.cursor);
  const items = filtered.slice(offset, offset + limit);
  const nextOffset = offset + items.length;

  return {
    items,
    next_cursor: nextOffset < filtered.length ? encodeCursor(nextOffset) : null,
    total: filtered.length,
  };
}

const matches =
  (keys: string[]) =>
  <T,>(row: T, query: string) =>
    keys.some((key) => String(field(row, key) ?? "").toLowerCase().includes(query));

/* ------------------------------------------------------------------ users */

function userFromState(state: State, user: AdminUser): AdminUser {
  const override = state.userStatus[user.id];
  return {
    ...user,
    status: override?.status ?? user.status,
    mfa_enabled: state.mfaReset[user.id] ? false : user.mfa_enabled,
  };
}

const dashboard = (): AdminDashboard => {
  const kpis = buildKpis();
  return {
    kpis,
    attention: [
      { id: "a-1", kind: "stuck_purchase", title: "4 Pay purchases stuck", detail: "Oldest is 6 hours old — requery or reverse.", href: "/admin/pay?tab=stuck", city: null, priority: "high", age_hours: 6 },
      { id: "a-2", kind: "dispute", title: "2 disputes past half their SLA", detail: "RC-2202 and RC-2204 are unassigned.", href: "/admin/disputes", city: "calabar", priority: "high", age_hours: 20 },
      { id: "a-3", kind: "verification", title: "11 verification cases waiting", detail: "Oldest submitted 4 days ago.", href: "/admin/verification", city: null, priority: "medium", age_hours: 96 },
      { id: "a-4", kind: "refund", title: "3 refunds awaiting Finance", detail: "One is a partial refund on a duplicate charge.", href: "/admin/payments?tab=refunds", city: null, priority: "medium", age_hours: 12 },
      { id: "a-5", kind: "reported_listing", title: "7 listings with open reports", detail: "One iPhone has 4 reports.", href: "/admin/listings", city: "uyo", priority: "low", age_hours: 30 },
      { id: "a-6", kind: "ticket", title: "2 support tickets breaching SLA", detail: "Both are payment failures.", href: "/admin/support", city: null, priority: "high", age_hours: 5 },
    ],
    bookings_by_status: [
      { status: "pending", count: 4 },
      { status: "confirmed", count: 9 },
      { status: "in progress", count: 3 },
      { status: "completed", count: 14 },
      { status: "cancelled", count: 2 },
    ],
    orders_by_status: [
      { status: "awaiting", count: 3 },
      { status: "confirmed", count: 6 },
      { status: "preparing", count: 4 },
      { status: "ready", count: 5 },
      { status: "delivered", count: 17 },
    ],
    city_split: [
      { city: "calabar", users: USERS.filter((user) => user.city === "calabar").length, providers: 14, gmv_kobo: 18_400_000 },
      { city: "uyo", users: USERS.filter((user) => user.city === "uyo").length, providers: 9, gmv_kobo: 11_200_000 },
    ],
  };
};

export const mockAdminRepo: AdminRepo = {
  dashboard: () => simulate(() => dashboard()),

  users: (params) =>
    simulate(() => {
      const state = read();
      return paginateAdmin(USERS.map((user) => userFromState(state, user)), params, matches(["name", "phone", "email", "id"]));
    }),

  user: (id) =>
    simulate(() => {
      const state = read();
      const user = USERS.find((row) => row.id === id);
      if (!user) return null;
      return {
        user: userFromState(state, user),
        sessions: USER_SESSIONS,
        activity: USER_ACTIVITY,
      };
    }),

  updateUserStatus: (input) =>
    simulate(() => {
      const user = USERS.find((row) => row.id === input.id);
      if (!user) throw new Error("User not found");
      const at = new Date().toISOString();
      const state = mutate((current) => {
        const next = {
          ...current,
          userStatus: {
            ...current.userStatus,
            [input.id]: { status: input.status, reason: input.reason, at },
          },
        };
        return appendAudit(next, {
          actor: input.actor,
          role: input.role,
          action: `user.${input.status}`,
          record_type: "user",
          record_label: `${user.name} · ${user.id}`,
          reason: input.reason,
          before: { status: user.status },
          after: { status: input.status },
        });
      });
      return userFromState(state, user);
    }),

  resetMfa: (input) =>
    simulate(() => {
      const user = USERS.find((row) => row.id === input.id);
      if (!user) throw new Error("User not found");
      const state = mutate((current) => {
        const next = { ...current, mfaReset: { ...current.mfaReset, [input.id]: new Date().toISOString() } };
        return appendAudit(next, {
          actor: input.actor,
          role: input.role,
          action: "user.reset_mfa",
          record_type: "user",
          record_label: `${user.name} · ${user.id}`,
          reason: input.reason,
          before: { mfa_enabled: user.mfa_enabled },
          after: { mfa_enabled: false },
        });
      });
      return userFromState(state, user);
    }),

  recommendBan: (input) =>
    simulate(() => {
      const user = USERS.find((row) => row.id === input.id);
      if (!user) throw new Error("User not found");
      const state = mutate((current) => appendAudit(current, {
        actor: input.actor,
        role: input.role,
        action: "user.recommend_ban",
        record_type: "user",
        record_label: `${user.name} · ${user.id}`,
        reason: input.reason,
        before: { flags: user.flags },
        after: { flags: [...new Set([...user.flags, "ban_recommended"])] },
      }));
      return { ...userFromState(state, user), flags: [...new Set([...user.flags, "ban_recommended"])] };
    }),

  verificationCases: (params) =>
    simulate(() => {
      const state = read();
      const rows = VERIFICATION_CASES.map((item) => {
        const decision = state.verification[item.id];
        return decision
          ? { ...item, status: decision.status, decision_reason: decision.reason, decided_by: decision.by, decided_at: decision.at }
          : item;
      });
      return paginateAdmin(rows, params, matches(["user_name", "id", "type"]));
    }),

  verificationCase: (id) =>
    simulate(() => {
      const state = read();
      const item = VERIFICATION_CASES.find((row) => row.id === id);
      if (!item) return null;
      const decision = state.verification[id];
      return decision ? { ...item, status: decision.status, decision_reason: decision.reason, decided_by: decision.by, decided_at: decision.at } : item;
    }),

  logDocumentView: (input) =>
    simulate(() => {
      const at = new Date().toISOString();
      mutate((state) =>
        appendAudit(
          { ...state, docViews: [...state.docViews, { ...input, at }] },
          {
            actor: input.actor,
            role: input.role,
            action: visaLabel(input.document_id),
            record_type: "verification_case",
            record_label: `${input.case_id} · ${input.document_id}`,
            reason: input.reason,
            after: { viewed: true },
          },
        ),
      );
      return { logged: true as const, at };
    }),

  decideVerification: (input) =>
    simulate(() => {
      const item = VERIFICATION_CASES.find((row) => row.id === input.id);
      if (!item) throw new Error("Case not found");
      const at = new Date().toISOString();
      const state = mutate((current) =>
        appendAudit(
          {
            ...current,
            verification: {
              ...current.verification,
              [input.id]: { status: input.decision === "approve" ? "approved" : "rejected", reason: input.reason, by: input.actor, at },
            },
          },
          {
            actor: input.actor,
            role: input.role,
            action: `verification.${input.decision}`,
            record_type: "verification_case",
            record_label: `${item.user_name} · ${item.id}`,
            reason: input.reason,
            before: { status: "pending" },
            after: { status: input.decision === "approve" ? "approved" : "rejected" },
          },
        ),
      );
      return {
        ...item,
        status: input.decision === "approve" ? "approved" : "rejected",
        decision_reason: input.reason,
        decided_by: state.verification[input.id]?.by ?? input.actor,
        decided_at: at,
      };
    }),

  claims: (params) =>
    simulate(() => {
      const state = read();
      const rows = BUSINESS_CLAIMS.map((claim) => {
        const override = state.claims[claim.id];
        return override ? { ...claim, status: override.status, call_verified: override.call_verified } : claim;
      });
      return paginateAdmin(rows, params, matches(["place_name", "claimant_name", "phone"]));
    }),

  decideClaim: (input) =>
    simulate(() => {
      const claim = BUSINESS_CLAIMS.find((row) => row.id === input.id);
      if (!claim) throw new Error("Claim not found");
      const state = mutate((current) =>
        appendAudit(
          {
            ...current,
            claims: {
              ...current.claims,
              [input.id]: {
                status: input.decision === "approve" ? "approved" : "rejected",
                call_verified: input.call_verified,
              },
            },
          },
          {
            actor: input.actor,
            role: input.role,
            action: `claim.${input.decision}`,
            record_type: "business_claim",
            record_label: `${claim.place_name} · ${claim.id}`,
            reason: input.reason,
            before: { status: claim.status },
            after: { status: input.decision === "approve" ? "approved" : "rejected" },
          },
        ),
      );
      return {
        ...claim,
        status: input.decision === "approve" ? "approved" : "rejected",
        call_verified: state.claims[input.id]?.call_verified ?? input.call_verified,
      };
    }),

  listings: (params) =>
    simulate(() => {
      const state = read();
      const rows = LISTINGS.map((listing) => {
        const override = state.listings[listing.id];
        return override ? { ...listing, status: override.status, reason: override.reason } : listing;
      });
      return paginateAdmin(rows, params, matches(["title", "seller_name", "id"]));
    }),

  removeListing: (input) =>
    simulate(() => {
      const listing = LISTINGS.find((row) => row.id === input.id);
      if (!listing) throw new Error("Listing not found");
      mutate((current) =>
        appendAudit(
          {
            ...current,
            listings: { ...current.listings, [input.id]: { status: "removed", reason: input.reason } },
          },
          {
            actor: input.actor,
            role: input.role,
            action: "listing.remove",
            record_type: "listing",
            record_label: `${listing.title} · ${listing.id}`,
            reason: input.reason,
            before: { status: listing.status },
            after: { status: "removed" },
          },
        ),
      );
      return { ...listing, status: "removed" as const, reason: input.reason };
    }),

  restoreListing: (input) =>
    simulate(() => {
      const listing = LISTINGS.find((row) => row.id === input.id);
      if (!listing) throw new Error("Listing not found");
      mutate((current) =>
        appendAudit(
          { ...current, listings: { ...current.listings, [input.id]: { status: "live", reason: input.reason } } },
          {
            actor: input.actor,
            role: input.role,
            action: "listing.restore",
            record_type: "listing",
            record_label: `${listing.title} · ${listing.id}`,
            reason: input.reason,
            before: { status: listing.status },
            after: { status: "live" },
          },
        ),
      );
      return { ...listing, status: "live" as const };
    }),

  transactions: (params) =>
    simulate(() => {
      const state = read();
      const rows = TRANSACTIONS.map((row) => (state.txStatus[row.id] ? { ...row, status: state.txStatus[row.id]! } : row));
      return paginateAdmin(rows, params, matches(["reference", "customer_name", "provider_name"]));
    }),

  forceTransactionState: (input) =>
    simulate(() => {
      const tx = TRANSACTIONS.find((row) => row.id === input.id);
      if (!tx) throw new Error("Transaction not found");
      mutate((current) =>
        appendAudit(
          { ...current, txStatus: { ...current.txStatus, [input.id]: input.status } },
          {
            actor: input.actor,
            role: input.role,
            action: "transaction.force_state",
            record_type: "transaction",
            record_label: `${tx.reference} · ${tx.kind}`,
            reason: input.reason,
            before: { status: tx.status },
            after: { status: input.status },
          },
        ),
      );
      return {
        ...tx,
        status: input.status,
        timeline: [...tx.timeline, { at: new Date().toISOString(), label: `Forced to ${input.status}`, actor: input.actor }],
      };
    }),

  payments: (params) => simulate(() => paginateAdmin(PAYMENTS, params, matches(["reference", "customer_name", "method"]))),

  payment: (id) => simulate(() => PAYMENTS.find((row) => row.id === id) ?? null),

  refunds: (params) =>
    simulate(() => {
      const state = read();
      const rows = REFUND_REQUESTS.map((refund) => {
        const override = state.refunds[refund.id];
        return override
          ? { ...refund, status: override.status, amount_kobo: override.amount_kobo, decided_by: override.by, decision_note: override.note }
          : refund;
      });
      return paginateAdmin(rows, params, matches(["payment_reference", "reason", "id"]));
    }),

  decideRefund: (input) =>
    simulate(() => {
      const refund = REFUND_REQUESTS.find((row) => row.id === input.id);
      if (!refund) throw new Error("Refund not found");
      const amount = input.amount_kobo ?? refund.amount_kobo;
      const refundable = refund.original_kobo - refund.already_refunded_kobo;
      if (amount > refundable) {
        throw Object.assign(
          new Error(`You cannot refund ₦${amount / 100} — only ₦${refundable / 100} is left on this payment.`),
          { code: "server" },
        );
      }
      const state = mutate((current) =>
        appendAudit(
          {
            ...current,
            refunds: {
              ...current.refunds,
              [input.id]: {
                status: input.decision === "approve" ? "approved" : "rejected",
                amount_kobo: amount,
                note: input.reason,
                by: input.actor,
              },
            },
          },
          {
            actor: input.actor,
            role: input.role,
            action: `refund.${input.decision}`,
            record_type: "refund_request",
            record_label: `${refund.payment_reference} · ${refund.id}`,
            reason: input.reason,
            before: { status: "pending", amount_kobo: refund.amount_kobo },
            after: { status: input.decision === "approve" ? "approved" : "rejected", amount_kobo: amount },
          },
        ),
      );
      return {
        ...refund,
        status: input.decision === "approve" ? "approved" : "rejected",
        amount_kobo: amount,
        decision_note: input.reason,
        decided_by: state.refunds[input.id]?.by ?? input.actor,
      };
    }),

  payTransactions: (params) =>
    simulate(() => {
      const state = read();
      const rows = PAY_TRANSACTIONS.map((row) => (state.pay[row.id] ? { ...row, status: state.pay[row.id]! } : row));
      return paginateAdmin(rows, params, matches(["reference", "product", "target", "provider"]));
    }),

  requeryPay: (input) =>
    simulate(() => {
      const tx = PAY_TRANSACTIONS.find((row) => row.id === input.id);
      if (!tx) throw new Error("Transaction not found");
      mutate((current) =>
        appendAudit(
          { ...current, pay: { ...current.pay, [input.id]: "successful" } },
          {
            actor: input.actor,
            role: input.role,
            action: "pay.requery",
            record_type: "pay_transaction",
            record_label: `${tx.reference} · ${tx.product}`,
            reason: input.reason,
            before: { status: tx.status },
            after: { status: "successful" },
          },
        ),
      );
      return { ...tx, status: "successful" as const };
    }),

  refundPay: (input) =>
    simulate(() => {
      const tx = PAY_TRANSACTIONS.find((row) => row.id === input.id);
      if (!tx) throw new Error("Transaction not found");
      if (tx.status === "reversed") throw Object.assign(new Error("This purchase is already reversed."), { code: "server" });
      mutate((current) =>
        appendAudit(
          { ...current, pay: { ...current.pay, [input.id]: "reversed" } },
          {
            actor: input.actor,
            role: input.role,
            action: "pay.refund",
            record_type: "pay_transaction",
            record_label: `${tx.reference} · ${tx.product}`,
            reason: input.reason,
            before: { status: tx.status },
            after: { status: "reversed" },
          },
        ),
      );
      return { ...tx, status: "reversed" as const };
    }),

  reconciliation: () => simulate(() => ({ rows: RECONCILIATION, wallet: PAY_WALLET })),

  reportedReviews: (params) =>
    simulate(() => {
      const state = read();
      const rows = REPORTED_REVIEWS.map((review) => {
        const override = state.reviews[review.id];
        return override ? { ...review, status: override } : review;
      });
      return paginateAdmin(rows, params, matches(["author", "subject", "body"]));
    }),

  decideReview: (input) =>
    simulate(() => {
      const review = REPORTED_REVIEWS.find((row) => row.id === input.id);
      if (!review) throw new Error("Review not found");
      mutate((current) =>
        appendAudit(
          { ...current, reviews: { ...current.reviews, [input.id]: input.decision === "remove" ? "removed" : "kept" } },
          {
            actor: input.actor,
            role: input.role,
            action: `review.${input.decision}`,
            record_type: "review",
            record_label: `${review.author} → ${review.subject}`,
            reason: input.reason,
            before: { status: review.status },
            after: { status: input.decision === "remove" ? "removed" : "kept" },
          },
        ),
      );
      return { ...review, status: input.decision === "remove" ? ("removed" as const) : ("kept" as const) };
    }),

  disputes: (params) =>
    simulate(() => {
      const state = read();
      const rows = DISPUTES.map((dispute) => {
        const override = state.disputes[dispute.id];
        if (!override) return dispute;
        return {
          ...dispute,
          status: override.status,
          assigned_to: override.assigned_to ?? dispute.assigned_to,
          decision: override.decision ?? dispute.decision,
        };
      });
      return paginateAdmin(rows, params, matches(["reference", "subject", "customer_name", "provider_name"]));
    }),

  dispute: (id) =>
    simulate(() => {
      const dispute = DISPUTES.find((row) => row.id === id);
      if (!dispute) return null;
      const override = read().disputes[id];
      return override
        ? { ...dispute, status: override.status, assigned_to: override.assigned_to ?? dispute.assigned_to, decision: override.decision ?? dispute.decision }
        : dispute;
    }),

  assignDispute: (input) =>
    simulate(() => {
      const dispute = DISPUTES.find((row) => row.id === input.id);
      if (!dispute) throw new Error("Dispute not found");
      mutate((current) =>
        appendAudit(
          {
            ...current,
            disputes: {
              ...current.disputes,
              [input.id]: { ...current.disputes[input.id], status: dispute.status, assigned_to: input.assignee },
            },
          },
          {
            actor: input.actor,
            role: input.role,
            action: "dispute.assign",
            record_type: "dispute",
            record_label: dispute.reference,
            reason: input.assignee ? `Assigned to ${input.assignee}` : "Unassigned",
            before: { assigned_to: dispute.assigned_to },
            after: { assigned_to: input.assignee },
          },
        ),
      );
      return { ...dispute, assigned_to: input.assignee };
    }),

  accessDisputeMessages: (input) =>
    simulate(() => {
      const dispute = DISPUTES.find((row) => row.id === input.id);
      if (!dispute) throw new Error("Dispute not found");
      const at = new Date().toISOString();
      mutate((state) =>
        appendAudit(
          { ...state, disputes: { ...state.disputes, [input.id]: { ...state.disputes[input.id], status: dispute.status, messages_reason: input.reason } } },
          {
            actor: input.actor,
            role: input.role,
            action: "dispute.messages.access",
            record_type: "dispute",
            record_label: dispute.reference,
            reason: input.reason,
            after: { messages_viewed: true },
          },
        ),
      );
      return { messages: dispute.messages, reason: input.reason, at };
    }),

  decideDispute: (input) =>
    simulate(() => {
      const dispute = DISPUTES.find((row) => row.id === input.id);
      if (!dispute) throw new Error("Dispute not found");
      const decision = { outcome: input.outcome, note: input.note, amount_kobo: input.amount_kobo, at: new Date().toISOString() };
      mutate((current) =>
        appendAudit(
          { ...current, disputes: { ...current.disputes, [input.id]: { ...current.disputes[input.id], status: "decided", assigned_to: dispute.assigned_to, decision } } },
          {
            actor: input.actor,
            role: input.role,
            action: "dispute.decide",
            record_type: "dispute",
            record_label: dispute.reference,
            reason: input.note,
            before: { status: dispute.status },
            after: { status: "decided", outcome: input.outcome, amount_kobo: input.amount_kobo },
          },
        ),
      );
      return { ...dispute, status: "decided" as const, decision };
    }),

  reports: (params) =>
    simulate(() => {
      const state = read();
      const rows = FRAUD_REPORTS.map((report) => (state.reports[report.id] ? { ...report, status: state.reports[report.id]! } : report));
      return paginateAdmin(rows, params, matches(["subject", "detail", "reporter"]));
    }),

  decideReport: (input) =>
    simulate(() => {
      const report = FRAUD_REPORTS.find((row) => row.id === input.id);
      if (!report) throw new Error("Report not found");
      mutate((current) =>
        appendAudit(
          { ...current, reports: { ...current.reports, [input.id]: input.status } },
          {
            actor: input.actor,
            role: input.role,
            action: `report.${input.status}`,
            record_type: "fraud_report",
            record_label: `${report.subject} · ${report.id}`,
            reason: input.reason,
            before: { status: report.status },
            after: { status: input.status },
          },
        ),
      );
      return { ...report, status: input.status };
    }),

  tickets: (params) =>
    simulate(() => {
      const state = read();
      const rows = SUPPORT_TICKETS.map((ticket) => {
        const override = state.tickets[ticket.id];
        if (!override) return ticket;
        return {
          ...ticket,
          status: override.status ?? ticket.status,
          messages: [...ticket.messages, ...override.extra],
        };
      });
      return paginateAdmin(rows, params, matches(["subject", "requester", "reference"]));
    }),

  ticket: (id) =>
    simulate(() => {
      const ticket = SUPPORT_TICKETS.find((row) => row.id === id);
      if (!ticket) return null;
      const override = read().tickets[id];
      return override ? { ...ticket, status: override.status ?? ticket.status, messages: [...ticket.messages, ...override.extra] } : ticket;
    }),

  replyTicket: (input) =>
    simulate(() => {
      const ticket = SUPPORT_TICKETS.find((row) => row.id === input.id);
      if (!ticket) throw new Error("Ticket not found");
      const message = { id: `msg-${Date.now()}`, at: new Date().toISOString(), from: "staff" as const, body: input.body, internal: false };
      const state = mutate((current) => {
        const existing = current.tickets[input.id] ?? { status: ticket.status, extra: [] };
        const next = {
          ...current,
          tickets: {
            ...current.tickets,
            [input.id]: { status: existing.status === "new" ? "open" : existing.status, extra: [...existing.extra, message] },
          },
        };
        return appendAudit(next, {
          actor: input.actor,
          role: input.role,
          action: "ticket.reply",
          record_type: "support_ticket",
          record_label: ticket.reference,
          reason: "Replied to the customer",
          after: { message: input.body.slice(0, 80) },
        });
      });
      const stored = state.tickets[input.id]!;
      return { ...ticket, status: stored.status ?? ticket.status, messages: [...ticket.messages, ...stored.extra] };
    }),

  addTicketNote: (input) =>
    simulate(() => {
      const ticket = SUPPORT_TICKETS.find((row) => row.id === input.id);
      if (!ticket) throw new Error("Ticket not found");
      const note = { id: `note-${Date.now()}`, at: new Date().toISOString(), from: "staff" as const, body: input.body, internal: true };
      const state = mutate((current) => {
        const existing = current.tickets[input.id] ?? { status: ticket.status, extra: [] };
        return appendAudit(
          { ...current, tickets: { ...current.tickets, [input.id]: { ...existing, extra: [...existing.extra, note] } } },
          {
            actor: input.actor,
            role: input.role,
            action: "ticket.note",
            record_type: "support_ticket",
            record_label: ticket.reference,
            reason: "Internal note",
            after: { note: input.body.slice(0, 80) },
          },
        );
      });
      return { ...ticket, messages: [...ticket.messages, ...(state.tickets[input.id]?.extra ?? [])] };
    }),

  setTicketStatus: (input) =>
    simulate(() => {
      const ticket = SUPPORT_TICKETS.find((row) => row.id === input.id);
      if (!ticket) throw new Error("Ticket not found");
      const state = mutate((current) => {
        const existing = current.tickets[input.id] ?? { status: ticket.status, extra: [] };
        return appendAudit(
          { ...current, tickets: { ...current.tickets, [input.id]: { ...existing, status: input.status } } },
          {
            actor: input.actor,
            role: input.role,
            action: "ticket.status",
            record_type: "support_ticket",
            record_label: ticket.reference,
            reason: `Status set to ${input.status}`,
            before: { status: ticket.status },
            after: { status: input.status },
          },
        );
      });
      return { ...ticket, status: state.tickets[input.id]?.status ?? input.status };
    }),

  places: (params) =>
    simulate(() => {
      const state = read();
      const rows = ADMIN_PLACES.map((place) => state.places[place.id] ?? place);
      return paginateAdmin(rows, params, matches(["name", "area", "category"]));
    }),

  savePlace: (input) =>
    simulate(() => {
      mutate((current) =>
        appendAudit(
          { ...current, places: { ...current.places, [input.place.id]: input.place } },
          {
            actor: input.actor,
            role: input.role,
            action: "place.update",
            record_type: "place",
            record_label: input.place.name,
            reason: "Place details updated",
            after: { status: input.place.status },
          },
        ),
      );
      return input.place;
    }),

  categories: () => simulate(() => read().categories),
  saveCategory: (input) =>
    simulate(() => {
      mutate((state) => {
        const exists = state.categories.some((row) => row.id === input.category.id);
        const next = exists
          ? state.categories.map((row) => (row.id === input.category.id ? input.category : row))
          : [...state.categories, input.category];
        return appendAudit({ ...state, categories: next }, {
          actor: input.actor,
          role: input.role,
          action: "category.update",
          record_type: "category",
          record_label: input.category.name,
          reason: "Category edited",
        });
      });
      return input.category;
    }),
  reorderCategories: (input) =>
    simulate(() => {
      const state = mutate((current) => ({
        ...current,
        categories: input.ids
          .map((id, index) => {
            const row = current.categories.find((item) => item.id === id);
            return row ? { ...row, order: index } : null;
          })
          .filter((row): row is AdminCategory => row !== null),
      }));
      return state.categories;
    }),

  cities: () => simulate(() => read().cities),
  saveCity: (input) =>
    simulate(() => {
      mutate((state) => appendAudit(
        { ...state, cities: state.cities.map((row) => (row.id === input.city.id ? input.city : row)) },
        { actor: input.actor, role: input.role, action: "city.update", record_type: "city", record_label: input.city.name, reason: "City edited" },
      ));
      return input.city;
    }),

  plans: () => simulate(() => read().plans),
  savePlan: (input) =>
    simulate(() => {
      mutate((state) => appendAudit(
        { ...state, plans: state.plans.map((row) => (row.id === input.plan.id ? input.plan : row)) },
        {
          actor: input.actor,
          role: input.role,
          action: "plan.update",
          record_type: "plan",
          record_label: input.plan.name,
          reason: "Plan pricing edited",
          before: { price_kobo: state.plans.find((row) => row.id === input.plan.id)?.price_kobo ?? 0 },
          after: { price_kobo: input.plan.price_kobo },
        },
      ));
      return input.plan;
    }),

  integrityEvents: (userId) =>
    simulate(() => {
      const rows = read().integrity;
      return userId ? rows.filter((row) => row.user_id === userId) : rows;
    }),

  addIntegrityEvent: (input) =>
    simulate(() => {
      const event: IntegrityEvent = {
        id: `ie-${Date.now().toString(36)}`,
        user_id: input.user_id,
        user_name: USERS.find((user) => user.id === input.user_id)?.name ?? input.user_id,
        delta: input.delta,
        reason: input.reason,
        decision_ref: input.decision_ref,
        at: new Date().toISOString(),
        by: input.actor,
      };
      mutate((state) => appendAudit(
        { ...state, integrity: [event, ...state.integrity] },
        {
          actor: input.actor,
          role: input.role,
          action: "integrity.event_add",
          record_type: "integrity_event",
          record_label: `${event.user_name} · ${event.decision_ref}`,
          reason: input.reason,
          after: { delta: input.delta },
        },
      ));
      return event;
    }),

  promotions: (params) =>
    simulate(() => {
      const state = read();
      const rows = PROMOTIONS.map((promo) => (state.promotions[promo.id] ? { ...promo, status: state.promotions[promo.id]! } : promo));
      return paginateAdmin(rows, params, matches(["title", "store_name"]));
    }),

  decidePromotion: (input) =>
    simulate(() => {
      const promo = PROMOTIONS.find((row) => row.id === input.id);
      if (!promo) throw new Error("Promotion not found");
      mutate((state) => appendAudit(
        { ...state, promotions: { ...state.promotions, [input.id]: input.decision === "approve" ? "approved" : "rejected" } },
        {
          actor: input.actor,
          role: input.role,
          action: `promotion.${input.decision}`,
          record_type: "promotion",
          record_label: promo.title,
          reason: input.reason,
          before: { status: promo.status },
          after: { status: input.decision === "approve" ? "approved" : "rejected" },
        },
      ));
      return { ...promo, status: input.decision === "approve" ? ("approved" as const) : ("rejected" as const) };
    }),

  communityPosts: (params) =>
    simulate(() => {
      const state = read();
      const rows = COMMUNITY_POSTS.map((post) => (state.posts[post.id] ? { ...post, status: state.posts[post.id]! } : post));
      return paginateAdmin(rows, params, matches(["author", "body"]));
    }),

  moderatePost: (input) =>
    simulate(() => {
      const post = COMMUNITY_POSTS.find((row) => row.id === input.id);
      if (!post) throw new Error("Post not found");
      mutate((state) => appendAudit(
        { ...state, posts: { ...state.posts, [input.id]: input.status } },
        {
          actor: input.actor,
          role: input.role,
          action: `community.${input.status}`,
          record_type: "community_post",
          record_label: `${post.author} · ${post.id}`,
          reason: input.reason,
          before: { status: post.status },
          after: { status: input.status },
        },
      ));
      return { ...post, status: input.status };
    }),

  agents: () =>
    simulate(() => {
      const overrides = read().agents;
      const merged = AGENTS.map((agent) => overrides[agent.id] ?? agent);
      const extra = Object.values(overrides).filter((agent) => !AGENTS.some((row) => row.id === agent.id));
      return [...merged, ...extra];
    }),
  saveAgent: (input) =>
    simulate(() => {
      mutate((state) => appendAudit(
        { ...state, agents: { ...state.agents, [input.agent.id]: input.agent } },
        { actor: input.actor, role: input.role, action: "agent.update", record_type: "agent", record_label: input.agent.name, reason: "Agent record updated" },
      ));
      return input.agent;
    }),

  flags: () => simulate(() => (Object.keys(read().flags).length > 0 ? Object.values(read().flags) : FEATURE_FLAGS)),

  saveFlag: (input) =>
    simulate(() => {
      const before = FEATURE_FLAGS.find((row) => row.id === input.flag.id);
      mutate((state) => appendAudit(
        { ...state, flags: { ...state.flags, [input.flag.id]: { ...input.flag, updated_at: TODAY, updated_by: input.actor } } },
        {
          actor: input.actor,
          role: input.role,
          action: "flag.update",
          record_type: "feature_flag",
          record_label: input.flag.key,
          reason: input.reason,
          before: { enabled: before?.enabled ?? false, rollout_percent: before?.rollout_percent ?? 0 },
          after: { enabled: input.flag.enabled, rollout_percent: input.flag.rollout_percent },
        },
      ));
      return { ...input.flag, updated_at: TODAY, updated_by: input.actor };
    }),

  freeTier: () => simulate(() => FREE_TIER as FreeTierMetric[]),

  audit: (params) =>
    simulate(() => {
      const rows = read().audit;
      return paginateAdmin(rows, params, matches(["actor", "action", "record_label", "reason"]));
    }),
};

/** The audit action label for a document view. Every view is an event. */
function visaLabel(documentId: string): string {
  return `verification.document_view:${documentId}`;
}

export { STAFF };

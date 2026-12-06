"use client";

import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { can, type AdminListParams, type AdminRange, type Permission, type StaffRole } from "@proximart/shared";
import { repositories } from "@/data";
import { STAFF } from "@/data/mock/admin-data";
import { queryKeys } from "../query-keys";
import { useAdminStore } from "@/stores/admin-store";

const STAFF_NAMES: Record<StaffRole, string> = {
  support: "Kenneth Etim",
  verification: "Halima Yusuf",
  moderator: "Femi Adeyemi",
  finance: "Ifeoma Nnaji",
  resolution: "Edidiong Udo",
  city_manager: "Bassey Inyang",
  admin: "Amaka Obi",
  super_admin: "Tunde Ogun",
};

export function useAdminActor() {
  const role = useAdminStore((state) => state.staffRole);
  return { actor: STAFF_NAMES[role], role };
}

function useList<T>(key: readonly unknown[], fetcher: (params: AdminListParams) => Promise<T>, params: AdminListParams) {
  return useQuery({
    queryKey: [...key, params],
    queryFn: () => fetcher(params),
    placeholderData: keepPreviousData,
  });
}

type Args<T> = T extends (input: infer I) => Promise<unknown> ? I : never;

/** Every admin write carries the acting staff member and re-reads the console. */
function useAdminWrite<K extends keyof typeof repositories.admin>(method: K, extra?: () => Record<string, unknown>) {
  const { actor, role } = useAdminActor();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (input: Omit<Args<(typeof repositories.admin)[K]>, "actor" | "role">) => {
      const fn = repositories.admin[method] as (value: unknown) => Promise<unknown>;
      return fn({ ...(extra?.() ?? {}), ...input, actor, role });
    },
    onSuccess: () => void queryClient.invalidateQueries({ queryKey: queryKeys.admin.all }),
  });
}

export const useAdminDashboard = (range: AdminRange = "30d") =>
  useQuery({
    queryKey: queryKeys.admin.dashboard(range),
    queryFn: () => repositories.admin.dashboard(range),
    staleTime: 30_000,
  });

export const useAdminUsers = (params: AdminListParams) =>
  useList(queryKeys.admin.users(), (next) => repositories.admin.users(next), params);

export const useAdminUser = (id: string | null) =>
  useQuery({
    queryKey: queryKeys.admin.user(id ?? "none"),
    queryFn: () => repositories.admin.user(id ?? ""),
    enabled: Boolean(id),
  });

export const useUpdateUserStatus = () => useAdminWrite("updateUserStatus");
export const useResetMfa = () => useAdminWrite("resetMfa");
export const useRecommendBan = () => useAdminWrite("recommendBan");

export const useVerificationCases = (params: AdminListParams) =>
  useList(queryKeys.admin.verifications(), (next) => repositories.admin.verificationCases(next), params);

export const useVerificationCase = (id: string | null) =>
  useQuery({
    queryKey: queryKeys.admin.verification(id ?? "none"),
    queryFn: () => repositories.admin.verificationCase(id ?? ""),
    enabled: Boolean(id),
  });

export const useLogDocumentView = () => useAdminWrite("logDocumentView");
export const useDecideVerification = () => useAdminWrite("decideVerification");

export const useClaims = (params: AdminListParams) =>
  useList(queryKeys.admin.claims(), (next) => repositories.admin.claims(next), params);
export const useDecideClaim = () => useAdminWrite("decideClaim");

export const useAdminListings = (params: AdminListParams) =>
  useList(queryKeys.admin.listings(), (next) => repositories.admin.listings(next), params);
export const useRemoveListing = () => useAdminWrite("removeListing");
export const useRestoreListing = () => useAdminWrite("restoreListing");

export const useAdminTransactions = (params: AdminListParams) =>
  useList(queryKeys.admin.transactions(), (next) => repositories.admin.transactions(next), params);
export const useForceTransactionState = () => useAdminWrite("forceTransactionState");

export const useAdminPayments = (params: AdminListParams) =>
  useList(queryKeys.admin.payments(), (next) => repositories.admin.payments(next), params);

export const useRefunds = (params: AdminListParams) =>
  useList(queryKeys.admin.refunds(), (next) => repositories.admin.refunds(next), params);
export const useDecideRefund = () => useAdminWrite("decideRefund");

export const usePayTransactions = (params: AdminListParams) =>
  useList(queryKeys.admin.pay(), (next) => repositories.admin.payTransactions(next), params);
export const useRequeryPay = () => useAdminWrite("requeryPay");
export const useRefundPay = () => useAdminWrite("refundPay");

export const useReconciliation = () =>
  useQuery({ queryKey: queryKeys.admin.reconciliation(), queryFn: () => repositories.admin.reconciliation() });

export const useReportedReviews = (params: AdminListParams) =>
  useList(queryKeys.admin.reviews(), (next) => repositories.admin.reportedReviews(next), params);
export const useDecideReview = () => useAdminWrite("decideReview");

export const useDisputes = (params: AdminListParams) =>
  useList(queryKeys.admin.disputes(), (next) => repositories.admin.disputes(next), params);

export const useDispute = (id: string | null) =>
  useQuery({
    queryKey: queryKeys.admin.dispute(id ?? "none"),
    queryFn: () => repositories.admin.dispute(id ?? ""),
    enabled: Boolean(id),
  });

export const useAssignDispute = () => useAdminWrite("assignDispute");
export function useAccessDisputeMessages() {
  const { actor, role } = useAdminActor();
  return useMutation({
    mutationFn: (input: { id: string; reason: string }) =>
      repositories.admin.accessDisputeMessages({ ...input, actor, role }),
  });
}
export const useDecideDispute = () => useAdminWrite("decideDispute");

export const useFraudReports = (params: AdminListParams) =>
  useList(queryKeys.admin.reports(), (next) => repositories.admin.reports(next), params);
export const useDecideReport = () => useAdminWrite("decideReport");

export const useTickets = (params: AdminListParams) =>
  useList(queryKeys.admin.tickets(), (next) => repositories.admin.tickets(next), params);

export const useTicket = (id: string | null) =>
  useQuery({
    queryKey: queryKeys.admin.ticket(id ?? "none"),
    queryFn: () => repositories.admin.ticket(id ?? ""),
    enabled: Boolean(id),
  });

export const useReplyTicket = () => useAdminWrite("replyTicket");
export const useAddTicketNote = () => useAdminWrite("addTicketNote");
export const useSetTicketStatus = () => useAdminWrite("setTicketStatus");

export const useAdminPlaces = (params: AdminListParams) =>
  useList(queryKeys.admin.places(), (next) => repositories.admin.places(next), params);
export const useSavePlace = () => useAdminWrite("savePlace");

export const useAdminCategories = () =>
  useQuery({ queryKey: queryKeys.admin.categories(), queryFn: () => repositories.admin.categories() });

export function useReorderCategories() {
  const { actor, role } = useAdminActor();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (ids: string[]) => repositories.admin.reorderCategories({ ids, actor, role }),
    onSuccess: (rows) => queryClient.setQueryData(queryKeys.admin.categories(), rows),
  });
}

export const useAdminCities = () =>
  useQuery({ queryKey: queryKeys.admin.cities(), queryFn: () => repositories.admin.cities() });

export const useAdminPlans = () =>
  useQuery({ queryKey: queryKeys.admin.plans(), queryFn: () => repositories.admin.plans() });

export const useSavePlan = () => useAdminWrite("savePlan");

export const useIntegrityEvents = (userId?: string) =>
  useQuery({
    queryKey: queryKeys.admin.integrity(userId ?? "all"),
    queryFn: () => repositories.admin.integrityEvents(userId),
  });

export const useAddIntegrityEvent = () => useAdminWrite("addIntegrityEvent");

export const usePromotions = (params: AdminListParams) =>
  useList(queryKeys.admin.promotions(), (next) => repositories.admin.promotions(next), params);
export const useDecidePromotion = () => useAdminWrite("decidePromotion");

export const useCommunityPosts = (params: AdminListParams) =>
  useList(queryKeys.admin.posts(), (next) => repositories.admin.communityPosts(next), params);
export const useModeratePost = () => useAdminWrite("moderatePost");

export const useAgents = () =>
  useQuery({ queryKey: queryKeys.admin.agents(), queryFn: () => repositories.admin.agents() });

export const useFeatureFlags = () =>
  useQuery({ queryKey: queryKeys.admin.flags(), queryFn: () => repositories.admin.flags() });

export const useSaveFlag = () => useAdminWrite("saveFlag");

export const useFreeTier = () =>
  useQuery({ queryKey: queryKeys.admin.freeTier(), queryFn: () => repositories.admin.freeTier() });

export const useAuditLog = (params: AdminListParams) =>
  useList(queryKeys.admin.audit(), (next) => repositories.admin.audit(next), params);

/* ------------------------------------------------------------- session bits */

/** The staff member whose permissions the console is previewing. */
export function useCurrentStaff() {
  const role = useAdminStore((state) => state.staffRole);
  const city = useAdminStore((state) => state.city);
  const sameRole = STAFF.filter((member) => member.role === role);
  if (sameRole.length <= 1) return sameRole[0] ?? null;
  return sameRole.find((member) => member.city_scope === (city ?? "calabar")) ?? sameRole[0];
}

export function usePermissions() {
  const role = useAdminStore((state) => state.staffRole);
  const city = useAdminStore((state) => state.city);
  const staff = useCurrentStaff();
  const scopeCity = role === "city_manager" ? (city ?? "calabar") : null;
  return {
    role,
    staff,
    scopeCity,
    allows: (permission: Permission) => can(role, permission),
  };
}

export type GlobalSearchResults = {
  users: { id: string; label: string; detail: string; href: string }[];
  listings: { id: string; label: string; detail: string; href: string }[];
  payments: { id: string; label: string; detail: string; href: string }[];
  cases: { id: string; label: string; detail: string; href: string }[];
};

/** Cmd/Ctrl+K: users, listings, payments and cases in one pass. */
export function useGlobalSearch(query: string): GlobalSearchResults {
  const enabled = query.trim().length > 1;
  const users = useQuery({
    queryKey: ["admin", "search", "users", query],
    queryFn: () => repositories.admin.users({ query, limit: 4 }),
    enabled,
  });
  const listings = useQuery({
    queryKey: ["admin", "search", "listings", query],
    queryFn: () => repositories.admin.listings({ query, limit: 3 }),
    enabled,
  });
  const payments = useQuery({
    queryKey: ["admin", "search", "payments", query],
    queryFn: () => repositories.admin.payments({ query, limit: 3 }),
    enabled,
  });
  const cases = useQuery({
    queryKey: ["admin", "search", "cases", query],
    queryFn: () => repositories.admin.disputes({ query, limit: 3 }),
    enabled,
  });

  return {
    users: (users.data?.items ?? []).map((row) => ({
      id: row.id,
      label: row.name,
      detail: `${row.phone} · ${row.city} · ${row.status}`,
      href: `/admin/users?q=${encodeURIComponent(row.name)}`,
    })),
    listings: (listings.data?.items ?? []).map((row) => ({
      id: row.id,
      label: row.title,
      detail: `${row.kind} · ${row.seller_name} · ${row.city}`,
      href: `/admin/listings?q=${encodeURIComponent(row.title)}`,
    })),
    payments: (payments.data?.items ?? []).map((row) => ({
      id: row.id,
      label: row.reference,
      detail: `${row.customer_name} · ${row.status}`,
      href: `/admin/payments?q=${encodeURIComponent(row.reference)}`,
    })),
    cases: (cases.data?.items ?? []).map((row) => ({
      id: row.id,
      label: row.reference,
      detail: `${row.subject} · ${row.status}`,
      href: `/admin/disputes?q=${encodeURIComponent(row.reference)}`,
    })),
  };
}

/** The staff roster, for assignment pickers. */
export function useStaffDirectory() {
  return STAFF;
}

export const useSaveCategory = () => useAdminWrite("saveCategory");
export const useSaveCity = () => useAdminWrite("saveCity");
export const useSaveAgent = () => useAdminWrite("saveAgent");

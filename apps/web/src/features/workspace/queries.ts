"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { Invoice, PayoutAccount, Period, PlanTierId, WorkspaceRole } from "@proximart/shared";
import { repositories } from "@/data";
import { queryKeys } from "../query-keys";

export function useWorkspaceOverview(role: WorkspaceRole) {
  return useQuery({
    queryKey: queryKeys.workspace.overview(role),
    queryFn: () => repositories.workspace.overview(role),
    staleTime: 20_000,
  });
}

export function useWorkspaceStats(role: WorkspaceRole, period: Period) {
  return useQuery({
    queryKey: queryKeys.workspace.stats(role, period),
    queryFn: () => repositories.workspace.stats(role, period),
    staleTime: 60_000,
  });
}

/**
 * "Accepting new work" saves instantly.
 *
 * The switch must not feel like a form: it flips on tap, the cache is written
 * before the request leaves, and a failure puts the old value back with a toast
 * that says the change did not stick. Optimistic without a rollback is a lie.
 */
export function useAvailabilityToggle(role: WorkspaceRole) {
  const queryClient = useQueryClient();
  const key = queryKeys.workspace.overview(role);

  return useMutation({
    mutationFn: (value: boolean) => repositories.workspace.setAvailability(role, value),
    onMutate: async (value) => {
      await queryClient.cancelQueries({ queryKey: key });
      const previous = queryClient.getQueryData(key);
      queryClient.setQueryData(key, (current: Awaited<ReturnType<typeof repositories.workspace.overview>> | undefined) =>
        current ? { ...current, accepting_new_work: value } : current,
      );
      return { previous };
    },
    onError: (_error, _value, context) => {
      if (context?.previous) queryClient.setQueryData(key, context.previous);
    },
    onSettled: () => {
      void queryClient.invalidateQueries({ queryKey: key });
    },
  });
}

export function useUpgradePlan(role: WorkspaceRole) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (tier: PlanTierId) => repositories.workspace.upgradePlan(role, tier),
    onSuccess: (plan) => {
      queryClient.setQueryData(
        queryKeys.workspace.overview(role),
        (current: Awaited<ReturnType<typeof repositories.workspace.overview>> | undefined) =>
          current ? { ...current, plan } : current,
      );
    },
  });
}

export function useEarnings(role: WorkspaceRole) {
  return useQuery({
    queryKey: queryKeys.workspace.earnings(role),
    queryFn: () => repositories.workspace.earnings(role),
    staleTime: 30_000,
  });
}

export function useChangePayoutAccount(role: WorkspaceRole) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: {
      bank_name: string;
      account_number: string;
      account_name: string;
      password: string;
    }) =>
      repositories.workspace.changePayoutAccount(
        role,
        {
          bank_name: input.bank_name,
          account_number: input.account_number,
          account_name: input.account_name,
        },
        { password: input.password },
      ),
    onSuccess: (account: PayoutAccount) => {
      queryClient.setQueryData(
        queryKeys.workspace.earnings(role),
        (current: Awaited<ReturnType<typeof repositories.workspace.earnings>> | undefined) =>
          current ? { ...current, account } : current,
      );
    },
  });
}

export function useSellerInvoices(role: WorkspaceRole) {
  return useQuery({
    queryKey: queryKeys.workspace.invoices(role),
    queryFn: () => repositories.workspace.invoices(role),
  });
}

export function useCreateInvoice(role: WorkspaceRole) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (draft: Omit<Invoice, "id" | "number" | "issued_at">) =>
      repositories.workspace.createInvoice(role, draft),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.workspace.invoices(role) });
    },
  });
}

export function useSellerCustomers(role: WorkspaceRole) {
  return useQuery({
    queryKey: queryKeys.workspace.customers(role),
    queryFn: () => repositories.workspace.customers(role),
  });
}

export function useSellerReviews(role: WorkspaceRole) {
  return useQuery({
    queryKey: queryKeys.workspace.reviews(role),
    queryFn: () => repositories.workspace.reviews(role),
  });
}

export function useReplyToReview(role: WorkspaceRole) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: { id: string; reply: string }) =>
      repositories.workspace.replyToReview(role, input.id, input.reply),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.workspace.reviews(role) });
    },
  });
}

export function useReportReview(role: WorkspaceRole) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => repositories.workspace.reportReview(role, id),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.workspace.reviews(role) });
    },
  });
}

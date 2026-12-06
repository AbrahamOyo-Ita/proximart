"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { BillFilters } from "@proximart/shared";
import { repositories } from "@/data";
import { queryKeys } from "../query-keys";

export function useBillProducts(filters: BillFilters) {
  return useQuery({
    queryKey: queryKeys.bills.list(filters),
    queryFn: () => repositories.bills.list(filters),
    staleTime: 5 * 60 * 1000,
  });
}

export function useBillProduct(id: string | undefined) {
  return useQuery({
    queryKey: queryKeys.bills.detail(id ?? ""),
    queryFn: () => repositories.bills.get(id ?? ""),
    enabled: Boolean(id),
  });
}

export function useDataPlans(network: string) {
  return useQuery({
    queryKey: queryKeys.pay.plans(network),
    queryFn: () => repositories.bills.listPlans(network),
    enabled: network.length > 0,
    staleTime: 10 * 60 * 1000,
  });
}

export function usePayReceipts() {
  return useQuery({
    queryKey: queryKeys.pay.receipts(),
    queryFn: () => repositories.bills.receipts(),
  });
}

export function useBeneficiaries() {
  return useQuery({
    queryKey: queryKeys.pay.beneficiaries(),
    queryFn: () => repositories.bills.beneficiaries(),
    staleTime: 60_000,
  });
}

export function useSchedules() {
  return useQuery({
    queryKey: queryKeys.pay.schedules(),
    queryFn: () => repositories.bills.schedules(),
    staleTime: 60_000,
  });
}

export function useVerifyMeter() {
  return useMutation({
    mutationFn: (input: { disco: string; meter: string; type: "prepaid" | "postpaid" }) =>
      repositories.bills.verifyMeter(input),
  });
}

export function useVerifyCable() {
  return useMutation({
    mutationFn: (input: { provider: string; smartcard: string }) =>
      repositories.bills.verifyCable(input),
  });
}

export function usePurchase() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: Parameters<typeof repositories.bills.purchase>[0]) =>
      repositories.bills.purchase(input),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.pay.receipts() });
    },
  });
}

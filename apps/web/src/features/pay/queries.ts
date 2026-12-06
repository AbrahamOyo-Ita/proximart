"use client";

import { useQuery } from "@tanstack/react-query";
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

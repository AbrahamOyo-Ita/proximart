"use client";

import { useQuery } from "@tanstack/react-query";
import type { DealFilters } from "@proximart/shared";
import { repositories } from "@/data";
import { queryKeys } from "../query-keys";

export function useDeals(filters: DealFilters) {
  return useQuery({
    queryKey: queryKeys.deals.list(filters),
    queryFn: () => repositories.deals.list(filters),
    staleTime: 60_000,
  });
}

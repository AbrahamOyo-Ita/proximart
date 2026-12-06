"use client";

import { keepPreviousData, useInfiniteQuery, useQuery } from "@tanstack/react-query";
import type { ProfessionalFilters } from "@proximart/shared";
import { repositories } from "@/data";
import { queryKeys } from "../query-keys";

export const defaultProfessionalFilters: ProfessionalFilters = {
  cursor: null,
  limit: 12,
  sort: "recommended",
};

export function useProfessionals(filters: ProfessionalFilters) {
  return useQuery({
    queryKey: queryKeys.professionals.list(filters),
    queryFn: () => repositories.professionals.list(filters),
    placeholderData: keepPreviousData,
    staleTime: 30_000,
  });
}

export function useInfiniteProfessionals(filters: Omit<ProfessionalFilters, "cursor">) {
  return useInfiniteQuery({
    queryKey: queryKeys.professionals.infinite(filters),
    queryFn: ({ pageParam }) => repositories.professionals.list({ ...filters, cursor: pageParam }),
    initialPageParam: null as string | null,
    getNextPageParam: (last) => last.next_cursor,
  });
}

export function useProfessional(slug: string) {
  return useQuery({
    queryKey: queryKeys.professionals.detail(slug),
    queryFn: () => repositories.professionals.getBySlug(slug),
    enabled: slug.length > 0,
  });
}

export function useRelatedProfessionals(id: string | undefined, limit = 4) {
  return useQuery({
    queryKey: queryKeys.professionals.related(id ?? ""),
    queryFn: () => repositories.professionals.listRelated(id ?? "", limit),
    enabled: Boolean(id),
  });
}

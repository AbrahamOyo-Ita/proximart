"use client";

import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { repositories } from "@/data";
import { queryKeys } from "../query-keys";

/** Counts behind the type tabs. One call for all six verticals. */
export function useSearchCounts(query: string) {
  const term = query.trim();
  return useQuery({
    queryKey: queryKeys.search.counts(term),
    queryFn: () => repositories.search.counts(term),
    enabled: term.length > 0,
    staleTime: 60_000,
    placeholderData: keepPreviousData,
  });
}

export function useSearchSuggestion(query: string) {
  const term = query.trim();
  return useQuery({
    queryKey: queryKeys.search.suggest(term),
    queryFn: () => repositories.search.suggest(term),
    enabled: term.length >= 3,
    staleTime: 300_000,
  });
}

export function useSavedSearches() {
  return useQuery({
    queryKey: queryKeys.search.saved(),
    queryFn: () => repositories.search.listSaved(),
    staleTime: 10_000,
  });
}

export function useSaveSearch() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: { label: string; queryString: string; resultCount: number }) =>
      repositories.search.save(input),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: queryKeys.search.saved() }),
  });
}

export function useRemoveSavedSearch() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => repositories.search.remove(id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: queryKeys.search.saved() }),
  });
}

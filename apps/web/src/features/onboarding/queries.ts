"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { repositories } from "@/data";
import type { OnboardingRole } from "@proximart/shared";
import { useDebouncedValue } from "@/hooks/use-debounced-value";
import { queryKeys } from "../query-keys";

/**
 * The onboarding repository, wrapped for React.
 *
 * Components never touch `repositories` directly — that is the rule the lint
 * rule enforces, and it is what makes the Supabase swap a one-file change.
 */

export function useOnboardingDraft(role: OnboardingRole) {
  return useQuery({
    queryKey: queryKeys.onboarding.draft(role),
    queryFn: () => repositories.onboarding.getDraft(role),
    staleTime: 0,
  });
}

export function useSaveDraft(role: OnboardingRole) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: { step: number; data: Record<string, unknown> }) =>
      repositories.onboarding.saveDraft(role, input.step, input.data),
    onSuccess: (draft) => {
      queryClient.setQueryData(queryKeys.onboarding.draft(role), draft);
    },
  });
}

export function useCompleteDraft(role: OnboardingRole) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: Record<string, unknown>) =>
      repositories.onboarding.completeDraft(role, data),
    onSuccess: (draft) => {
      queryClient.setQueryData(queryKeys.onboarding.draft(role), draft);
    },
  });
}

export function useDiscardDraft(role: OnboardingRole) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => repositories.onboarding.discardDraft(role),
    onSuccess: () => {
      queryClient.setQueryData(queryKeys.onboarding.draft(role), null);
    },
  });
}

/** Slug availability, debounced so typing a store name is not a request per key. */
export function useStoreSlug(slug: string) {
  const debounced = useDebouncedValue(slug.trim().toLowerCase(), 350);
  return useQuery({
    queryKey: queryKeys.onboarding.slug(debounced),
    queryFn: () => repositories.onboarding.checkStoreSlug(debounced),
    enabled: debounced.length >= 3,
    staleTime: 60_000,
  });
}

export function useBanks(query = "") {
  const debounced = useDebouncedValue(query, 200);
  return useQuery({
    queryKey: queryKeys.onboarding.banks(debounced),
    queryFn: () => repositories.onboarding.listBanks(debounced),
    staleTime: 5 * 60_000,
  });
}

export function useResolveAccount() {
  return useMutation({
    mutationFn: (input: { bankCode: string; accountNumber: string }) =>
      repositories.onboarding.resolveAccount(input.bankCode, input.accountNumber),
  });
}

export function useClaimablePlaces(query: string) {
  const debounced = useDebouncedValue(query.trim(), 300);
  return useQuery({
    queryKey: queryKeys.onboarding.places(debounced),
    queryFn: () => repositories.onboarding.searchClaimablePlaces(debounced),
    enabled: debounced.length >= 2,
    staleTime: 60_000,
  });
}

"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { DepositClaim, ManagedRental, RentalEvidence } from "@proximart/shared";
import { repositories } from "@/data";
import { queryKeys } from "../query-keys";

export function useManagedRentals() {
  return useQuery({
    queryKey: queryKeys.rentalManage.items(),
    queryFn: () => repositories.rentalManage.items(),
  });
}

export function useManagedRental(id: string) {
  return useQuery({
    queryKey: queryKeys.rentalManage.item(id),
    queryFn: () => repositories.rentalManage.item(id),
    enabled: Boolean(id),
  });
}

export function useSaveRentalItem() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: ManagedRental) => repositories.rentalManage.saveItem(input),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.rentalManage.items() });
    },
  });
}

export function useRentalBlocks() {
  return useQuery({
    queryKey: queryKeys.rentalManage.blocks(),
    queryFn: () => repositories.rentalManage.blocks(),
  });
}

export function useBlockDates() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: { item_id: string; from: string; to: string; label: string }) =>
      repositories.rentalManage.blockDates(input),
    onSuccess: (blocks) => {
      queryClient.setQueryData(queryKeys.rentalManage.blocks(), blocks);
      // The public calendar reads the same store; refresh it so a blocked range is
      // greyed out the moment the owner returns to the listing.
      void queryClient.invalidateQueries({ queryKey: ["rentals"] });
      void queryClient.invalidateQueries({ queryKey: ["spaces"] });
    },
  });
}

export function useUnblockDates() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => repositories.rentalManage.unblockDates(id),
    onSuccess: (blocks) => {
      queryClient.setQueryData(queryKeys.rentalManage.blocks(), blocks);
      void queryClient.invalidateQueries({ queryKey: ["rentals"] });
    },
  });
}

export function useRentalRequests() {
  return useQuery({
    queryKey: queryKeys.rentalManage.requests(),
    queryFn: () => repositories.rentalManage.requests(),
  });
}

export function useDecideRentalRequest() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: { id: string; decision: "approve" | "decline" }) =>
      repositories.rentalManage.decideRequest(input.id, input.decision),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.rentalManage.requests() });
      void queryClient.invalidateQueries({ queryKey: queryKeys.rentalManage.blocks() });
      void queryClient.invalidateQueries({ queryKey: ["rentals"] });
    },
  });
}

export function useActiveRentals() {
  return useQuery({
    queryKey: queryKeys.rentalManage.rentals(),
    queryFn: () => repositories.rentalManage.rentals(),
  });
}

export function useCaptureEvidence() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: { id: string; phase: "handover" | "return"; evidence: RentalEvidence }) =>
      repositories.rentalManage.captureEvidence(input.id, input.phase, input.evidence),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.rentalManage.rentals() });
    },
  });
}

export function useSubmitClaim() {
  return useMutation({
    mutationFn: (input: { rental_id: string; lines: DepositClaim["lines"]; note: string }) =>
      repositories.rentalManage.submitClaim(input),
  });
}

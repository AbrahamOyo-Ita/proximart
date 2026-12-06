"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { ManagedSpace, SpaceReservation } from "@proximart/shared";
import { repositories } from "@/data";
import { queryKeys } from "../query-keys";

export function useManagedSpaces() {
  return useQuery({
    queryKey: queryKeys.spaceManage.spaces(),
    queryFn: () => repositories.spaceManage.spaces(),
  });
}

export function useManagedSpace(id: string) {
  return useQuery({
    queryKey: queryKeys.spaceManage.space(id),
    queryFn: () => repositories.spaceManage.space(id),
    enabled: Boolean(id),
  });
}

export function useSaveSpace() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: ManagedSpace) => repositories.spaceManage.saveSpace(input),
    onSuccess: (space) => {
      queryClient.setQueryData(queryKeys.spaceManage.space(space.id), space);
      void queryClient.invalidateQueries({ queryKey: queryKeys.spaceManage.spaces() });
    },
  });
}

export function useSpaceDays(spaceId: string, month: string) {
  return useQuery({
    queryKey: queryKeys.spaceManage.days(spaceId, month),
    queryFn: () => repositories.spaceManage.days(spaceId, month),
    enabled: Boolean(spaceId),
  });
}

export function useSetSpaceDay(spaceId: string, month: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: { date: string; price_kobo: number | null; blocked: boolean }) =>
      repositories.spaceManage.setDay({ space_id: spaceId, ...input }),
    onSuccess: (days) => {
      queryClient.setQueryData(queryKeys.spaceManage.days(spaceId, month), days);
    },
  });
}

export function useReservations() {
  return useQuery({
    queryKey: queryKeys.spaceManage.reservations(),
    queryFn: () => repositories.spaceManage.reservations(),
  });
}

export function useSetReservationStatus() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: { id: string; status: SpaceReservation["status"] }) =>
      repositories.spaceManage.setReservationStatus(input.id, input.status),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.spaceManage.reservations() });
    },
  });
}

export function useReleaseDeposit() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => repositories.spaceManage.releaseDeposit(id),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.spaceManage.reservations() });
    },
  });
}

export function useSpaceEnquiries() {
  return useQuery({
    queryKey: queryKeys.spaceManage.enquiries(),
    queryFn: () => repositories.spaceManage.enquiries(),
  });
}

export function useAnswerEnquiry() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => repositories.spaceManage.answerEnquiry(id),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.spaceManage.enquiries() });
    },
  });
}

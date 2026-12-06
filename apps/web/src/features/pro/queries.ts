"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type {
  AvailabilityState,
  Period,
  ProBookingStatus,
  ProfessionalPackage,
  QuoteDraft,
  ServiceItem,
} from "@proximart/shared";
import { repositories } from "@/data";
import { queryKeys } from "../query-keys";

export function useLeads() {
  return useQuery({ queryKey: queryKeys.pro.leads(), queryFn: () => repositories.pro.leads() });
}

export function useLead(id: string) {
  return useQuery({
    queryKey: queryKeys.pro.lead(id),
    queryFn: () => repositories.pro.lead(id),
    enabled: Boolean(id),
  });
}

export function useDeclineLead() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: { id: string; reason: string }) =>
      repositories.pro.declineLead(input.id, input.reason),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.pro.leads() });
      void queryClient.invalidateQueries({ queryKey: ["workspace"] });
    },
  });
}

export function useSendQuote() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (draft: QuoteDraft) => repositories.pro.sendQuote(draft),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.pro.leads() });
      void queryClient.invalidateQueries({ queryKey: queryKeys.workspace.overview("professional") });
    },
  });
}

export function useProBookings() {
  return useQuery({ queryKey: queryKeys.pro.bookings(), queryFn: () => repositories.pro.bookings() });
}

export function useProBooking(id: string) {
  return useQuery({
    queryKey: queryKeys.pro.booking(id),
    queryFn: () => repositories.pro.booking(id),
    enabled: Boolean(id),
  });
}

export function useAdvanceBooking(id: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: { status: ProBookingStatus; shared_location?: boolean; after_photos?: string[] }) =>
      repositories.pro.advanceBooking(id, input.status, input),
    onSuccess: (booking) => {
      queryClient.setQueryData(queryKeys.pro.booking(id), booking);
      void queryClient.invalidateQueries({ queryKey: queryKeys.pro.bookings() });
    },
  });
}

export function useServices() {
  return useQuery({ queryKey: queryKeys.pro.services(), queryFn: () => repositories.pro.services() });
}

export function useSaveService() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: ServiceItem) => repositories.pro.saveService(input),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.pro.services() });
    },
  });
}

export function usePackages() {
  return useQuery({ queryKey: queryKeys.pro.packages(), queryFn: () => repositories.pro.packages() });
}

export function useSavePackage() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: ProfessionalPackage) => repositories.pro.savePackage(input),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.pro.packages() });
    },
  });
}

export function usePortfolio() {
  return useQuery({ queryKey: queryKeys.pro.portfolio(), queryFn: () => repositories.pro.portfolio() });
}

export function useReorderPortfolio() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (ids: string[]) => repositories.pro.reorderPortfolio(ids),
    onSuccess: (rows) => {
      queryClient.setQueryData(queryKeys.pro.portfolio(), rows);
    },
  });
}

export function useAddPortfolio() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: { title: string; note: string; image: string }) =>
      repositories.pro.addPortfolio(input),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.pro.portfolio() });
    },
  });
}

export function useRemovePortfolio() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => repositories.pro.removePortfolio(id),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.pro.portfolio() });
    },
  });
}

export function useProAvailability() {
  return useQuery({
    queryKey: queryKeys.pro.availability(),
    queryFn: () => repositories.pro.availability(),
  });
}

export function useSaveProAvailability() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: AvailabilityState) => repositories.pro.saveAvailability(input),
    onSuccess: (state) => {
      queryClient.setQueryData(queryKeys.pro.availability(), state);
    },
  });
}

export function useProAnalytics(period: Period) {
  return useQuery({
    queryKey: queryKeys.pro.analytics(period),
    queryFn: () => repositories.pro.analytics(period),
  });
}

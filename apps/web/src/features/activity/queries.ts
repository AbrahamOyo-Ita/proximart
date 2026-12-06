"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { ReviewSubmission } from "@proximart/shared";
import { repositories } from "@/data";
import { queryKeys } from "../query-keys";

export function useBookings() {
  return useQuery({
    queryKey: queryKeys.bookings.mine(),
    queryFn: () => repositories.bookings.listMine(),
  });
}

export function useBooking(id: string) {
  return useQuery({
    queryKey: queryKeys.bookings.detail(id),
    queryFn: () => repositories.bookings.get(id),
    enabled: id.length > 0,
  });
}

export function useOrders() {
  return useQuery({
    queryKey: queryKeys.orders.mine(),
    queryFn: () => repositories.orders.listMine(),
  });
}

export function useServiceRequests() {
  return useQuery({
    queryKey: queryKeys.requests.mine(),
    queryFn: () => repositories.requests.listMine(),
  });
}

export function useQuotes(requestId: string) {
  return useQuery({
    queryKey: queryKeys.requests.quotes(requestId),
    queryFn: () => repositories.requests.listQuotes(requestId),
    enabled: requestId.length > 0,
  });
}

export function useConversations() {
  return useQuery({
    queryKey: queryKeys.conversations.list(),
    queryFn: () => repositories.conversations.list(),
  });
}

export function useMessages(conversationId: string) {
  return useQuery({
    queryKey: queryKeys.conversations.messages(conversationId),
    queryFn: () => repositories.conversations.listMessages(conversationId),
    enabled: conversationId.length > 0,
  });
}

export function useNotifications() {
  return useQuery({
    queryKey: queryKeys.notifications.list(),
    queryFn: () => repositories.notifications.list(),
  });
}

export function useUnreadNotificationCount() {
  return useQuery({
    queryKey: queryKeys.notifications.unread(),
    queryFn: () => repositories.notifications.unreadCount(),
    staleTime: 30_000,
  });
}

export function useUnreadMessageCount() {
  const { data } = useConversations();
  return (data ?? []).reduce((total, conversation) => total + conversation.unread_count, 0);
}

/* -------------------------------------------------------------------------- */
/* Prompt 5: detail pages and the actions that change state                    */
/* -------------------------------------------------------------------------- */

export function useRequestDetail(id: string) {
  return useQuery({
    queryKey: queryKeys.requests.detail(id),
    queryFn: () => repositories.requests.get(id),
    enabled: id.length > 0,
  });
}

export function useQuoteComparison(requestId: string) {
  return useQuery({
    queryKey: queryKeys.requests.compare(requestId),
    queryFn: () => repositories.requests.compare(requestId),
    enabled: requestId.length > 0,
  });
}

export function useCreateRequest() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (draft: Parameters<typeof repositories.requests.create>[0]) =>
      repositories.requests.create(draft),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: queryKeys.requests.mine() }),
  });
}

export function useAcceptQuote() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (quoteId: string) => repositories.requests.acceptQuote(quoteId),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.requests.all });
      void queryClient.invalidateQueries({ queryKey: queryKeys.bookings.all });
      void queryClient.invalidateQueries({ queryKey: queryKeys.customer.active() });
    },
  });
}

export function useDeclineQuote() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ quoteId, reason }: { quoteId: string; reason: string }) =>
      repositories.requests.declineQuote(quoteId, reason),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: queryKeys.requests.all }),
  });
}

export function useBookingDetail(id: string) {
  return useQuery({
    queryKey: queryKeys.bookings.detail(id),
    queryFn: () => repositories.bookings.getDetail(id),
    enabled: id.length > 0,
  });
}

export function useDecideBooking(id: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (decision: "complete" | "correction" | "problem") =>
      repositories.bookings.decide(id, decision),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.bookings.all });
      void queryClient.invalidateQueries({ queryKey: queryKeys.customer.active() });
    },
  });
}

export function useSubmitReview() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: ReviewSubmission) => repositories.bookings.submitReview(input),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.bookings.all });
      void queryClient.invalidateQueries({ queryKey: queryKeys.customer.points() });
    },
  });
}

export function useOrderDetail(id: string) {
  return useQuery({
    queryKey: queryKeys.orders.detail(id),
    queryFn: () => repositories.orders.getDetail(id),
    enabled: id.length > 0,
  });
}

export function useConfirmReceipt(id: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => repositories.orders.confirmReceipt(id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: queryKeys.orders.detail(id) }),
  });
}

export function useDisputes() {
  return useQuery({
    queryKey: queryKeys.disputes.list(),
    queryFn: () => repositories.disputes.listMine(),
  });
}

export function useDispute(id: string) {
  return useQuery({
    queryKey: queryKeys.disputes.detail(id),
    queryFn: () => repositories.disputes.get(id),
    enabled: id.length > 0,
  });
}

export function useCreateDispute() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: Parameters<typeof repositories.disputes.create>[0]) =>
      repositories.disputes.create(input),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: queryKeys.disputes.all }),
  });
}

export function useAppealDispute(id: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (body: string) => repositories.disputes.appeal(id, body),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: queryKeys.disputes.detail(id) }),
  });
}

export function useConversation(id: string) {
  return useQuery({
    queryKey: ["conversations", "detail", id],
    queryFn: () => repositories.conversations.get(id),
    enabled: id.length > 0,
  });
}

export function useSendMessage(conversationId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: {
      body: string;
      kind?: "text" | "image" | "voice" | "document";
      duration_seconds?: number;
    }) => repositories.conversations.send(conversationId, input),
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: queryKeys.conversations.messages(conversationId) }),
  });
}

export function useMarkConversationRead() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (conversationId: string) => repositories.conversations.markRead(conversationId),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: queryKeys.conversations.list() }),
  });
}

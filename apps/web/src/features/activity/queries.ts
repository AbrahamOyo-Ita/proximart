"use client";

import { useQuery } from "@tanstack/react-query";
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

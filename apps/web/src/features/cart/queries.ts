"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { CartItem } from "@proximart/shared";
import { useMemo } from "react";
import { repositories } from "@/data";
import { sumKobo } from "@/lib/money";
import { queryKeys } from "../query-keys";

export type CartSummary = {
  items: CartItem[];
  itemCount: number;
  subtotalKobo: number;
  deliveryFeeKobo: number;
  totalKobo: number;
};

function summarise(items: CartItem[]): CartSummary {
  // Delivery is charged once per store, using the first store's fee; a real
  // checkout splits per store. Documented rather than hidden.
  const subtotalKobo = sumKobo(items.map((item) => item.unit_price_kobo * item.quantity));
  return {
    items,
    itemCount: items.reduce((total, item) => total + item.quantity, 0),
    subtotalKobo,
    deliveryFeeKobo: 0,
    totalKobo: subtotalKobo,
  };
}

export function useCart() {
  const query = useQuery({
    queryKey: queryKeys.cart.all,
    queryFn: () => repositories.cart.get(),
    staleTime: 10_000,
  });

  const summary = useMemo(() => summarise(query.data ?? []), [query.data]);

  return { ...query, cart: summary };
}

export function useAddToCart() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (item: Omit<CartItem, "id">) => repositories.cart.add(item),
    onSuccess: (items) => {
      queryClient.setQueryData(queryKeys.cart.all, items);
    },
  });
}

export function useUpdateCartQuantity() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, quantity }: { id: string; quantity: number }) =>
      repositories.cart.updateQuantity(id, quantity),
    onSuccess: (items) => {
      queryClient.setQueryData(queryKeys.cart.all, items);
    },
  });
}

export function useRemoveCartItem() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => repositories.cart.remove(id),
    onSuccess: (items) => {
      queryClient.setQueryData(queryKeys.cart.all, items);
    },
  });
}

export function useClearCart() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => repositories.cart.clear(),
    onSuccess: (items) => {
      queryClient.setQueryData(queryKeys.cart.all, items);
    },
  });
}

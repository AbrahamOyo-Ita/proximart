"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { BulkRow, SellerDeal, SellerProduct, StoreOrderStatus, StoreProfile } from "@proximart/shared";
import { repositories } from "@/data";
import { queryKeys } from "../query-keys";

export function useStoreProducts() {
  return useQuery({ queryKey: queryKeys.store.products(), queryFn: () => repositories.store.products() });
}

export function useStoreProduct(id: string) {
  return useQuery({
    queryKey: queryKeys.store.product(id),
    queryFn: () => repositories.store.product(id),
    enabled: Boolean(id),
  });
}

export function useSaveProduct() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: SellerProduct) => repositories.store.saveProduct(input),
    onSuccess: (product) => {
      queryClient.setQueryData(queryKeys.store.product(product.id), product);
      void queryClient.invalidateQueries({ queryKey: queryKeys.store.products() });
    },
  });
}

export function useDeleteProduct() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => repositories.store.deleteProduct(id),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.store.products() });
    },
  });
}

export function useAdjustStock() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: { id: string; stock: number }) =>
      repositories.store.adjustStock(input.id, input.stock),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.store.products() });
    },
  });
}

export function useImportRows() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (rows: BulkRow[]) => repositories.store.importRows(rows),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.store.products() });
    },
  });
}

export function useStoreOrders() {
  return useQuery({ queryKey: queryKeys.store.orders(), queryFn: () => repositories.store.orders() });
}

export function useStoreOrder(id: string) {
  return useQuery({
    queryKey: queryKeys.store.order(id),
    queryFn: () => repositories.store.order(id),
    enabled: Boolean(id),
  });
}

export function useSetOrderStatus() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: { id: string; status: StoreOrderStatus }) =>
      repositories.store.setOrderStatus(input.id, input.status),
    onSuccess: (order) => {
      queryClient.setQueryData(queryKeys.store.order(order.id), order);
      void queryClient.invalidateQueries({ queryKey: queryKeys.store.orders() });
    },
  });
}

export function useStoreDeals() {
  return useQuery({ queryKey: queryKeys.store.deals(), queryFn: () => repositories.store.deals() });
}

export function useSaveStoreDeal() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: SellerDeal) => repositories.store.saveDeal(input),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.store.deals() });
    },
  });
}

export function useStoreProfile() {
  return useQuery({ queryKey: queryKeys.store.profile(), queryFn: () => repositories.store.profile() });
}

export function useSaveStoreProfile() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: StoreProfile) => repositories.store.saveProfile(input),
    onSuccess: (profile) => {
      queryClient.setQueryData(queryKeys.store.profile(), profile);
    },
  });
}

"use client";

import { keepPreviousData, useInfiniteQuery, useQuery } from "@tanstack/react-query";
import type { ProductFilters, StoreFilters } from "@proximart/shared";
import { repositories } from "@/data";
import { queryKeys } from "../query-keys";

export const defaultProductFilters: ProductFilters = {
  cursor: null,
  limit: 12,
  sort: "recommended",
};

export function useProducts(filters: ProductFilters) {
  return useQuery({
    queryKey: queryKeys.products.list(filters),
    queryFn: () => repositories.products.list(filters),
    placeholderData: keepPreviousData,
  });
}

export function useInfiniteProducts(filters: Omit<ProductFilters, "cursor">) {
  return useInfiniteQuery({
    queryKey: queryKeys.products.infinite(filters),
    queryFn: ({ pageParam }) => repositories.products.list({ ...filters, cursor: pageParam }),
    initialPageParam: null as string | null,
    getNextPageParam: (last) => last.next_cursor,
  });
}

export function useProduct(slug: string) {
  return useQuery({
    queryKey: queryKeys.products.detail(slug),
    queryFn: () => repositories.products.getBySlug(slug),
    enabled: slug.length > 0,
  });
}

export function useUsedItems(filters: ProductFilters) {
  return useQuery({
    queryKey: queryKeys.products.used(filters),
    queryFn: () => repositories.products.listUsed(filters),
    placeholderData: keepPreviousData,
  });
}

export function useStoreProducts(storeId: string | undefined, limit = 8) {
  return useQuery({
    queryKey: queryKeys.products.forStore(storeId ?? ""),
    queryFn: () => repositories.products.listForStore(storeId ?? "", limit),
    enabled: Boolean(storeId),
  });
}

export function useStores(filters: StoreFilters) {
  return useQuery({
    queryKey: queryKeys.stores.list(filters),
    queryFn: () => repositories.stores.list(filters),
    placeholderData: keepPreviousData,
  });
}

export function useStore(slug: string) {
  return useQuery({
    queryKey: queryKeys.stores.detail(slug),
    queryFn: () => repositories.stores.getBySlug(slug),
    enabled: slug.length > 0,
  });
}

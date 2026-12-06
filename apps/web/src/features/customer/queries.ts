"use client";

import { useQuery } from "@tanstack/react-query";
import { repositories } from "@/data";
import { queryKeys } from "../query-keys";

export function useActiveItems() {
  return useQuery({
    queryKey: queryKeys.customer.active(),
    queryFn: () => repositories.customer.activeItems(),
    staleTime: 20_000,
  });
}

export function useProxiPoints() {
  return useQuery({
    queryKey: queryKeys.customer.points(),
    queryFn: () => repositories.customer.points(),
    staleTime: 60_000,
  });
}

export function useRecentlyViewed() {
  return useQuery({
    queryKey: queryKeys.customer.recentlyViewed(),
    queryFn: () => repositories.customer.recentlyViewed(),
    staleTime: 30_000,
  });
}

export function useAddresses() {
  return useQuery({
    queryKey: queryKeys.customer.addresses(),
    queryFn: () => repositories.customer.listAddresses(),
  });
}

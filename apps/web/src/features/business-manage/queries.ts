"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { ClaimedPlace, SellerDeal } from "@proximart/shared";
import { repositories } from "@/data";
import { queryKeys } from "../query-keys";

export function useClaimedPlace() {
  return useQuery({
    queryKey: queryKeys.businessManage.place(),
    queryFn: () => repositories.businessManage.place(),
  });
}

export function useSavePlace() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: ClaimedPlace) => repositories.businessManage.savePlace(input),
    onSuccess: (place) => {
      queryClient.setQueryData(queryKeys.businessManage.place(), place);
    },
  });
}

export function useVisitorReviews() {
  return useQuery({
    queryKey: queryKeys.businessManage.reviews(),
    queryFn: () => repositories.businessManage.reviews(),
  });
}

export function useReplyToVisitor() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: { id: string; reply: string }) =>
      repositories.businessManage.replyToReview(input.id, input.reply),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.businessManage.reviews() });
    },
  });
}

export function usePlaceDeals() {
  return useQuery({
    queryKey: queryKeys.businessManage.deals(),
    queryFn: () => repositories.businessManage.deals(),
  });
}

export function useSavePlaceDeal() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: SellerDeal) => repositories.businessManage.saveDeal(input),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.businessManage.deals() });
    },
  });
}

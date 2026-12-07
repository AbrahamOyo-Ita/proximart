"use client";

import { useQuery } from "@tanstack/react-query";
import { repositories } from "@/data";
import { queryKeys } from "../query-keys";

export function useIntegrityBreakdown(subjectId: string | undefined, score: number | null) {
  return useQuery({
    queryKey: queryKeys.trust.breakdown(subjectId ?? ""),
    queryFn: () => repositories.trust.getIntegrityBreakdown(subjectId ?? "", score),
    enabled: Boolean(subjectId),
    staleTime: 5 * 60 * 1000,
  });
}

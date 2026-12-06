"use client";

import { useQuery } from "@tanstack/react-query";
import type { ReviewSubject } from "@proximart/shared";
import { repositories } from "@/data";
import { queryKeys } from "../query-keys";

export function useReviews(subject: ReviewSubject, subjectId: string, limit = 6) {
  return useQuery({
    queryKey: queryKeys.reviews.forSubject(subject, subjectId),
    queryFn: () => repositories.reviews.listForSubject(subject, subjectId, limit),
    enabled: subjectId.length > 0,
  });
}

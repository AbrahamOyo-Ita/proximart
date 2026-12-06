"use client";

import { ErrorState } from "@proximart/ui";
import type { ReactNode } from "react";

type QueryLike<T> = {
  isPending: boolean;
  isError: boolean;
  isFetching: boolean;
  data: T | undefined;
  refetch: () => unknown;
};

/**
 * Loading → skeleton, failure → retry, empty → words. Every section on the home
 * page goes through this so no section can quietly render nothing.
 */
export function SectionData<T>({
  query,
  skeleton,
  errorTitle,
  emptyCheck,
  empty,
  children,
}: {
  query: QueryLike<T>;
  skeleton: ReactNode;
  errorTitle: string;
  emptyCheck?: (data: T) => boolean;
  empty: ReactNode;
  children: (data: T) => ReactNode;
}) {
  if (query.isPending) return <>{skeleton}</>;
  if (query.isError) {
    return (
      <ErrorState
        size="sm"
        title={errorTitle}
        description="This is usually the connection. Nothing you typed was lost."
        onRetry={() => void query.refetch()}
        isRetrying={query.isFetching}
      />
    );
  }
  if (!query.data || (emptyCheck?.(query.data) ?? false)) return <>{empty}</>;
  return <>{children(query.data)}</>;
}

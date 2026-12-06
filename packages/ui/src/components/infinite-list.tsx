"use client";

import { useWindowVirtualizer } from "@tanstack/react-virtual";
import { useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { cn } from "../lib/cn";
import { Skeleton } from "./skeleton";

export type InfiniteListProps<T> = {
  items: T[];
  getKey: (item: T, index: number) => string;
  renderItem: (item: T, index: number) => ReactNode;
  /** Row height estimate in px; real heights are measured after paint. */
  estimateRowHeight?: number;
  columns?: 1 | 2 | 3 | 4;
  hasNextPage?: boolean;
  isFetchingNextPage?: boolean;
  onEndReached?: () => void;
  emptyState?: ReactNode;
  /** Skeleton row rendered while the next page loads. */
  loadingRow?: ReactNode;
  className?: string;
  gapClassName?: string;
};

const columnClass: Record<1 | 2 | 3 | 4, string> = {
  1: "grid-cols-1",
  2: "grid-cols-1 sm:grid-cols-2",
  3: "grid-cols-1 sm:grid-cols-2 lg:grid-cols-3",
  4: "grid-cols-2 sm:grid-cols-2 lg:grid-cols-4",
};

/**
 * Window-virtualised list. Only the visible rows are in the DOM, so a feed of
 * 800 products scrolls at phone frame rates. Rows are measured, not guessed,
 * which keeps card heights honest when a title wraps to two lines.
 */
export function InfiniteList<T>({
  items,
  getKey,
  renderItem,
  estimateRowHeight = 380,
  columns = 1,
  hasNextPage = false,
  isFetchingNextPage = false,
  onEndReached,
  emptyState,
  loadingRow,
  className,
  gapClassName = "gap-3 sm:gap-4",
}: InfiniteListProps<T>) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [scrollMargin, setScrollMargin] = useState(0);

  const rows = useMemo(() => {
    const grouped: T[][] = [];
    for (let index = 0; index < items.length; index += columns) {
      grouped.push(items.slice(index, index + columns));
    }
    return grouped;
  }, [items, columns]);

  const rowCount = rows.length + (hasNextPage ? 1 : 0);

  useLayoutEffect(() => {
    setScrollMargin(containerRef.current?.offsetTop ?? 0);
  }, []);

  const virtualizer = useWindowVirtualizer({
    count: rowCount,
    estimateSize: () => estimateRowHeight,
    overscan: 3,
    scrollMargin,
  });

  const virtualRows = virtualizer.getVirtualItems();

  useEffect(() => {
    const last = virtualRows[virtualRows.length - 1];
    if (!last) return;
    if (hasNextPage && !isFetchingNextPage && last.index >= rows.length - 1) {
      onEndReached?.();
    }
  }, [virtualRows, hasNextPage, isFetchingNextPage, onEndReached, rows.length]);

  if (items.length === 0) {
    return <div className={className}>{emptyState}</div>;
  }

  return (
    <div ref={containerRef} className={className}>
      <div style={{ height: virtualizer.getTotalSize(), position: "relative", width: "100%" }}>
        {virtualRows.map((virtualRow) => {
          const isLoaderRow = virtualRow.index >= rows.length;
          const row = rows[virtualRow.index];

          return (
            <div
              key={virtualRow.key}
              data-index={virtualRow.index}
              ref={virtualizer.measureElement}
              className="absolute top-0 left-0 w-full"
              style={{ transform: `translateY(${virtualRow.start - scrollMargin}px)` }}
            >
              {isLoaderRow ? (
                <div className={cn("grid pb-4", columnClass[columns], gapClassName)}>
                  {Array.from({ length: columns }).map((_, index) => (
                    <div key={index}>{loadingRow ?? <Skeleton className="h-64 w-full" />}</div>
                  ))}
                </div>
              ) : (
                <div className={cn("grid pb-4", columnClass[columns], gapClassName)}>
                  {(row ?? []).map((item) => (
                    <div key={getKey(item, items.indexOf(item))} className="min-w-0">
                      {renderItem(item, items.indexOf(item))}
                    </div>
                  ))}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

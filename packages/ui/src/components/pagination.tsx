"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "../lib/cn";

export type PaginationProps = {
  page: number;
  totalPages: number;
  onPageChange: (page: number) => void;
  /** How many pages to show either side of the current page. */
  siblingCount?: number;
  className?: string;
  label?: string;
};

function range(start: number, end: number): number[] {
  return Array.from({ length: Math.max(0, end - start + 1) }, (_, index) => start + index);
}

export function getPageItems(
  page: number,
  totalPages: number,
  siblingCount = 1,
): (number | "ellipsis-start" | "ellipsis-end")[] {
  const totalNumbers = siblingCount * 2 + 5;
  if (totalPages <= totalNumbers) return range(1, totalPages);

  const left = Math.max(2, page - siblingCount);
  const right = Math.min(totalPages - 1, page + siblingCount);
  const showLeftEllipsis = left > 2;
  const showRightEllipsis = right < totalPages - 1;

  if (!showLeftEllipsis) return [...range(1, 3 + siblingCount * 2), "ellipsis-end", totalPages];
  if (!showRightEllipsis)
    return [1, "ellipsis-start", ...range(totalPages - (2 + siblingCount * 2), totalPages)];

  return [1, "ellipsis-start", ...range(left, right), "ellipsis-end", totalPages];
}

export function Pagination({
  page,
  totalPages,
  onPageChange,
  siblingCount = 1,
  className,
  label = "Pagination",
}: PaginationProps) {
  if (totalPages <= 1) return null;
  const items = getPageItems(page, totalPages, siblingCount);

  const arrow =
    "flex size-11 items-center justify-center rounded-sm border border-line-strong bg-surface text-ink hover:bg-surface-muted disabled:pointer-events-none disabled:opacity-40 focus-visible:focus-ring focus-visible:outline-none";

  return (
    <nav aria-label={label} className={cn("flex items-center justify-center gap-1", className)}>
      <button
        type="button"
        aria-label="Previous page"
        className={arrow}
        disabled={page <= 1}
        onClick={() => onPageChange(page - 1)}
      >
        <ChevronLeft aria-hidden="true" className="size-4" strokeWidth={1.75} />
      </button>

      {items.map((item) =>
        typeof item === "number" ? (
          <button
            key={item}
            type="button"
            aria-label={`Page ${item}`}
            aria-current={item === page ? "page" : undefined}
            onClick={() => onPageChange(item)}
            className={cn(
              "flex size-11 items-center justify-center rounded-sm border text-body-sm font-medium tabular",
              "focus-visible:focus-ring focus-visible:outline-none",
              item === page
                ? "border-brand bg-brand text-white"
                : "border-line-strong bg-surface text-ink hover:bg-surface-muted",
            )}
          >
            {item}
          </button>
        ) : (
          <span
            key={item}
            aria-hidden="true"
            className="flex size-11 items-center justify-center text-ink-muted"
          >
            …
          </span>
        ),
      )}

      <button
        type="button"
        aria-label="Next page"
        className={arrow}
        disabled={page >= totalPages}
        onClick={() => onPageChange(page + 1)}
      >
        <ChevronRight aria-hidden="true" className="size-4" strokeWidth={1.75} />
      </button>
    </nav>
  );
}

"use client";

import { cn } from "@proximart/ui";
import { SEARCH_TYPES, type SearchType } from "@/lib/search-params";

/**
 * Type tabs with counts. The count is the number of things behind the tab, so an
 * empty vertical says "0" instead of hiding — that tells the visitor Proximart
 * looked, and found nothing, which is different from not looking.
 */
export function SearchTabs({
  value,
  counts,
  onChange,
}: {
  value: SearchType;
  counts: Record<SearchType, number> | null;
  onChange: (next: SearchType) => void;
}) {
  return (
    <div
      role="tablist"
      aria-label="Result types"
      className="-mx-4 flex snap-x gap-1.5 overflow-x-auto px-4 pb-1 [scrollbar-width:none] sm:mx-0 sm:flex-wrap sm:px-0"
    >
      {SEARCH_TYPES.map((tab) => {
        const selected = tab.id === value;
        const count = counts ? counts[tab.id] : null;
        return (
          <button
            key={tab.id}
            role="tab"
            aria-selected={selected}
            onClick={() => onChange(tab.id)}
            className={cn(
              "flex shrink-0 snap-start items-center gap-2 rounded-full border px-3.5 py-2 text-body-sm font-medium transition-colors",
              "focus-visible:focus-ring focus-visible:outline-none",
              selected
                ? "border-brand bg-brand text-white"
                : "border-line bg-surface text-ink hover:bg-surface-muted",
            )}
          >
            {tab.label}
            {count !== null ? (
              <span
                className={cn(
                  "min-w-5 rounded-full px-1.5 text-center text-caption tabular-nums",
                  selected ? "bg-white/15 text-white" : "bg-surface-muted text-ink-muted",
                )}
              >
                {count}
              </span>
            ) : null}
          </button>
        );
      })}
    </div>
  );
}

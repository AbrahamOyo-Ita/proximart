"use client";

import { Chip } from "@proximart/ui";
import Link from "next/link";
import { useCallback, useState } from "react";
import { EMPTY_FILTERS, type HomeFilters, type HomeTabId } from "@/lib/home-params";
import { HomeTabProvider } from "@/components/home/tab-context";
import { BrowseResults } from "@/components/home/browse-results";
import type { BrowseKind } from "@/lib/home-params";

const SEARCH_TABS: { tab: HomeTabId; kind: BrowseKind; label: string }[] = [
  { tab: "services", kind: "professionals", label: "Professionals" },
  { tab: "marketplace", kind: "products", label: "Marketplace" },
  { tab: "used", kind: "used", label: "Used" },
  { tab: "rentals", kind: "rentals", label: "Rentals" },
  { tab: "spaces", kind: "spaces", label: "Spaces" },
  { tab: "places", kind: "places", label: "Places" },
];

/**
 * Search results. One query string, six kinds, one tab at a time; the same grid,
 * skeletons and error states as the home page so results feel like the same
 * product rather than a second one.
 */
export function SearchResults({ q }: { q: string }) {
  const [active, setActive] = useState<HomeTabId>("services");
  const current = SEARCH_TABS.find((entry) => entry.tab === active) ?? SEARCH_TABS[0]!;
  const filters: HomeFilters = { ...EMPTY_FILTERS, query: q };

  const navigate = useCallback((next: { tab?: HomeTabId }) => {
    if (next.tab) setActive(next.tab);
  }, []);

  return (
    <div className="pm-container py-6">
      <div className="flex flex-col gap-3">
        <div className="flex flex-col gap-1">
          <p className="text-caption text-ink-muted">Search results</p>
          <h1 className="text-h2 font-semibold text-balance text-ink">
            {q ? `“${q}”` : "Search Proximart"}
          </h1>
          <p className="max-w-[62ch] text-body-sm text-pretty text-ink-muted">
            {q
              ? "Matching professionals, listings and places in Calabar and Uyo."
              : "Type what you need in the field below, or browse a tab."}
          </p>
        </div>

        <div role="tablist" aria-label="Result types" className="no-scrollbar flex gap-1.5 overflow-x-auto pb-1">
          {SEARCH_TABS.map((entry) => (
            <Chip
              key={entry.tab}
              size="sm"
              selected={entry.tab === active}
              role="tab"
              aria-selected={entry.tab === active}
              onClick={() => setActive(entry.tab)}
              className="shrink-0"
            >
              {entry.label}
            </Chip>
          ))}
        </div>

        {q ? (
          <HomeTabProvider
            value={{ tab: active, filters, navigate, resetFilters: () => undefined }}
          >
            <BrowseResults kind={current.kind} />
          </HomeTabProvider>
        ) : (
          <div className="flex flex-col items-start gap-2 rounded-lg border border-dashed border-line bg-surface px-4 py-6">
            <p className="text-body-sm text-ink-muted">Nothing searched yet.</p>
            <Link
              href="/"
              className="rounded-sm text-body-sm font-medium text-brand underline underline-offset-2 hover:text-teal-500 focus-visible:focus-ring focus-visible:outline-none"
            >
              Start from the home page
            </Link>
          </div>
        )}
      </div>
    </div>
  );
}

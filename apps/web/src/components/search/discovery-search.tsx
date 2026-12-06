"use client";

import {
  Button,
  Chip,
  EmptyState,
  ErrorState,
  FilterChip,
  Input,
  SegmentedControl,
  Select,
  Skeleton,
  cn,
  toast,
} from "@proximart/ui";
import { Bookmark, LayoutGrid, Map as MapIcon, Search, SlidersHorizontal, Sparkles, X } from "lucide-react";
import dynamic from "next/dynamic";
import { useRouter } from "next/navigation";
import { useCallback, useMemo, useState } from "react";
import type { HomeFilters } from "@/lib/home-params";
import { activeFilterCount } from "@/lib/home-params";
import {
  MAP_TYPES,
  SEARCH_SORTS,
  SEARCH_TYPES,
  serializeSearchParams,
  type SearchCountsShape,
  type SearchType,
  type SearchView,
} from "@/lib/search-params";
import { useSearchCounts, useSearchSuggestion, useSavedSearches, useSaveSearch, useRemoveSavedSearch } from "@/features/search/discovery";
import { useRequireAuth } from "@/hooks/use-require-auth";
import { ActiveFilterChips } from "@/components/home/filters-sheet";
import { AllResults, MappableResults, VerticalResults, VERTICAL_COPY } from "./vertical-results";
import { SearchTabs } from "./search-tabs";
import { useRecentSearches } from "./recent-searches";

const FiltersSheet = dynamic(
  () => import("@/components/home/filters-sheet").then((mod) => mod.FiltersSheet),
  { ssr: false },
);

/**
 * `/search` — the same filters as the homepage, one vertical at a time or all of
 * them at once, with the map as a peer view rather than a gimmick.
 *
 * Every piece of state lives in the URL (type, view, filters) so a result page
 * can be sent to a friend, and the back button walks back through filters.
 */
export function DiscoverySearch({
  type,
  view,
  filters,
}: {
  type: SearchType;
  view: SearchView;
  filters: HomeFilters;
}) {
  const router = useRouter();
  const requireAuth = useRequireAuth();
  const [term, setTerm] = useState(filters.query);
  const [sheetOpen, setSheetOpen] = useState(false);
  const recent = useRecentSearches();
  const saved = useSavedSearches();
  const saveSearch = useSaveSearch();
  const removeSaved = useRemoveSavedSearch();

  const countsQuery = useSearchCounts(filters.query);
  const suggestion = useSearchSuggestion(filters.query);

  const counts = useMemo<Record<SearchType, number> | null>(() => {
    const data = countsQuery.data;
    if (!data) return null;
    const typed = data as SearchCountsShape;
    return {
      all: typed.professionals + typed.products + typed.used + typed.rentals + typed.spaces + typed.places,
      professionals: typed.professionals,
      products: typed.products,
      used: typed.used,
      rentals: typed.rentals,
      spaces: typed.spaces,
      places: typed.places,
    };
  }, [countsQuery.data]);

  const go = useCallback(
    (next: { type?: SearchType; view?: SearchView; filters?: Partial<HomeFilters> }) => {
      const nextFilters = { ...filters, ...next.filters };
      router.replace(
        serializeSearchParams(next.type ?? type, next.view ?? view, nextFilters),
        { scroll: false },
      );
    },
    [filters, router, type, view],
  );

  const submit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const trimmed = term.trim();
    recent.add(trimmed);
    go({ filters: { query: trimmed } });
  };

  const filterCount = activeFilterCount(filters);
  const canMap = type !== "all" && MAP_TYPES.includes(type as never);
  const label = SEARCH_TYPES.find((entry) => entry.id === type)?.label ?? "Everything";

  return (
    <div className="flex flex-col gap-6">
      <form onSubmit={submit} role="search" className="flex flex-col gap-2">
        <Input
          type="search"
          label="Search Proximart"
          labelAside={<span className="text-caption text-ink-muted">Enter to search</span>}
          leadingIcon={<Search aria-hidden="true" />}
          value={term}
          onChange={(event) => setTerm(event.target.value)}
          placeholder="Electrician, perfume, camera for rent…"
          autoComplete="off"
          enterKeyHint="search"
        />
        <div className="flex flex-wrap items-center gap-2">
          <Button type="submit" size="sm">
            Search
          </Button>
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={() => setSheetOpen(true)}
            aria-haspopup="dialog"
          >
            <SlidersHorizontal aria-hidden="true" className="size-4" />
            Filters
            {filterCount > 0 ? (
              <span className="ml-1 rounded-full bg-brand px-1.5 text-caption text-white">{filterCount}</span>
            ) : null}
          </Button>
          <label className="ml-auto flex items-center gap-2 text-body-sm text-ink-muted">
            <span className="sr-only sm:not-sr-only">Sort</span>
            <Select
              options={SEARCH_SORTS.map((sort) => ({ value: sort.value, label: sort.label }))}
              value={filters.sort}
              onValueChange={(next) => go({ filters: { sort: next as HomeFilters["sort"] } })}
              size="sm"
              className="w-40"
            />
          </label>
        </div>
      </form>

      {suggestion.data ? (
        <div className="flex flex-wrap items-center gap-2 rounded-md border border-line bg-teal-50 px-3 py-2">
          <Sparkles aria-hidden="true" className="size-4 text-brand" />
          <p className="text-body-sm text-ink">
            Did you mean{" "}
            <button
              type="button"
              className="font-semibold text-brand underline underline-offset-2"
              onClick={() => {
                setTerm(suggestion.data!.term);
                recent.add(suggestion.data!.term);
                go({ filters: { query: suggestion.data!.term } });
              }}
            >
              {suggestion.data.term}
            </button>
            ?
          </p>
        </div>
      ) : null}

      <SearchTabs
        value={type}
        counts={counts}
        onChange={(next) => {
          if (next === type) return;
          go({ type: next, view: "list" });
        }}
      />

      {filterCount > 0 ? (
        <ActiveFilterChips
          filters={filters}
          onRemove={(patch) => {
            if (patch.query !== undefined) setTerm(patch.query);
            go({ filters: patch });
          }}
        />
      ) : null}

      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-body-sm text-ink-muted" aria-live="polite">
          {filters.query ? (
            <>
              Showing {label.toLowerCase()} for <strong className="text-ink">“{filters.query}”</strong>
            </>
          ) : (
            <>Browse everything in your city</>
          )}
        </p>
        <div className="flex items-center gap-2">
          {canMap ? (
            <SegmentedControl
              label="Results view"
              size="sm"
              value={view}
              options={[
                { value: "list", label: "List", icon: <LayoutGrid aria-hidden="true" className="size-4" /> },
                { value: "map", label: "Map", icon: <MapIcon aria-hidden="true" className="size-4" /> },
              ]}
              onValueChange={(next) => go({ view: next as SearchView })}
            />
          ) : null}
          <Button
            variant="ghost"
            size="sm"
            onClick={() =>
              requireAuth({ type: "save", target: "this search" }, () => {
                saveSearch.mutate(
                  {
                    label: filters.query ? `“${filters.query}”` : label,
                    queryString: serializeSearchParams(type, view, filters).split("?")[1] ?? "",
                    resultCount: counts ? counts[type] : 0,
                  },
                  {
                    onSuccess: () =>
                      toast.success("Search saved", {
                        description: "You will find it under saved searches, with alerts when new results appear.",
                      }),
                    onError: () =>
                      toast.error("Could not save that search", { description: "Try again in a moment." }),
                  },
                );
              })
            }
            isLoading={saveSearch.isPending}
          >
            <Bookmark aria-hidden="true" className="size-4" />
            Save this search
          </Button>
        </div>
      </div>

      <div className="flex flex-col gap-8">
        {countsQuery.isError ? (
          <ErrorState
            title="We could not count these results"
            description="The list below may still work. Retry to bring the numbers back."
            onRetry={() => void countsQuery.refetch()}
            isRetrying={countsQuery.isFetching}
          />
        ) : null}

        {view === "map" && canMap ? (
          <MappableResults kind={type as Exclude<SearchType, "all">} filters={filters} />
        ) : type === "all" ? (
          <AllResults filters={filters} />
        ) : (
          <VerticalResults kind={type} filters={filters} />
        )}
      </div>

      <section aria-labelledby="saved-searches" className="flex flex-col gap-3 border-t border-line pt-6">
        <h2 id="saved-searches" className="text-h3 font-semibold text-ink">
          Saved searches
        </h2>
        {saved.isPending ? (
          <Skeleton className="h-9 w-64" />
        ) : saved.isError ? (
          <p className="text-body-sm text-ink-muted">Saved searches did not load. They are still safe.</p>
        ) : (saved.data ?? []).length === 0 ? (
          <p className="max-w-prose text-body-sm text-ink-muted">
            Save a search and Proximart tells you when something new matches — a new plumber in your
            area, or the camera you want coming back for rent.
          </p>
        ) : (
          <ul className="flex flex-wrap gap-2">
            {(saved.data ?? []).map((entry) => (
              <li key={entry.id} className="flex items-center gap-1">
                <Chip
                  onClick={() => router.push(`/search?${entry.query_string}`)}
                  className="max-w-72"
                >
                  {entry.label}
                  <span className="ml-1.5 text-caption text-ink-muted">{entry.result_count}</span>
                </Chip>
                <button
                  type="button"
                  aria-label={`Remove saved search ${entry.label}`}
                  className="rounded-full p-1.5 text-ink-muted hover:bg-surface-muted focus-visible:focus-ring"
                  onClick={() => removeSaved.mutate(entry.id)}
                >
                  <X aria-hidden="true" className="size-4" />
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>

      {recent.items.length > 0 ? (
        <section aria-labelledby="recent-searches" className="flex flex-col gap-2">
          <div className="flex items-center justify-between">
            <h2 id="recent-searches" className="text-h3 font-semibold text-ink">
              Recent searches
            </h2>
            <Button variant="ghost" size="sm" onClick={recent.clear}>
              Clear history
            </Button>
          </div>
          <ul className="flex flex-wrap gap-1.5">
            {recent.items.map((entry) => (
              <li key={entry}>
                <FilterChip
                  selected={false}
                  onClick={() => {
                    setTerm(entry);
                    go({ filters: { query: entry } });
                  }}
                >
                  {entry}
                </FilterChip>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      {type !== "all" && counts && counts[type] === 0 && filters.query ? (
        <EmptyState
          illustration="no-results"
          title={`No ${VERTICAL_COPY[type].singular} matches “${filters.query}”`}
          body="Try fewer words, a different trade, or clear the filters and browse the area instead."
          action={
            <Button variant="secondary" onClick={() => go({ filters: { query: "", category: null } })}>
              Clear the search
            </Button>
          }
        />
      ) : null}

      <FiltersSheet
        open={sheetOpen}
        onOpenChange={setSheetOpen}
        kind={type === "all" ? "professionals" : type}
        filters={filters}
        onApply={(patch) => {
          if (patch.query !== undefined) setTerm(patch.query);
          go({ filters: patch });
          setSheetOpen(false);
        }}
        onClear={() => {
          go({ filters: { minKobo: null, maxKobo: null, minRating: null, verifiedOnly: false, availableOnly: false, openNow: false, nearMe: false, distanceKm: null, category: null } });
          setSheetOpen(false);
        }}
      />

      <p className={cn("text-caption text-ink-muted")}>
        Pins show neighbourhoods, not addresses. Distances are as the crow flies, never a street
        number.
      </p>
    </div>
  );
}

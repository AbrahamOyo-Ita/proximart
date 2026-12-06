"use client";

import {
  Button,
  EmptyState,
  ErrorState,
  ListingGridSkeleton,
  SegmentedControl,
} from "@proximart/ui";
import { LayoutGrid, Loader2, MapPin, Navigation } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useAreaLookup } from "@/features/geo/queries";
import { useBrowseInfinite } from "@/features/browse/queries";
import type { Place, Product, Professional, RentalItem, Space, UsedItem } from "@proximart/shared";
import { useUiStore } from "@/stores/ui-store";
import type { BrowseKind } from "@/lib/home-params";
import { useHomeTab } from "./tab-context";
import { useListingActions } from "./use-listing-actions";
import {
  PlaceGrid,
  ProductGrid,
  ProfessionalGrid,
  RentalGrid,
  SpaceGrid,
} from "./listing-grids";

const MAP_KINDS: BrowseKind[] = ["professionals", "rentals", "spaces", "places"];

/**
 * The list behind every browse tab: real pagination, real skeletons, real
 * failure, and a map toggle for the four kinds that live at an address.
 */
export function BrowseResults({ kind }: { kind: BrowseKind }) {
  const { filters } = useHomeTab();
  const citySlug = useUiStore((state) => state.citySlug);
  const { areaName } = useAreaLookup();
  const actions = useListingActions();
  const [view, setView] = useState<"list" | "map">("list");
  const sentinel = useRef<HTMLDivElement | null>(null);

  const query = useBrowseInfinite(kind, {
    citySlug,
    query: filters.query,
    category: filters.category,
    sort: filters.sort,
    minKobo: filters.minKobo,
    maxKobo: filters.maxKobo,
    minRating: filters.minRating,
    verifiedOnly: filters.verifiedOnly,
    availableOnly: filters.availableOnly,
    openNow: filters.openNow,
    limit: 12,
  });

  const items = query.data?.pages.flatMap((page) => page.items) ?? [];
  const { hasNextPage, isFetchingNextPage, fetchNextPage } = query;

  useEffect(() => {
    const node = sentinel.current;
    if (!node || !hasNextPage) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting) && !isFetchingNextPage) {
          void fetchNextPage();
        }
      },
      { rootMargin: "400px 0px" },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [hasNextPage, isFetchingNextPage, fetchNextPage]);

  if (query.isPending) {
    return (
      <ListingGridSkeleton
        variant={
          kind === "professionals"
            ? "professional"
            : kind === "rentals"
              ? "rental"
              : kind === "spaces"
                ? "space"
                : kind === "places"
                  ? "place"
                  : "product"
        }
        count={8}
        className="xl:grid-cols-4"
      />
    );
  }

  if (query.isError) {
    return (
      <ErrorState
        title="We could not load these results"
        description="This is usually the connection. Your filters are still in the address bar."
        onRetry={() => void query.refetch()}
        isRetrying={query.isFetching}
      />
    );
  }

  if (items.length === 0) {
    return (
      <EmptyState
        illustration="no-results"
        title="Nothing matches those filters"
        body="We could not find a match nearby. Try another area or increase your search distance."
        action={
          <Button variant="secondary" onClick={() => void query.refetch()}>
            Try again
          </Button>
        }
      />
    );
  }

  // The tab decides the row shape; the casts narrow the shared page type to it.
  const grid = (() => {
    switch (kind) {
      case "professionals":
        return (
          <ProfessionalGrid items={items as Professional[]} actions={{ ...actions, areaName }} />
        );
      case "products":
        return <ProductGrid items={items as Product[]} actions={{ ...actions, areaName }} />;
      case "used":
        return <ProductGrid items={items as UsedItem[]} actions={{ ...actions, areaName }} />;
      case "rentals":
        return <RentalGrid items={items as RentalItem[]} actions={{ ...actions, areaName }} />;
      case "spaces":
        return <SpaceGrid items={items as Space[]} actions={{ ...actions, areaName }} />;
      case "places":
        return <PlaceGrid items={items as Place[]} />;
    }
  })();

  return (
    <div className="flex flex-col gap-3">
      {MAP_KINDS.includes(kind) ? (
        <div className="flex justify-end">
          <SegmentedControl
            label="Results view"
            options={[
              { value: "list", label: "List", icon: <LayoutGrid aria-hidden="true" className="size-4" /> },
              { value: "map", label: "Map", icon: <Navigation aria-hidden="true" className="size-4" /> },
            ]}
            value={view}
            onValueChange={setView}
            size="sm"
          />
        </div>
      ) : null}

      {view === "map" && MAP_KINDS.includes(kind) ? (
        <MapPanel count={items.length} />
      ) : (
        <>
          {grid}
          <div ref={sentinel} className="flex justify-center py-4">
            {query.hasNextPage ? (
              <Button
                variant="outline"
                onClick={() => void query.fetchNextPage()}
                isLoading={query.isFetchingNextPage}
              >
                Load more
              </Button>
            ) : (
              <p className="text-caption text-ink-muted">
                That is everything in {citySlug === "calabar" ? "Calabar" : "Uyo"} for this filter.
              </p>
            )}
          </div>
        </>
      )}
    </div>
  );
}

/**
 * A deliberately static map. Drawing real pins needs the maps milestone; a grey
 * rectangle with a spinner would be worse than saying so.
 */
function MapPanel({ count }: { count: number }) {
  return (
    <div
      role="img"
      aria-label={`Map view placeholder showing ${count} results`}
      className="relative flex min-h-72 flex-col items-center justify-center gap-2 overflow-hidden rounded-lg border border-line bg-surface-muted p-6 text-center"
    >
      <div aria-hidden="true" className="absolute inset-0 opacity-60">
        <div className="absolute top-1/4 left-1/3 size-24 rounded-full bg-teal-100 blur-2xl" />
        <div className="absolute right-1/4 bottom-1/4 size-28 rounded-full bg-lime-200 blur-2xl" />
      </div>
      <MapPin aria-hidden="true" className="relative size-8 text-brand" strokeWidth={1.5} />
      <p className="relative text-body font-semibold text-ink">Map view</p>
      <p className="relative max-w-sm text-body-sm text-pretty text-ink-muted">
        {count} results match your filters. Pins, distance rings and dragging the map arrive with
        the maps milestone — the list already uses the same filters.
      </p>
      <span className="relative mt-1 inline-flex items-center gap-1.5 text-caption text-ink-muted">
        <Loader2 aria-hidden="true" className="size-3.5" />
        Map rendering not enabled in this build
      </span>
    </div>
  );
}

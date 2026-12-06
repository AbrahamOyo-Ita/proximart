"use client";

import {
  Button,
  EmptyState,
  ErrorState,
  ListingGridSkeleton,
  SegmentedControl,
} from "@proximart/ui";
import { LayoutGrid, Navigation } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useAreaLookup } from "@/features/geo/queries";
import { useBrowseInfinite } from "@/features/browse/queries";
import type { Place, Product, Professional, RentalItem, Space, UsedItem } from "@proximart/shared";
import { useUiStore } from "@/stores/ui-store";
import type { BrowseKind } from "@/lib/home-params";
import { MapResults } from "@/components/search/map-results";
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
  const [selectedId, setSelectedId] = useState<string | null>(null);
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
        <MapResults
          kind={kind}
          items={items}
          citySlug={citySlug}
          selectedId={selectedId}
          onSelect={setSelectedId}
          actions={{ ...actions, areaName }}
          emptyBody="No pins for these filters. Widen the filters or search another area."
        />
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


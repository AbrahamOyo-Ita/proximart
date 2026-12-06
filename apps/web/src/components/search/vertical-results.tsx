"use client";

import {
  Button,
  EmptyState,
  ErrorState,
  ListingGridSkeleton,
  cn,
} from "@proximart/ui";
import type { Place, Product, Professional, RentalItem, Space, UsedItem } from "@proximart/shared";
import { ArrowRight } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { useBrowseInfinite } from "@/features/browse/queries";
import type { BrowseKind, HomeFilters } from "@/lib/home-params";
import { useListingActions } from "@/components/home/use-listing-actions";
import { useAreaLookup } from "@/features/geo/queries";
import { useUiStore } from "@/stores/ui-store";
import {
  PlaceGrid,
  ProductGrid,
  ProfessionalGrid,
  RentalGrid,
  SpaceGrid,
} from "@/components/home/listing-grids";
import { MapResults } from "./map-results";

const PAGE = 12;

export type VerticalCopy = {
  label: string;
  singular: string;
  empty: string;
};

export const VERTICAL_COPY: Record<BrowseKind, VerticalCopy> = {
  professionals: {
    label: "Professionals",
    singular: "professional",
    empty: "No professional matches yet. Try a trade name, or send a request and let them come to you.",
  },
  products: {
    label: "Marketplace",
    singular: "product",
    empty: "No shop sells that nearby right now. Try a wider category.",
  },
  used: {
    label: "Used items",
    singular: "item",
    empty: "Nothing second-hand matches. New listings appear every day.",
  },
  rentals: {
    label: "Rentals",
    singular: "rental",
    empty: "No one is renting that this week. Try another category or city.",
  },
  spaces: {
    label: "Spaces",
    singular: "space",
    empty: "No space matches those dates and filters. Try a bigger place or another area.",
  },
  places: {
    label: "Places",
    singular: "place",
    empty: "We have not listed that place yet. You can suggest it and we will check.",
  },
};

function useResults(kind: BrowseKind, filters: HomeFilters, citySlug: "calabar" | "uyo", limit = PAGE) {
  return useBrowseInfinite(kind, {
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
    limit,
  });
}

export function ResultsGrid({
  kind,
  items,
  className,
}: {
  kind: BrowseKind;
  items: (Professional | Product | UsedItem | RentalItem | Space | Place)[];
  className?: string;
}) {
  const actions = useListingActions();
  const { areaName } = useAreaLookup();

  switch (kind) {
    case "professionals":
      return (
        <ProfessionalGrid
          items={items as Professional[]}
          actions={{ ...actions, areaName }}
          className={className}
        />
      );
    case "products":
      return <ProductGrid items={items as Product[]} actions={{ ...actions, areaName }} className={className} />;
    case "used":
      return <ProductGrid items={items as UsedItem[]} actions={{ ...actions, areaName }} className={className} />;
    case "rentals":
      return <RentalGrid items={items as RentalItem[]} actions={{ ...actions, areaName }} className={className} />;
    case "spaces":
      return <SpaceGrid items={items as Space[]} actions={{ ...actions, areaName }} className={className} />;
    case "places":
      return <PlaceGrid items={items as Place[]} className={className} />;
  }
}

/**
 * One vertical's results. Used twice: alone on `/search?type=rentals`, and
 * stacked six times when the visitor has not narrowed down yet.
 */
export function VerticalResults({
  kind,
  filters,
  compact = false,
  limit = PAGE,
}: {
  kind: BrowseKind;
  filters: HomeFilters;
  compact?: boolean;
  limit?: number;
}) {
  const citySlug = useUiStore((state) => state.citySlug);
  const query = useResults(kind, filters, citySlug, limit);
  const copy = VERTICAL_COPY[kind];
  const items = query.data?.pages.flatMap((page) => page.items) ?? [];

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
        count={compact ? 3 : 8}
      />
    );
  }

  if (query.isError) {
    return (
      <ErrorState
        title={`We could not load ${copy.label.toLowerCase()}`}
        description="This is usually the connection. Retrying only reloads this section."
        onRetry={() => void query.refetch()}
        isRetrying={query.isFetching}
      />
    );
  }

  if (items.length === 0) {
    return (
      <EmptyState
        illustration="no-results"
        title={`No ${copy.singular} results`}
        body={copy.empty}
      />
    );
  }

  return (
    <div className="flex flex-col gap-3">
      <ResultsGrid kind={kind} items={items} />
      {query.hasNextPage ? (
        <div className="flex justify-center">
          <Button
            variant="outline"
            onClick={() => void query.fetchNextPage()}
            isLoading={query.isFetchingNextPage}
          >
            Show more {copy.label.toLowerCase()}
          </Button>
        </div>
      ) : null}
    </div>
  );
}

/** The "All" tab: every vertical, in the order a person would think of them. */
export function AllResults({ filters }: { filters: HomeFilters }) {
  return (
    <div className="flex flex-col gap-10">
      {(Object.keys(VERTICAL_COPY) as BrowseKind[]).map((kind) => (
        <VerticalSection key={kind} kind={kind} filters={filters} />
      ))}
    </div>
  );
}

function VerticalSection({ kind, filters }: { kind: BrowseKind; filters: HomeFilters }) {
  const copy = VERTICAL_COPY[kind];
  const href = `/search?${new URLSearchParams({
    ...(filters.query ? { q: filters.query } : {}),
    type: kind,
  }).toString()}`;

  return (
    <section aria-labelledby={`search-${kind}`} className="flex flex-col gap-3">
      <div className="flex items-end justify-between gap-3">
        <h2 id={`search-${kind}`} className="text-h3 font-semibold text-ink">
          {copy.label}
        </h2>
        <Link
          href={href}
          className={cn(
            "inline-flex items-center gap-1 text-body-sm font-semibold text-orange-600",
            "hover:underline focus-visible:focus-ring focus-visible:outline-none",
          )}
        >
          See all
          <ArrowRight aria-hidden="true" className="size-4" />
        </Link>
      </div>
      <VerticalResults kind={kind} filters={filters} compact limit={4} />
    </section>
  );
}

/** One vertical with a list/map switch and the pins tied to the same cards. */
export function MappableResults({ kind, filters }: { kind: BrowseKind; filters: HomeFilters }) {
  const citySlug = useUiStore((state) => state.citySlug);
  const query = useResults(kind, filters, citySlug, 24);
  const items = query.data?.pages.flatMap((page) => page.items) ?? [];
  const actions = useListingActions();
  const { areaName } = useAreaLookup();
  const [selectedId, setSelectedId] = useState<string | null>(null);

  if (query.isPending) return <ListingGridSkeleton variant="professional" count={6} />;
  if (query.isError) {
    return (
      <ErrorState
        title="We could not load these results"
        description="The connection dropped. Your filters are still in the address bar."
        onRetry={() => void query.refetch()}
        isRetrying={query.isFetching}
      />
    );
  }

  return (
    <MapResults
      kind={kind}
      items={items}
      citySlug={citySlug}
      selectedId={selectedId}
      onSelect={setSelectedId}
      actions={{ ...actions, areaName }}
      emptyBody={VERTICAL_COPY[kind].empty}
    />
  );
}

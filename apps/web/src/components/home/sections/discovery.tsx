"use client";

import { EmptyState, ListingGridSkeleton, Skeleton } from "@proximart/ui";
import { useMemo } from "react";
import { useAreaLookup } from "@/features/geo/queries";
import { useProfessionals } from "@/features/professionals/queries";
import { useProducts, useUsedItems } from "@/features/catalog/queries";
import { usePlaces, useRentals, useSpaces } from "@/features/listings/queries";
import { useUiStore } from "@/stores/ui-store";
import { useHomeTab } from "../tab-context";
import { Reveal, SectionHeader } from "../section-header";
import { SectionData } from "../section-data";
import {
  PlaceGrid,
  ProductGrid,
  ProfessionalGrid,
  RentalGrid,
  SpaceGrid,
} from "../listing-grids";
import { useListingActions } from "../use-listing-actions";

const SKELETON_COUNT = 8;

/** Shared "See all" wording so every section points at its own tab. */
function useSeeAll() {
  const { navigate } = useHomeTab();
  return navigate;
}

/** "Top professionals near you" — four columns on a wide screen, one on a phone. */
export function TopProfessionalsSection() {
  const citySlug = useUiStore((state) => state.citySlug);
  const professionals = useProfessionals({
    city_slug: citySlug,
    limit: 8,
    sort: "rating",
    cursor: null,
  });
  const { areaName } = useAreaLookup();
  const actions = useListingActions();
  const navigate = useSeeAll();

  // The newest account in the list wears the "New provider" badge. It is
  // derived from created_at, not assigned arbitrarily.
  const newProviderId = useMemo(() => {
    const items = professionals.data?.items ?? [];
    const newest = items.reduce<(typeof items)[number] | null>(
      (best, entry) =>
        !best || new Date(entry.created_at) > new Date(best.created_at) ? entry : best,
      null,
    );
    return newest?.id;
  }, [professionals.data]);

  return (
    <section aria-labelledby="top-professionals-heading" className="pm-container py-5 md:py-7">
      <Reveal>
        <SectionHeader
          headingId="top-professionals-heading"
          title="Top professionals near you"
          description="Ranked by rating and Integrity Score — never by who paid for placement."
          onSeeAll={() => navigate({ tab: "services" })}
        />
      </Reveal>

      <Reveal index={1} className="mt-3">
        <SectionData
          query={professionals}
          errorTitle="We could not load professionals"
          skeleton={
            <ListingGridSkeleton
              variant="professional"
              count={SKELETON_COUNT}
              className="xl:grid-cols-4"
            />
          }
          empty={
            <EmptyState
              size="sm"
              illustration="no-results"
              title="No professionals in this city yet"
              body="Try the other city, or post a request and we will find someone."
            />
          }
          emptyCheck={(data) => data.items.length === 0}
        >
          {(data) => (
            <ProfessionalGrid
              items={data.items}
              actions={{ ...actions, areaName }}
              newProviderId={newProviderId}
            />
          )}
        </SectionData>
      </Reveal>
    </section>
  );
}

/** "Fresh in the marketplace" — new stock and used pieces, interleaved. */
export function MarketplaceSection() {
  const citySlug = useUiStore((state) => state.citySlug);
  const fresh = useProducts({ city_slug: citySlug, limit: 4, cursor: null, sort: "newest" });
  const used = useUsedItems({ city_slug: citySlug, limit: 4, cursor: null, sort: "newest" });
  const { areaName } = useAreaLookup();
  const actions = useListingActions();
  const navigate = useSeeAll();

  const items = useMemo(() => {
    const newItems = fresh.data?.items ?? [];
    const usedItems = used.data?.items ?? [];
    const mixed: ((typeof newItems)[number] | (typeof usedItems)[number])[] = [];
    for (let index = 0; index < Math.max(newItems.length, usedItems.length); index += 1) {
      const newItem = newItems[index];
      const usedItem = usedItems[index];
      if (newItem) mixed.push(newItem);
      if (usedItem) mixed.push(usedItem);
    }
    return mixed.slice(0, 8);
  }, [fresh.data, used.data]);

  const query = {
    isPending: fresh.isPending || used.isPending,
    isError: fresh.isError || used.isError,
    isFetching: fresh.isFetching || used.isFetching,
    data: fresh.data && used.data ? items : undefined,
    refetch: () => Promise.all([fresh.refetch(), used.refetch()]),
  };

  return (
    <section aria-labelledby="marketplace-heading" className="pm-container py-5 md:py-7">
      <Reveal>
        <SectionHeader
          headingId="marketplace-heading"
          title="Fresh in the marketplace"
          description="New stock from verified stores, and used pieces where every fault is written down."
          onSeeAll={() => navigate({ tab: "marketplace" })}
        />
      </Reveal>

      <Reveal index={1} className="mt-3">
        <SectionData
          query={query}
          errorTitle="We could not load the marketplace"
          skeleton={
            <ListingGridSkeleton variant="product" count={SKELETON_COUNT} className="xl:grid-cols-4" />
          }
          empty={
            <EmptyState
              size="sm"
              illustration="no-results"
              title="Nothing in the marketplace yet"
              body="Stores add stock every morning. Check back shortly."
            />
          }
          emptyCheck={(data) => data.length === 0}
        >
          {(data) => <ProductGrid items={data} actions={{ ...actions, areaName }} />}
        </SectionData>
      </Reveal>
    </section>
  );
}

/** "Gear to rent" — daily price and the deposit, side by side. */
export function RentalsSection() {
  const citySlug = useUiStore((state) => state.citySlug);
  const rentals = useRentals({ city_slug: citySlug, limit: 8, cursor: null, sort: "recommended" });
  const { areaName } = useAreaLookup();
  const actions = useListingActions();
  const navigate = useSeeAll();

  return (
    <section aria-labelledby="rentals-heading" className="pm-container py-5 md:py-7">
      <Reveal>
        <SectionHeader
          headingId="rentals-heading"
          title="Gear to rent"
          description="Cameras, lights, sound and generators by the day. Deposits are held, not spent."
          onSeeAll={() => navigate({ tab: "rentals" })}
        />
      </Reveal>

      <Reveal index={1} className="mt-3">
        <SectionData
          query={rentals}
          errorTitle="We could not load rentals"
          skeleton={<ListingGridSkeleton variant="rental" count={4} className="xl:grid-cols-4" />}
          empty={
            <EmptyState
              size="sm"
              illustration="no-results"
              title="No gear listed yet"
              body="Own a camera or a generator? Listing it takes two minutes."
            />
          }
          emptyCheck={(data) => data.items.length === 0}
        >
          {(data) => <RentalGrid items={data.items} actions={{ ...actions, areaName }} />}
        </SectionData>
      </Reveal>
    </section>
  );
}

/** "Spaces free this week" — the next free weekend, from the demo calendar. */
export function SpacesSection() {
  const citySlug = useUiStore((state) => state.citySlug);
  const spaces = useSpaces({ city_slug: citySlug, limit: 4, cursor: null, sort: "recommended" });
  const { areaName } = useAreaLookup();
  const navigate = useSeeAll();

  return (
    <section aria-labelledby="spaces-heading" className="pm-container py-5 md:py-7">
      <Reveal>
        <SectionHeader
          headingId="spaces-heading"
          title="Spaces free this week"
          description="Short lets, halls and studios with the next open dates shown up front."
          onSeeAll={() => navigate({ tab: "spaces" })}
        />
      </Reveal>

      <Reveal index={1} className="mt-3">
        <SectionData
          query={spaces}
          errorTitle="We could not load spaces"
          skeleton={<ListingGridSkeleton variant="space" count={4} className="xl:grid-cols-4" />}
          empty={
            <EmptyState
              size="sm"
              illustration="no-bookings"
              title="No spaces are listed nearby"
              body="Hosts add new venues every week. Try the other city in the meantime."
            />
          }
          emptyCheck={(data) => data.items.length === 0}
        >
          {(data) => <SpaceGrid items={data.items} actions={{ savedIds: [], onFavorite: () => {}, areaName }} />}
        </SectionData>
      </Reveal>
    </section>
  );
}

/** "Open now near you" — places whose doors are actually open. */
export function PlacesSection() {
  const citySlug = useUiStore((state) => state.citySlug);
  const places = usePlaces({
    city_slug: citySlug,
    limit: 4,
    cursor: null,
    sort: "rating",
    open_now: true,
  });
  const navigate = useSeeAll();

  return (
    <section aria-labelledby="places-heading" className="pm-container py-5 md:py-7">
      <Reveal>
        <SectionHeader
          headingId="places-heading"
          title="Open now near you"
          description="Pharmacies, lounges, banks and restaurants, with today's closing time."
          onSeeAll={() => navigate({ tab: "places" })}
        />
      </Reveal>

      <Reveal index={1} className="mt-3">
        <SectionData
          query={places}
          errorTitle="We could not load places"
          skeleton={
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {Array.from({ length: 4 }).map((_, index) => (
                <Skeleton key={index} className="h-64 rounded-lg" />
              ))}
            </div>
          }
          empty={
            <EmptyState
              size="sm"
              illustration="no-results"
              title="Everything nearby is closed right now"
              body="Places reopen in the morning. You can still browse listings."
            />
          }
          emptyCheck={(data) => data.items.length === 0}
        >
          {(data) => <PlaceGrid items={data.items} />}
        </SectionData>
      </Reveal>
    </section>
  );
}

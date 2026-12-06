"use client";

import {
  Badge,
  Button,
  Chip,
  Combobox,
  EmptyState,
  ErrorState,
  ListingGridSkeleton,
  PlaceCard,
  ProductCard,
  ProfessionalCard,
  RentalCard,
  SearchInput,
  Select,
  SpaceCard,
  StoreCard,
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
  SegmentedControl,
} from "@proximart/ui";
import { SlidersHorizontal, X } from "lucide-react";
import { useMemo, useState } from "react";
import {
  PROFESSIONAL_CATEGORY_LABELS,
  type ProductFilters,
  type ProfessionalCategory,
} from "@proximart/shared";
import { useAreaLookup, useAreas } from "@/features/geo/queries";
import { useProfessionals } from "@/features/professionals/queries";
import { useProducts, useStores, useUsedItems } from "@/features/catalog/queries";
import { usePlaces, useRentals, useSpaces } from "@/features/listings/queries";
import { useDeals } from "@/features/deals/queries";
import { useUiStore } from "@/stores/ui-store";
import { useSessionStore } from "@/stores/session-store";
import { buildDemoHref, EXPLORE_TABS, type ExploreTab } from "@/lib/routes";
import { formatNaira } from "@/lib/money";

const PAGE_STEP = 12;
const MAX_LIMIT = 48;

export default function ExplorePage() {
  const citySlug = useUiStore((state) => state.citySlug);
  const areaSlug = useUiStore((state) => state.areaSlug);
  const setArea = useUiStore((state) => state.setArea);
  const setPreviewRole = useSessionStore((state) => state.setPreviewRole);

  const [tab, setTab] = useState<ExploreTab>("professionals");
  const [query, setQuery] = useState("");
  const [limit, setLimit] = useState(PAGE_STEP);
  const [sort, setSort] = useState<"recommended" | "price_asc" | "price_desc" | "rating">(
    "recommended",
  );
  const [category, setCategory] = useState<string>("");
  const [showFilters, setShowFilters] = useState(false);

  const areas = useAreas(citySlug);
  const { areaName } = useAreaLookup();

  const baseFilters = useMemo(
    () => ({
      city_slug: citySlug,
      area_slug: areaSlug ?? undefined,
      query: query.trim() || undefined,
      limit,
      sort,
    }),
    [citySlug, areaSlug, query, limit, sort],
  );

  const professionals = useProfessionals({
    ...baseFilters,
    cursor: null,
    category: (category || undefined) as ProfessionalCategory | undefined,
  });

  const products = useProducts({
    ...baseFilters,
    cursor: null,
  } as ProductFilters);

  const used = useUsedItems({ ...baseFilters, cursor: null } as ProductFilters);
  const stores = useStores({ ...baseFilters, cursor: null, category: undefined });
  const rentals = useRentals({ ...baseFilters, cursor: null });
  const spaces = useSpaces({ ...baseFilters, cursor: null });
  const places = usePlaces({ ...baseFilters, cursor: null });
  const deals = useDeals({ city_slug: citySlug, limit: 12 });

  const activeAreaName = areas.data?.find((area) => area.slug === areaSlug)?.name;

  const resetFilters = () => {
    setQuery("");
    setCategory("");
    setSort("recommended");
    setArea(null);
    setLimit(PAGE_STEP);
  };

  const filtersActive = Boolean(query || category || areaSlug || sort !== "recommended");

  return (
    <div className="pm-container flex flex-col gap-4 py-5">
      <header className="flex flex-col gap-1">
        <h1 className="text-h2 font-semibold text-ink">Explore</h1>
        <p className="text-body-sm text-ink-muted">
          {activeAreaName ? `${activeAreaName}, ` : ""}
          {citySlug === "calabar" ? "Calabar" : "Uyo"} · verified people and stores only
        </p>
      </header>

      <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
        <SearchInput
          value={query}
          onChange={(value) => {
            setQuery(value);
            setLimit(PAGE_STEP);
          }}
          placeholder="Search names, trades, items…"
          size="md"
          className="flex-1"
        />
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="md"
            leftIcon={<SlidersHorizontal strokeWidth={1.75} />}
            aria-expanded={showFilters}
            aria-controls="explore-filters"
            onClick={() => setShowFilters((current) => !current)}
          >
            Filters
            {filtersActive ? (
              <Badge tone="brand" size="sm">
                on
              </Badge>
            ) : null}
          </Button>
          {filtersActive ? (
            <Button
              variant="ghost"
              size="md"
              onClick={resetFilters}
              leftIcon={<X strokeWidth={1.75} />}
            >
              Clear
            </Button>
          ) : null}
        </div>
      </div>

      {showFilters ? (
        <div
          id="explore-filters"
          className="grid gap-3 rounded-lg border border-line bg-surface p-3 shadow-sm sm:grid-cols-2 lg:grid-cols-3"
        >
          <Combobox
            label="Area"
            placeholder="All areas"
            clearable
            value={areaSlug ?? ""}
            onValueChange={(value) => {
              setArea(value || null);
              setLimit(PAGE_STEP);
            }}
            options={(areas.data ?? []).map((area) => ({
              value: area.slug,
              label: area.name,
              description: area.blurb,
            }))}
            isLoading={areas.isPending}
            error={areas.isError ? "Areas could not load. Try the whole city." : null}
          />

          <Select
            label="Sort by"
            value={sort}
            onValueChange={(value) => setSort(value as typeof sort)}
            options={[
              { value: "recommended", label: "Recommended" },
              { value: "rating", label: "Best rated" },
              { value: "price_asc", label: "Price: low to high" },
              { value: "price_desc", label: "Price: high to low" },
            ]}
          />

          {tab === "professionals" ? (
            <div className="sm:col-span-2 lg:col-span-1">
              <span className="mb-1.5 block text-body-sm font-medium text-ink">Category</span>
              <div className="no-scrollbar flex gap-1.5 overflow-x-auto pb-1">
                <Chip selected={!category} onClick={() => setCategory("")}>
                  All
                </Chip>
                {(Object.keys(PROFESSIONAL_CATEGORY_LABELS) as ProfessionalCategory[])
                  .slice(0, 8)
                  .map((key) => (
                    <Chip
                      key={key}
                      selected={category === key}
                      onClick={() => setCategory(category === key ? "" : key)}
                    >
                      {PROFESSIONAL_CATEGORY_LABELS[key]}
                    </Chip>
                  ))}
              </div>
            </div>
          ) : null}
        </div>
      ) : null}

      <Tabs value={tab} onValueChange={(value) => setTab(value as ExploreTab)}>
        <TabsList aria-label="Browse categories">
          {EXPLORE_TABS.map((exploreTab) => (
            <TabsTrigger key={exploreTab.value} value={exploreTab.value}>
              {exploreTab.label}
            </TabsTrigger>
          ))}
        </TabsList>

        {/* Professionals */}
        <TabsContent value="professionals" className="pt-4">
          {professionals.isPending ? (
            <ListingGridSkeleton variant="professional" count={6} />
          ) : professionals.isError ? (
            <ErrorState
              title="Professionals could not load"
              description="Your filters are safe. Try again — most requests succeed on the second attempt."
              onRetry={() => void professionals.refetch()}
              isRetrying={professionals.isFetching}
            />
          ) : (professionals.data?.items ?? []).length === 0 ? (
            <EmptyState
              illustration="no-results"
              title="No one matches that yet"
              body="Try a different trade, clear the area filter, or search the whole city."
              action={<Button onClick={resetFilters}>Clear filters</Button>}
            />
          ) : (
            <div className="flex flex-col gap-3">
              <p className="text-body-sm text-ink-muted">
                {professionals.data?.total} professionals
              </p>
              <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
                {(professionals.data?.items ?? []).map((professional) => (
                  <ProfessionalCard
                    key={professional.id}
                    professional={professional}
                    href={buildDemoHref("professionals", professional.slug)}
                    areaLabel={areaName(professional.area_id)}
                    showDemoBadge={false}
                  />
                ))}
              </div>
              <LoadMore
                shown={(professionals.data?.items ?? []).length}
                total={professionals.data?.total ?? 0}
                limit={limit}
                onMore={() => setLimit((current) => Math.min(MAX_LIMIT, current + PAGE_STEP))}
              />
            </div>
          )}
        </TabsContent>

        {/* Stores */}
        <TabsContent value="stores" className="pt-4">
          {stores.isPending ? (
            <ListingGridSkeleton variant="store" count={6} />
          ) : stores.isError ? (
            <ErrorState
              title="Stores could not load"
              onRetry={() => void stores.refetch()}
              isRetrying={stores.isFetching}
            />
          ) : (stores.data?.items ?? []).length === 0 ? (
            <EmptyState title="No stores here yet" body="Try another area or clear your search." />
          ) : (
            <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
              {(stores.data?.items ?? []).map((store) => (
                <StoreCard
                  key={store.id}
                  store={store}
                  href={buildDemoHref("stores", store.slug)}
                  areaLabel={areaName(store.area_id)}
                  showDemoBadge={false}
                />
              ))}
            </div>
          )}
        </TabsContent>

        {/* Products (new) */}
        <TabsContent value="products" className="pt-4">
          {products.isPending ? (
            <ListingGridSkeleton variant="product" count={8} />
          ) : products.isError ? (
            <ErrorState title="Products could not load" onRetry={() => void products.refetch()} />
          ) : (products.data?.items ?? []).length === 0 ? (
            <EmptyState
              illustration="no-results"
              title="Nothing matched"
              body="Try a broader search."
            />
          ) : (
            <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-4">
              {(products.data?.items ?? []).map((product) => (
                <ProductCard
                  key={product.id}
                  product={product}
                  href={buildDemoHref("products", product.slug)}
                  showDemoBadge={false}
                />
              ))}
            </div>
          )}
        </TabsContent>

        {/* Used items */}
        <TabsContent value="used" className="pt-4">
          {used.isPending ? (
            <ListingGridSkeleton variant="product" count={8} />
          ) : used.isError ? (
            <ErrorState title="Listings could not load" onRetry={() => void used.refetch()} />
          ) : (used.data?.items ?? []).length === 0 ? (
            <EmptyState
              illustration="no-results"
              title="No used items nearby"
              body="New listings appear every day. Save a search and check back."
            />
          ) : (
            <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
              {(used.data?.items ?? []).map((item) => (
                <ProductCard
                  key={item.id}
                  product={item}
                  href={buildDemoHref("used", item.slug)}
                  showDemoBadge={false}
                />
              ))}
            </div>
          )}
        </TabsContent>

        {/* Rentals */}
        <TabsContent value="rentals" className="pt-4">
          {rentals.isPending ? (
            <ListingGridSkeleton variant="rental" count={6} />
          ) : rentals.isError ? (
            <ErrorState title="Rentals could not load" onRetry={() => void rentals.refetch()} />
          ) : (rentals.data?.items ?? []).length === 0 ? (
            <EmptyState
              illustration="no-results"
              title="No gear available"
              body="Try another category."
            />
          ) : (
            <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
              {(rentals.data?.items ?? []).map((rental) => (
                <RentalCard
                  key={rental.id}
                  rental={rental}
                  href={buildDemoHref("rentals", rental.slug)}
                  areaLabel={areaName(rental.area_id)}
                  showDemoBadge={false}
                />
              ))}
            </div>
          )}
        </TabsContent>

        {/* Spaces */}
        <TabsContent value="spaces" className="pt-4">
          {spaces.isPending ? (
            <ListingGridSkeleton variant="space" count={6} />
          ) : spaces.isError ? (
            <ErrorState title="Spaces could not load" onRetry={() => void spaces.refetch()} />
          ) : (spaces.data?.items ?? []).length === 0 ? (
            <EmptyState
              illustration="no-results"
              title="No spaces available"
              body="Try another area."
            />
          ) : (
            <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
              {(spaces.data?.items ?? []).map((space) => (
                <SpaceCard
                  key={space.id}
                  space={space}
                  href={buildDemoHref("spaces", space.slug)}
                  areaLabel={areaName(space.area_id)}
                  showDemoBadge={false}
                />
              ))}
            </div>
          )}
        </TabsContent>

        {/* Places */}
        <TabsContent value="places" className="pt-4">
          {places.isPending ? (
            <ListingGridSkeleton variant="place" count={6} />
          ) : places.isError ? (
            <ErrorState title="Places could not load" onRetry={() => void places.refetch()} />
          ) : (places.data?.items ?? []).length === 0 ? (
            <EmptyState
              illustration="no-results"
              title="Nothing nearby"
              body="Try another category."
            />
          ) : (
            <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
              {(places.data?.items ?? []).map((place) => (
                <PlaceCard key={place.id} place={place} showDemoBadge={false} />
              ))}
            </div>
          )}
        </TabsContent>

        {/* Deals */}
        <TabsContent value="deals" className="pt-4">
          {deals.isPending ? (
            <ListingGridSkeleton variant="store" count={4} />
          ) : deals.isError ? (
            <ErrorState title="Deals could not load" onRetry={() => void deals.refetch()} />
          ) : (deals.data ?? []).length === 0 ? (
            <EmptyState
              illustration="no-results"
              title="No live deals"
              body="Check back next week."
            />
          ) : (
            <ul className="grid gap-3 sm:grid-cols-2">
              {(deals.data ?? []).map((deal) => (
                <li key={deal.id}>
                  <a
                    href={deal.href}
                    className="flex gap-3 rounded-lg border border-line bg-surface p-3 shadow-sm hover:border-line-strong focus-visible:focus-ring focus-visible:outline-none"
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={deal.image_url}
                      alt=""
                      width={80}
                      height={80}
                      className="size-20 shrink-0 rounded-md object-cover"
                    />
                    <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                      <span className="flex items-center gap-2">
                        <span className="truncate text-body font-semibold text-ink">
                          {deal.title}
                        </span>
                        <Badge tone="accent" size="sm">
                          {deal.badge_label}
                        </Badge>
                      </span>
                      <span className="truncate text-caption text-ink-muted">{deal.subtitle}</span>
                      <span className="text-caption text-ink-muted">{deal.terms}</span>
                      {deal.minimum_spend_kobo ? (
                        <span className="text-caption text-ink">
                          Min. spend {formatNaira(deal.minimum_spend_kobo)}
                        </span>
                      ) : null}
                    </span>
                  </a>
                </li>
              ))}
            </ul>
          )}
        </TabsContent>
      </Tabs>

      <section className="mt-2 rounded-lg border border-line bg-surface p-4">
        <h2 className="text-body font-semibold text-ink">Previewing a role?</h2>
        <p className="mt-1 text-body-sm text-ink-muted">
          Switch the demo session to see how this page looks for a professional, vendor or admin.
        </p>
        <div className="mt-3">
          <SegmentedControl
            label="Preview role"
            value="customer"
            onValueChange={(value) =>
              setPreviewRole(value as "customer" | "professional" | "vendor")
            }
            options={[
              { value: "customer", label: "Customer" },
              { value: "professional", label: "Professional" },
              { value: "vendor", label: "Vendor" },
            ]}
          />
        </div>
      </section>
    </div>
  );
}

function LoadMore({
  shown,
  total,
  limit,
  onMore,
}: {
  shown: number;
  total: number;
  limit: number;
  onMore: () => void;
}) {
  if (total <= shown) return null;
  if (limit >= MAX_LIMIT) {
    return (
      <p className="py-2 text-center text-caption text-ink-muted">
        Showing the first {MAX_LIMIT}. Narrow your search to see more.
      </p>
    );
  }
  return (
    <div className="flex flex-col items-center gap-1 py-2">
      <Button variant="outline" onClick={onMore}>
        Load more
      </Button>
      <span className="text-caption text-ink-muted">
        {shown} of {total}
      </span>
    </div>
  );
}

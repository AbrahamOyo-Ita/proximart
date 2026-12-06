"use client";

import {
  Carousel,
  CarouselItem,
  EmptyState,
  ErrorState,
  ProfessionalCard,
  ProfessionalCardSkeleton,
} from "@proximart/ui";
import Link from "next/link";
import { useProfessionals } from "@/features/professionals/queries";
import { useAreaLookup } from "@/features/geo/queries";
import { useUiStore } from "@/stores/ui-store";
import { buildDemoHref } from "@/lib/routes";

/** "Top rated this week" — real data, real loading, real failure, real empty. */
export function FeaturedProfessionals() {
  const citySlug = useUiStore((state) => state.citySlug);
  const professionals = useProfessionals({
    city_slug: citySlug,
    limit: 6,
    sort: "rating",
    cursor: null,
  });
  const { areaName } = useAreaLookup();

  return (
    <section className="pm-container py-4 md:py-8" aria-labelledby="professionals-heading">
      <div className="mb-4 flex items-end justify-between gap-3">
        <div className="flex flex-col gap-1">
          <h2 id="professionals-heading" className="text-h2 font-semibold text-ink">
            Top rated near you
          </h2>
          <p className="text-body-sm text-ink-muted">
            Ranked by rating and Integrity Score, not by who paid for placement.
          </p>
        </div>
        <Link
          href="/explore?tab=professionals"
          className="inline-flex h-11 shrink-0 items-center rounded-sm px-2 text-body-sm font-medium text-brand hover:bg-teal-50 focus-visible:focus-ring focus-visible:outline-none"
        >
          See all
        </Link>
      </div>

      {professionals.isPending ? (
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 3 }).map((_, index) => (
            <ProfessionalCardSkeleton key={index} />
          ))}
        </div>
      ) : professionals.isError ? (
        <ErrorState
          size="sm"
          title="We could not load professionals"
          description="This is usually the connection. Your search filters are still saved."
          onRetry={() => void professionals.refetch()}
          isRetrying={professionals.isFetching}
        />
      ) : (professionals.data?.items ?? []).length === 0 ? (
        <EmptyState
          size="sm"
          illustration="no-results"
          title="No professionals in this area yet"
          body="Try the whole city, or widen your search. We add verified people every week."
          action={
            <Link
              href="/explore?tab=professionals"
              className="inline-flex h-11 items-center rounded-md bg-brand px-4 text-body-sm font-medium text-white hover:bg-teal-500"
            >
              Search all of the city
            </Link>
          }
        />
      ) : (
        <Carousel label="Top rated professionals">
          {(professionals.data?.items ?? []).map((professional) => (
            <CarouselItem key={professional.id} width="sm" className="flex">
              <ProfessionalCard
                professional={professional}
                href={buildDemoHref("professionals", professional.slug)}
                areaLabel={areaName(professional.area_id)}
                cityLabel={citySlug === "uyo" ? "Uyo" : "Calabar"}
                showDemoBadge={false}
                className="w-full"
              />
            </CarouselItem>
          ))}
        </Carousel>
      )}
    </section>
  );
}

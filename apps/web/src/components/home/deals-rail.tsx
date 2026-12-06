"use client";

import {
  Badge,
  Carousel,
  CarouselItem,
  EmptyState,
  ErrorState,
  PriceTag,
  Skeleton,
} from "@proximart/ui";
import { ArrowRight, Timer } from "lucide-react";
import Link from "next/link";
import { useDeals } from "@/features/deals/queries";
import { useUiStore } from "@/stores/ui-store";
import { formatRelative } from "@/lib/dates";

/**
 * Deals rail. Every state is real: skeletons while the mock API thinks,
 * an error state that retries, and an empty state for a city with no deals.
 */
export function DealsRail() {
  const citySlug = useUiStore((state) => state.citySlug);
  const deals = useDeals({ city_slug: citySlug, limit: 8 });

  return (
    <section className="pm-container py-4 md:py-8" aria-labelledby="deals-heading">
      <div className="mb-4 flex items-end justify-between gap-3">
        <div className="flex flex-col gap-1">
          <h2 id="deals-heading" className="text-h2 font-semibold text-ink">
            Deals near you
          </h2>
          <p className="text-body-sm text-ink-muted">Set by the merchant, honoured in store.</p>
        </div>
        <Link
          href="/explore?tab=deals"
          className="inline-flex h-11 shrink-0 items-center gap-1 rounded-sm px-2 text-body-sm font-medium text-brand hover:bg-teal-50 focus-visible:focus-ring focus-visible:outline-none"
        >
          All deals
          <ArrowRight aria-hidden="true" className="size-4" strokeWidth={1.75} />
        </Link>
      </div>

      {deals.isPending ? (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 3 }).map((_, index) => (
            <div key={index} className="overflow-hidden rounded-lg border border-line bg-surface">
              <Skeleton className="aspect-[16/10] w-full rounded-none" />
              <div className="flex flex-col gap-2 p-3">
                <Skeleton className="h-4 w-3/4" />
                <Skeleton className="h-3 w-1/2" />
              </div>
            </div>
          ))}
        </div>
      ) : deals.isError ? (
        <ErrorState
          size="sm"
          title="Deals did not load"
          description="The offers are still on — we just could not fetch them. Try again."
          onRetry={() => void deals.refetch()}
          isRetrying={deals.isFetching}
        />
      ) : (deals.data ?? []).length === 0 ? (
        <EmptyState
          size="sm"
          illustration="no-results"
          title="No deals in your city yet"
          body="Merchants add offers every week. Meanwhile, browse the stores directly."
          action={
            <Link
              href="/explore?tab=stores"
              className="inline-flex h-11 items-center rounded-md bg-brand px-4 text-body-sm font-medium text-white hover:bg-teal-500"
            >
              Browse stores
            </Link>
          }
        />
      ) : (
        <Carousel label="Deals near you">
          {(deals.data ?? []).map((deal) => (
            <CarouselItem key={deal.id} width="sm">
              <Link
                href={deal.href}
                className="group flex h-full flex-col overflow-hidden rounded-lg border border-line bg-surface shadow-sm transition-[transform,box-shadow,border-color] duration-[var(--duration-base)] hover:-translate-y-0.5 hover:border-line-strong hover:shadow-md focus-visible:focus-ring focus-visible:outline-none motion-reduce:transform-none"
              >
                <div className="relative aspect-[16/10] overflow-hidden bg-beige">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={deal.image_url}
                    alt=""
                    loading="lazy"
                    decoding="async"
                    className="size-full object-cover transition-transform duration-[var(--duration-slow)] group-hover:scale-[1.03] motion-reduce:transform-none"
                  />
                  <span className="absolute top-2 left-2">
                    <Badge tone="accent" size="md" className="font-semibold">
                      {deal.badge_label}
                    </Badge>
                  </span>
                </div>
                <div className="flex flex-1 flex-col gap-1 p-3">
                  <h3 className="line-clamp-1 text-body font-semibold text-ink">{deal.title}</h3>
                  <p className="line-clamp-1 text-caption text-ink-muted">{deal.subtitle}</p>
                  <div className="mt-auto flex items-center justify-between gap-2 pt-2">
                    {deal.minimum_spend_kobo ? (
                      <PriceTag priceKobo={deal.minimum_spend_kobo} size="sm" from />
                    ) : (
                      <span className="text-caption text-ink-muted">{deal.merchant_name}</span>
                    )}
                    <span className="inline-flex items-center gap-1 text-[11px] text-ink-muted">
                      <Timer aria-hidden="true" className="size-3" strokeWidth={1.75} />
                      {formatRelative(deal.ends_at)}
                    </span>
                  </div>
                </div>
              </Link>
            </CarouselItem>
          ))}
        </Carousel>
      )}
    </section>
  );
}

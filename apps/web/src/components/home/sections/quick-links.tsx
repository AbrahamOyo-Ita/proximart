"use client";

import { Carousel, CarouselItem, DealCard, Skeleton, useReducedMotion } from "@proximart/ui";
import {
  Hammer,
  KeyRound,
  Scissors,
  Shirt,
  Smartphone,
  Sparkles,
  Wrench,
  Zap,
  type LucideIcon,
} from "lucide-react";
import { useDeals } from "@/features/deals/queries";
import { useUiStore } from "@/stores/ui-store";
import { buildDemoHref } from "@/lib/routes";
import { dealCountdown } from "@/data";
import type { HomeTabId } from "@/lib/home-params";
import { useHomeTab } from "../tab-context";
import { SectionData } from "../section-data";
import { Reveal, SectionHeader } from "../section-header";
import { useListingActions } from "../use-listing-actions";

const QUICK_TILES: {
  label: string;
  icon: LucideIcon;
  tab: HomeTabId;
  category: string;
}[] = [
  { label: "Electrician", icon: Zap, tab: "services", category: "electrician" },
  { label: "Plumber", icon: Wrench, tab: "services", category: "plumber" },
  { label: "Cleaning", icon: Sparkles, tab: "services", category: "cleaner" },
  { label: "Carpenter", icon: Hammer, tab: "services", category: "carpenter" },
  { label: "Beauty", icon: Scissors, tab: "marketplace", category: "beauty" },
  { label: "Fashion", icon: Shirt, tab: "marketplace", category: "fashion" },
  { label: "Electronics", icon: Smartphone, tab: "marketplace", category: "electronics" },
  { label: "Short lets", icon: KeyRound, tab: "spaces", category: "short_let" },
];

/** The eight things people come here to do, in one row of round tiles. */
export function QuickCategories() {
  const { navigate } = useHomeTab();

  return (
    <section aria-label="Quick categories" className="pm-container pt-4 pb-2 md:pt-6">
      <ul className="grid grid-cols-4 gap-x-2 gap-y-4 sm:gap-x-3 lg:grid-cols-8">
        {QUICK_TILES.map((tile) => {
          const Icon = tile.icon;
          return (
            <li key={tile.label} className="min-w-0">
              <button
                type="button"
                onClick={() => navigate({ tab: tile.tab, filters: { category: tile.category } })}
                className="group flex w-full flex-col items-center gap-2 rounded-md focus-visible:focus-ring focus-visible:outline-none"
              >
                <span className="flex size-14 items-center justify-center rounded-full border border-line bg-surface text-brand shadow-sm transition-[transform,border-color,background-color] duration-[var(--duration-base)] group-hover:-translate-y-0.5 group-hover:border-teal-200 group-hover:bg-teal-50 motion-reduce:transform-none sm:size-16">
                  <Icon aria-hidden="true" className="size-6 sm:size-7" strokeWidth={1.6} />
                </span>
                <span className="w-full truncate text-center text-caption font-medium text-ink">
                  {tile.label}
                </span>
              </button>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

/** "Today in your area" — live deals with a countdown, from the demo clock. */
export function DealsSection() {
  const citySlug = useUiStore((state) => state.citySlug);
  const deals = useDeals({ city_slug: citySlug, limit: 8 });
  const reduceMotion = useReducedMotion();
  const { savedIds, onFavorite } = useListingActions();
  const { navigate } = useHomeTab();

  return (
    <section aria-labelledby="deals-heading" className="pm-container py-5 md:py-7">
      <Reveal>
        <SectionHeader
          headingId="deals-heading"
          title="Today in your area"
          description="Codes and prices that end soon. The countdown is the store's, not ours."
          onSeeAll={() => navigate({ tab: "marketplace" })}
          seeAllLabel="See all deals"
        />
      </Reveal>

      <Reveal index={1} className="mt-3">
        <SectionData
          query={deals}
          errorTitle="We could not load today's deals"
          skeleton={
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {Array.from({ length: 3 }).map((_, index) => (
                <Skeleton key={index} className="h-56 rounded-lg" />
              ))}
            </div>
          }
          empty={
            <p className="rounded-lg border border-dashed border-line bg-surface px-4 py-6 text-center text-body-sm text-ink-muted">
              No deals are running in {citySlug === "calabar" ? "Calabar" : "Uyo"} right now. New
              ones appear every Friday.
            </p>
          }
          emptyCheck={(data) => data.length === 0}
        >
          {(data) => (
            <Carousel label="Deals in your city" showArrows={!reduceMotion}>
              {data.map((deal) => (
                <CarouselItem key={deal.id} width="xs">
                  <DealCard
                    deal={deal}
                    href={buildDemoHref("deals", deal.slug)}
                    countdownLabel={dealCountdown(deal.ends_at)}
                    onSave={onFavorite}
                    isSaved={savedIds.includes(deal.id)}
                  />
                </CarouselItem>
              ))}
            </Carousel>
          )}
        </SectionData>
      </Reveal>
    </section>
  );
}

/** A quiet link into the earn band, used under the deals rail on phones. */
export function DealsFootnoteLink() {
  const { navigate } = useHomeTab();
  return (
    <p className="pm-container pb-2 text-caption text-ink-muted">
      Selling something?{" "}
      <button
        type="button"
        onClick={() => navigate({ tab: "marketplace" })}
        className="font-medium text-brand underline underline-offset-2 hover:text-teal-500 focus-visible:focus-ring focus-visible:rounded-sm focus-visible:outline-none"
      >
        List it in minutes
      </button>
    </p>
  );
}

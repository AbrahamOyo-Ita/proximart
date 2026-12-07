"use client";

import { EASE_OUT, cn, useReducedMotion } from "@proximart/ui";
import { AnimatePresence, motion } from "motion/react";
import { useRouter } from "next/navigation";
import { useCallback, useRef } from "react";
import {
  EMPTY_FILTERS,
  HOME_TABS,
  kindForTab,
  serializeHomeParams,
  type HomeFilters,
  type HomeTabId,
} from "@/lib/home-params";
import { HomeTabProvider } from "./tab-context";
import { FilterBar } from "./filter-bar";
import { BrowseResults } from "./browse-results";
import { QuickCategories, DealsSection, DealsFootnoteLink } from "./sections/quick-links";
import {
  MarketplaceSection,
  PlacesSection,
  RentalsSection,
  SpacesSection,
  TopProfessionalsSection,
} from "./sections/discovery";
import { PayStrip } from "./sections/pay-strip";
import { PayTab } from "./sections/pay-tab";
import { SafetySection } from "./sections/safety";
import { EarnBand } from "./sections/earn-band";

/**
 * The marketplace below the hero: eight tabs, a filter row, and either a curated
 * feed or a paginated grid.
 *
 * Tab and filters live in the URL. Changing either replaces the address without
 * scrolling, so a filter is shareable and the back button still works.
 */
export function HomeBrowse({ tab, filters }: { tab: HomeTabId; filters: HomeFilters }) {
  const router = useRouter();
  const reduceMotion = useReducedMotion();
  const tabsRef = useRef<HTMLDivElement | null>(null);
  const tabButtons = useRef<(HTMLButtonElement | null)[]>([]);

  const navigate = useCallback(
    (next: { tab?: HomeTabId; filters?: Partial<HomeFilters> }) => {
      const nextTab = next.tab ?? tab;
      const switchingTab = nextTab !== tab;
      // A different tab starts from a clean filter set but keeps the search term.
      const base = switchingTab ? { ...EMPTY_FILTERS, query: filters.query } : filters;
      const nextFilters: HomeFilters = { ...base, ...next.filters };
      router.replace(serializeHomeParams(nextTab, nextFilters), { scroll: false });

      const bar = tabsRef.current;
      if (!bar) return;
      const headerHeight =
        Number.parseFloat(
          getComputedStyle(document.documentElement).getPropertyValue("--header-height"),
        ) || 72;
      const top = bar.getBoundingClientRect().top;
      if (top < headerHeight) {
        window.scrollTo({
          top: window.scrollY + top - headerHeight - 8,
          behavior: reduceMotion ? "auto" : "smooth",
        });
      }
    },
    [filters, reduceMotion, router, tab],
  );

  const resetFilters = useCallback(() => {
    navigate({ filters: EMPTY_FILTERS });
  }, [navigate]);

  const onTabKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    const currentIndex = HOME_TABS.findIndex((entry) => entry.id === tab);
    let targetIndex: number | null = null;
    if (event.key === "ArrowRight") targetIndex = (currentIndex + 1) % HOME_TABS.length;
    if (event.key === "ArrowLeft")
      targetIndex = (currentIndex - 1 + HOME_TABS.length) % HOME_TABS.length;
    if (event.key === "Home") targetIndex = 0;
    if (event.key === "End") targetIndex = HOME_TABS.length - 1;
    if (targetIndex === null) return;
    event.preventDefault();
    const target = HOME_TABS[targetIndex];
    if (!target) return;
    navigate({ tab: target.id });
    tabButtons.current[targetIndex]?.focus();
  };

  const kind = kindForTab(tab);

  return (
    <HomeTabProvider value={{ tab, filters, navigate, resetFilters }}>
      <div
        ref={tabsRef}
        id="services"
        className="sticky top-[var(--header-height)] z-30 scroll-mt-[calc(var(--header-height)+8px)] border-y border-line bg-canvas/90 backdrop-blur-xl supports-[backdrop-filter]:bg-canvas/75"
      >
        <div className="pm-container">
          <div
            role="tablist"
            aria-label="Marketplace sections"
            onKeyDown={onTabKeyDown}
            className="no-scrollbar flex items-center gap-5 overflow-x-auto sm:gap-7 [mask-image:linear-gradient(to_right,transparent_0,black_16px,black_calc(100%-16px),transparent_100%)] sm:[mask-image:none]"
          >
            {HOME_TABS.map((entry, index) => {
              const isActive = entry.id === tab;
              return (
                <button
                  key={entry.id}
                  ref={(node) => {
                    tabButtons.current[index] = node;
                  }}
                  id={`home-tab-${entry.id}`}
                  role="tab"
                  type="button"
                  aria-selected={isActive}
                  aria-controls={`home-panel-${entry.id}`}
                  tabIndex={isActive ? 0 : -1}
                  onClick={() => navigate({ tab: entry.id })}
                  className={cn(
                    "relative inline-flex h-13 shrink-0 snap-start items-center text-body-sm font-medium transition-colors duration-[var(--duration-fast)] focus-visible:focus-ring focus-visible:outline-none",
                    isActive ? "text-ink" : "text-ink-muted hover:text-ink",
                  )}
                >
                  {isActive ? (
                    <motion.span
                      layoutId="home-tab-pill"
                      aria-hidden="true"
                      className="absolute inset-x-0 bottom-0 h-0.5 rounded-full bg-ink"
                      transition={{ duration: reduceMotion ? 0 : 0.24, ease: EASE_OUT }}
                    />
                  ) : null}
                  <span className="relative">{entry.label}</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      <div
        id={`home-panel-${tab}`}
        role="tabpanel"
        aria-labelledby={`home-tab-${tab}`}
        tabIndex={-1}
        className="min-h-[60svh] focus-visible:outline-none"
      >
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={tab}
            initial={reduceMotion ? false : { opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={reduceMotion ? undefined : { opacity: 0 }}
            transition={{ duration: reduceMotion ? 0 : 0.24 }}
          >
            {kind ? (
              <>
                <div className="pm-container pt-3">
                  <FilterBar kind={kind} />
                </div>
                <div className="pm-container py-4">
                  <BrowseResults kind={kind} />
                </div>
              </>
            ) : tab === "pay" ? (
              <div className="py-4">
                <PayTab />
              </div>
            ) : (
              <div className="pt-2">
                <QuickCategories />
                <DealsSection />
                <DealsFootnoteLink />
                <TopProfessionalsSection />
                <MarketplaceSection />
                <RentalsSection />
                <SpacesSection />
                <PlacesSection />
                <PayStrip />
                <SafetySection />
                <EarnBand />
              </div>
            )}
          </motion.div>
        </AnimatePresence>
      </div>
    </HomeTabProvider>
  );
}

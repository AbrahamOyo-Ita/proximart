"use client";

import { Button, Chip, Select, toast, cn } from "@proximart/ui";
import { LocateFixed, SlidersHorizontal } from "lucide-react";
import dynamic from "next/dynamic";
import {
  PLACE_CATEGORY_LABELS,
  PROFESSIONAL_CATEGORY_LABELS,
  RENTAL_CATEGORY_LABELS,
  SPACE_TYPE_LABELS,
  STORE_CATEGORY_LABELS,
  type ListingSort,
} from "@proximart/shared";
import { useState } from "react";
import { activeFilterCount, type BrowseKind, type HomeFilters } from "@/lib/home-params";
import { useHomeTab } from "./tab-context";
import { ActiveFilterChips } from "./filters-sheet";

/** The sheet is heavy; it loads the first time someone reaches for it. */
const FiltersSheet = dynamic(() => import("./filters-sheet").then((mod) => mod.FiltersSheet), {
  ssr: false,
});

const CATEGORY_CHIPS: Record<BrowseKind, { value: string; label: string }[]> = {
  professionals: Object.entries(PROFESSIONAL_CATEGORY_LABELS).map(([value, label]) => ({
    value,
    label,
  })),
  products: Object.entries(STORE_CATEGORY_LABELS).map(([value, label]) => ({ value, label })),
  used: Object.entries(STORE_CATEGORY_LABELS).map(([value, label]) => ({ value, label })),
  rentals: Object.entries(RENTAL_CATEGORY_LABELS).map(([value, label]) => ({ value, label })),
  spaces: Object.entries(SPACE_TYPE_LABELS).map(([value, label]) => ({ value, label })),
  places: Object.entries(PLACE_CATEGORY_LABELS).map(([value, label]) => ({ value, label })),
};

export const SORT_OPTIONS: { value: ListingSort; label: string }[] = [
  { value: "recommended", label: "Recommended" },
  { value: "rating", label: "Top rated" },
  { value: "price_asc", label: "Price: low to high" },
  { value: "price_desc", label: "Price: high to low" },
  { value: "newest", label: "Newest first" },
];

/**
 * Category chips, a sort menu, "Near me" and the filter sheet.
 *
 * "Near me" asks for location only when tapped — on load we know the city and
 * nothing more. Until the map milestone ships, a granted location is remembered
 * for that milestone instead of pretending to reorder results.
 */
export function FilterBar({ kind }: { kind: BrowseKind }) {
  const { filters, navigate, resetFilters } = useHomeTab();
  const [sheetOpen, setSheetOpen] = useState(false);
  const [locating, setLocating] = useState(false);
  const count = activeFilterCount(filters);
  const categories = CATEGORY_CHIPS[kind];

  const askForLocation = () => {
    if (!("geolocation" in navigator)) {
      toast.error("This browser cannot share a location", {
        description: "Pick your area from the filters instead.",
      });
      return;
    }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      () => {
        setLocating(false);
        toast.success("Location on", {
          description:
            "Distance sorting arrives with the map milestone. For now results cover your whole city.",
        });
      },
      () => {
        setLocating(false);
        toast.error("We could not read your location", {
          description: "Allow location in your browser settings, or keep browsing by city.",
        });
      },
      { timeout: 8000, maximumAge: 300_000 },
    );
  };

  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-center gap-2">
        <div className="no-scrollbar -mx-1 flex flex-1 items-center gap-1.5 overflow-x-auto px-1 py-0.5">
          <Chip
            size="sm"
            selected={filters.category === null}
            onClick={() => navigate({ filters: { category: null } })}
          >
            All
          </Chip>
          {categories.map((category) => (
            <Chip
              key={category.value}
              size="sm"
              selected={filters.category === category.value}
              onClick={() =>
                navigate({
                  filters: {
                    category: filters.category === category.value ? null : category.value,
                  },
                })
              }
              className="shrink-0"
            >
              {category.label}
            </Chip>
          ))}
        </div>

        <div className="flex shrink-0 items-center gap-1.5">
          <div className="hidden w-44 sm:block">
            <Select
              label={<span className="sr-only">Sort results</span>}
              options={SORT_OPTIONS}
              value={filters.sort}
              onValueChange={(value) =>
                navigate({ filters: { sort: value as HomeFilters["sort"] } })
              }
              size="sm"
            />
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={() => setSheetOpen(true)}
            aria-label={count > 0 ? `Filters, ${count} active` : "Filters"}
            className="gap-1.5"
          >
            <SlidersHorizontal aria-hidden="true" className="size-4" strokeWidth={1.75} />
            <span className="hidden sm:inline">Filters</span>
            {count > 0 ? (
              <span className="inline-flex size-5 items-center justify-center rounded-full bg-brand text-[11px] font-semibold text-white">
                {count}
              </span>
            ) : null}
          </Button>
          <Button
            variant="ghost"
            size="sm"
            onClick={askForLocation}
            isLoading={locating}
            aria-label="Use my location"
            className={cn("gap-1.5", "px-2")}
          >
            <LocateFixed aria-hidden="true" className="size-4" strokeWidth={1.75} />
            <span className="hidden lg:inline">Near me</span>
          </Button>
        </div>
      </div>

      <div className="flex items-center justify-between gap-2">
        <ActiveFilterChips filters={filters} onRemove={(patch) => navigate({ filters: patch })} />
        <div className="w-40 shrink-0 sm:hidden">
          <Select
            label={<span className="sr-only">Sort results</span>}
            options={SORT_OPTIONS}
            value={filters.sort}
            onValueChange={(value) => navigate({ filters: { sort: value as HomeFilters["sort"] } })}
            size="sm"
          />
        </div>
      </div>

      <FiltersSheet
        open={sheetOpen}
        onOpenChange={setSheetOpen}
        kind={kind}
        filters={filters}
        onApply={(patch) => navigate({ filters: patch })}
        onClear={resetFilters}
      />
    </div>
  );
}

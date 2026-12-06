"use client";

import { Check, ChevronDown, MapPin } from "lucide-react";
import { useState } from "react";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
  SegmentedControl,
  Skeleton,
  cn,
} from "@proximart/ui";
import type { CitySlug } from "@proximart/shared";
import { useAreas, useCities } from "@/features/geo/queries";
import { useUiStore } from "@/stores/ui-store";
import { track } from "@/lib/analytics";

/**
 * City → area switcher. Calabar or Uyo first, then the neighbourhood. It gets
 * its options from the geo repository (so a third city is a data change, not a
 * component change) and survives a geo failure with a plain city toggle.
 */
export function CitySwitcher({ compact = false }: { compact?: boolean }) {
  const [open, setOpen] = useState(false);
  const citySlug = useUiStore((state) => state.citySlug);
  const areaSlug = useUiStore((state) => state.areaSlug);
  const setCity = useUiStore((state) => state.setCity);
  const setArea = useUiStore((state) => state.setArea);

  const cities = useCities();
  const areas = useAreas(citySlug);

  const currentCity = cities.data?.find((city) => city.slug === citySlug);
  const currentArea = areas.data?.find((area) => area.slug === areaSlug);

  const label = currentArea?.name ?? currentCity?.name ?? (citySlug === "uyo" ? "Uyo" : "Calabar");

  const chooseCity = (next: CitySlug) => {
    setCity(next);
    track({ name: "city_changed", city: next });
  };

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button
          type="button"
          className={cn(
            "inline-flex h-11 items-center gap-1.5 rounded-full border border-line bg-surface px-3 text-body-sm font-medium text-ink",
            "hover:border-line-strong hover:bg-surface-muted focus-visible:focus-ring focus-visible:outline-none",
            compact && "px-2.5",
          )}
          aria-label={`Change location. Currently ${label}`}
        >
          <MapPin aria-hidden="true" className="size-4 text-brand" strokeWidth={1.75} />
          <span className="max-w-28 truncate">{label}</span>
          <ChevronDown
            aria-hidden="true"
            className={cn("size-4 text-ink-muted transition-transform", open && "rotate-180")}
            strokeWidth={1.75}
          />
        </button>
      </PopoverTrigger>

      <PopoverContent align="start" className="w-[min(340px,calc(100vw-24px))] p-4">
        <div className="flex flex-col gap-4">
          <div className="flex flex-col gap-1">
            <span className="text-body-sm font-semibold text-ink">Where are you?</span>
            <span className="text-caption text-ink-muted">
              Prices, delivery and available professionals follow your city.
            </span>
          </div>

          {cities.isPending ? (
            <div className="flex gap-2">
              <Skeleton className="h-11 w-28 rounded-md" />
              <Skeleton className="h-11 w-24 rounded-md" />
            </div>
          ) : (
            <SegmentedControl<CitySlug>
              label="City"
              fullWidth
              options={(cities.data ?? []).map((city) => ({
                value: city.slug,
                label: city.name,
              }))}
              value={citySlug}
              onValueChange={chooseCity}
            />
          )}

          <div className="flex flex-col gap-2">
            <span className="text-caption font-medium tracking-wide text-ink-muted uppercase">
              Neighbourhood
            </span>
            <div className="flex max-h-64 flex-col overflow-y-auto">
              <button
                type="button"
                onClick={() => {
                  setArea(null);
                  setOpen(false);
                }}
                className="flex min-h-11 items-center justify-between rounded-sm px-2 text-left text-body-sm text-ink hover:bg-surface-muted"
              >
                All of {currentCity?.name ?? "the city"}
                {areaSlug === null ? (
                  <Check aria-hidden="true" className="size-4 text-brand" />
                ) : null}
              </button>
              {areas.isPending
                ? Array.from({ length: 5 }).map((_, index) => (
                    <Skeleton key={index} className="my-1 h-9 w-full" />
                  ))
                : (areas.data ?? []).map((area) => (
                    <button
                      key={area.id}
                      type="button"
                      onClick={() => {
                        setArea(area.slug);
                        track({ name: "city_changed", city: citySlug, area: area.slug });
                        setOpen(false);
                      }}
                      className="flex min-h-11 flex-col justify-center gap-0.5 rounded-sm px-2 text-left hover:bg-surface-muted"
                    >
                      <span className="flex items-center justify-between gap-2 text-body-sm text-ink">
                        {area.name}
                        {areaSlug === area.slug ? (
                          <Check aria-hidden="true" className="size-4 text-brand" />
                        ) : null}
                      </span>
                      <span className="line-clamp-1 text-caption text-ink-muted">{area.blurb}</span>
                    </button>
                  ))}
            </div>
            {areas.isError ? (
              <p className="text-caption text-danger">
                Areas did not load. You can still browse the whole city.
              </p>
            ) : null}
          </div>
        </div>
      </PopoverContent>
    </Popover>
  );
}

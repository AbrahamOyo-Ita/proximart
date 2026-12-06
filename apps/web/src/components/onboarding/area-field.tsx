"use client";

import { Combobox, cn } from "@proximart/ui";
import type { CitySlug } from "@proximart/shared";
import { useAreas } from "@/features/geo/queries";
import { FieldLabel } from "./fields";

const CITIES: { slug: CitySlug; name: string }[] = [
  { slug: "calabar", name: "Calabar" },
  { slug: "uyo", name: "Uyo" },
];

/**
 * City then area. Two cities, so a segmented control is faster than a select;
 * the area list is filtered by the city and searchable because there are 14.
 */
export function AreaField({
  city,
  area,
  onChange,
  label = "Your base area",
  hint = "This is where jobs start from. Customers see how far away you are.",
  error,
}: {
  city: CitySlug | null;
  area: string | null;
  onChange: (next: { city: CitySlug; area: string | null }) => void;
  label?: string;
  hint?: string;
  error?: string | null;
}) {
  const areas = useAreas(city ?? "calabar");

  return (
    <div className="flex flex-col gap-3">
      <FieldLabel label={label} hint={hint} />

      <div role="group" aria-label="City" className="flex gap-2">
        {CITIES.map((entry) => {
          const selected = city === entry.slug;
          return (
            <button
              key={entry.slug}
              type="button"
              aria-pressed={selected}
              onClick={() => onChange({ city: entry.slug, area: null })}
              className={cn(
                "min-h-11 flex-1 rounded-md border-2 px-3 text-body-sm font-medium transition-colors duration-[var(--duration-fast)]",
                "focus-visible:focus-ring focus-visible:outline-none",
                selected
                  ? "border-brand bg-teal-50 text-brand"
                  : "border-line bg-surface text-ink hover:border-line-strong",
              )}
            >
              {entry.name}
            </button>
          );
        })}
      </div>

      <Combobox
        label="Area"
        placeholder={city ? "Choose your area" : "Choose a city first"}
        searchPlaceholder="Search areas…"
        emptyMessage="No area matches that. Try a shorter word."
        options={(areas.data ?? []).map((entry) => ({ value: entry.slug, label: entry.name }))}
        value={area ?? ""}
        onValueChange={(value) => onChange({ city: (city ?? "calabar") as CitySlug, area: value })}
        disabled={!city || areas.isPending}
        isLoading={areas.isPending}
        error={error ?? null}
      />
    </div>
  );
}

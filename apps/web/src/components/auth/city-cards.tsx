"use client";

import { cn } from "@proximart/ui";
import type { CitySlug } from "@proximart/shared";

/**
 * Two cities, two landmarks. Calabar gets the arch and the river; Uyo gets the
 * plaza and the palm. Drawn in currentColor so the tiles follow the tokens.
 */
function CalabarArt() {
  return (
    <svg viewBox="0 0 120 64" aria-hidden="true" className="h-14 w-full">
      <path d="M0 46h120" stroke="currentColor" strokeOpacity="0.18" strokeWidth="1.5" />
      <path d="M16 46V30a18 18 0 0 1 36 0v16" fill="none" stroke="currentColor" strokeWidth="3" />
      <path d="M22 46V32a12 12 0 0 1 24 0v14" fill="none" stroke="currentColor" strokeOpacity="0.35" strokeWidth="2" />
      <path d="M62 46c0-6 5-9 10-9s10 3 10 9" fill="none" stroke="currentColor" strokeWidth="2.5" />
      <path d="M62 46h20" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
      <path d="M88 46c3-8 8-12 16-14" fill="none" stroke="currentColor" strokeOpacity="0.4" strokeWidth="2" strokeLinecap="round" />
      <path d="M4 52c8-3 16-3 24 0s16 3 24 0 16-3 24 0 16 3 24 0" fill="none" stroke="currentColor" strokeOpacity="0.28" strokeWidth="1.5" />
    </svg>
  );
}

function UyoArt() {
  return (
    <svg viewBox="0 0 120 64" aria-hidden="true" className="h-14 w-full">
      <path d="M0 48h120" stroke="currentColor" strokeOpacity="0.18" strokeWidth="1.5" />
      <path d="M14 48V26l16-8 16 8v22" fill="none" stroke="currentColor" strokeWidth="3" />
      <path d="M22 48V34h16v14" fill="none" stroke="currentColor" strokeOpacity="0.35" strokeWidth="2" />
      <path d="M58 48V30l14-7 14 7v18" fill="none" stroke="currentColor" strokeWidth="2.5" />
      <path d="M96 48V20" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
      <path d="M96 20c-8 0-12 4-12 10 6 0 10-4 12-10Zm0 0c8 0 12 4 12 10-6 0-10-4-12-10Z" fill="currentColor" fillOpacity="0.25" stroke="currentColor" strokeWidth="1.6" />
      <path d="M4 54h112" stroke="currentColor" strokeOpacity="0.12" strokeWidth="1.5" strokeLinecap="round" />
    </svg>
  );
}

export function CityCards({
  value,
  onChange,
  cities,
}: {
  value: CitySlug | null;
  onChange: (city: CitySlug) => void;
  cities: { slug: CitySlug; name: string }[];
}) {
  return (
    <fieldset className="flex flex-col gap-2">
      <legend className="mb-1 text-body-sm font-medium text-ink">City</legend>
      <div className="grid grid-cols-2 gap-2">
        {cities.map((city) => {
          const selected = value === city.slug;
          return (
            <label
              key={city.slug}
              className={cn(
                "group relative flex cursor-pointer flex-col gap-1 rounded-lg border-2 bg-surface p-2.5 transition-colors duration-[var(--duration-fast)]",
                "focus-within:focus-ring hover:border-line-strong",
                selected ? "border-brand bg-teal-50" : "border-line",
              )}
            >
              <input
                type="radio"
                name="city"
                value={city.slug}
                checked={selected}
                onChange={() => onChange(city.slug)}
                className="sr-only"
              />
              <span className={cn("text-brand", !selected && "text-ink-muted/70")}>
                {city.slug === "calabar" ? <CalabarArt /> : <UyoArt />}
              </span>
              <span className="text-body-sm font-semibold text-ink">{city.name}</span>
              <span className="text-caption text-ink-muted">
                {city.slug === "calabar" ? "Cross River" : "Akwa Ibom"}
              </span>
              {selected ? (
                <span className="absolute top-2 right-2 size-2.5 rounded-full bg-brand" aria-hidden="true" />
              ) : null}
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}

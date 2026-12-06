"use client";

import { cn } from "@proximart/ui";
import { FieldLabel } from "./fields";

/**
 * Service radius, 2–30 km.
 *
 * The circle is to scale relative to a fixed viewport ring (30km), so the shape
 * of the answer is visible: 4km is a corner of the city, 28km is both cities.
 */
export function RadiusField({
  value,
  onChange,
}: {
  value: number;
  onChange: (next: number) => void;
}) {
  const ratio = Math.min(1, Math.max(0, (value - 2) / 28));
  const radius = 18 + ratio * 62;

  return (
    <div className="flex flex-col gap-3">
      <FieldLabel
        label="How far will you travel?"
        hint="Customers outside this distance will not see you in search results for on-site work."
      />

      <div className="flex items-center gap-4">
        <div className="relative "
          aria-hidden="true"
        >
          <svg viewBox="0 0 200 200" className="size-32 shrink-0">
            <circle cx="100" cy="100" r="80" className="fill-teal-50" />
            <circle cx="100" cy="100" r={radius} className="fill-lime-200" fillOpacity="0.85" />
            <circle cx="100" cy="100" r="4" className="fill-brand" />
            <circle
              cx="100"
              cy="100"
              r={radius}
              fill="none"
              className="stroke-brand"
              strokeWidth="2.5"
              strokeDasharray="6 5"
            />
            <circle cx="100" cy="100" r="80" fill="none" className="stroke-line" strokeWidth="1.5" />
          </svg>
          <span className="absolute bottom-1 left-1/2 -translate-x-1/2 rounded-full bg-surface px-2 py-0.5 text-caption font-medium text-brand shadow-sm">
            {value} km
          </span>
        </div>

        <div className="flex min-w-0 flex-1 flex-col gap-2">
          <label className="text-caption text-ink-muted" htmlFor="service-radius">
            Drag to change, 2 to 30 km
          </label>
          {/*
            The API stays native — keyboard, screen readers and touch are free —
            but the track and thumb are ours: a 20px thumb on a 44px hit area, a
            brand-filled track that reads as a distance, and tick marks every
            7km. No browser-default slider appears anywhere in the product.
          */}
          <div className="relative flex h-11 items-center">
            <div
              aria-hidden="true"
              className="absolute inset-x-0 h-2 rounded-full bg-surface-muted"
              style={{
                background: `linear-gradient(to right, var(--color-brand) ${ratio * 100}%, var(--color-surface-muted) ${ratio * 100}%)`,
              }}
            />
            <input
              id="service-radius"
              type="range"
              min={2}
              max={30}
              step={1}
              value={value}
              aria-valuetext={`${value} kilometres`}
              onChange={(event) => onChange(Number(event.target.value))}
              className={cn(
                "relative z-10 h-11 w-full cursor-pointer appearance-none bg-transparent",
                "focus-visible:focus-ring focus-visible:rounded-full focus-visible:outline-none",
                "[&::-webkit-slider-runnable-track]:h-2 [&::-webkit-slider-runnable-track]:bg-transparent",
                "[&::-webkit-slider-thumb]:size-5 [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:rounded-full",
                "[&::-webkit-slider-thumb]:border-2 [&::-webkit-slider-thumb]:border-white [&::-webkit-slider-thumb]:bg-brand",
                "[&::-webkit-slider-thumb]:shadow-[var(--shadow-sm)]",
                "[&::-moz-range-track]:h-2 [&::-moz-range-track]:bg-transparent",
                "[&::-moz-range-thumb]:size-5 [&::-moz-range-thumb]:rounded-full [&::-moz-range-thumb]:border-2",
                "[&::-moz-range-thumb]:border-white [&::-moz-range-thumb]:bg-brand",
              )}
            />
            <span aria-hidden="true" className="pointer-events-none absolute inset-x-0 flex justify-between px-0.5">
              {[2, 9, 16, 23, 30].map((km) => (
                <span key={km} className="size-1 rounded-full bg-line-strong" />
              ))}
            </span>
          </div>
          <p className="text-caption text-ink-muted tabular-nums">{value} km</p>
          <p className="text-body-sm text-ink">
            Roughly {value <= 6 ? "your neighbourhood" : value <= 14 ? "your half of the city" : "the whole city"},{" "}
            {value <= 6 ? "a 10-minute ride" : value <= 14 ? "20–30 minutes by okada" : "40 minutes or more"}.
          </p>
        </div>
      </div>
    </div>
  );
}

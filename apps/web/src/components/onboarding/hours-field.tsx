"use client";

import { cn } from "@proximart/ui";
import { useState } from "react";
import { FieldLabel } from "./fields";

export type WeekHours = Record<string, string[]>;

export const DAYS = [
  { key: "mon", label: "Mon" },
  { key: "tue", label: "Tue" },
  { key: "wed", label: "Wed" },
  { key: "thu", label: "Thu" },
  { key: "fri", label: "Fri" },
  { key: "sat", label: "Sat" },
  { key: "sun", label: "Sun" },
] as const;

const BLOCKS = ["06:00", "08:00", "10:00", "12:00", "14:00", "16:00", "18:00", "20:00"];

const PRESETS = {
  weekdays: "Weekdays, 9 to 5",
  everyDay: "Every day, 9 to 5",
} as const;

/**
 * Weekly availability on a paint grid.
 *
 * Tap a cell, or press and drag across several — phones get the same gesture as
 * a mouse because it is driven by pointer events. Keyboard users get real
 * buttons, so every cell is reachable with Tab and Space.
 */
export function HoursField({
  value,
  onChange,
  hint = "Tap and drag to paint the hours you are free. Customers can only request inside them.",
}: {
  value: WeekHours;
  onChange: (next: WeekHours) => void;
  hint?: string;
}) {
  const [paint, setPaint] = useState<"add" | "remove" | null>(null);

  const isOn = (day: string, block: string) => (value[day] ?? []).includes(block);

  const setHours = (day: string, block: string, on: boolean) => {
    const current = new Set(value[day] ?? []);
    if (on) current.add(block);
    else current.delete(block);
    const sorted = [...current].sort();
    const next: WeekHours = { ...value };
    if (sorted.length) next[day] = sorted;
    else delete next[day];
    onChange(next);
  };

  const apply = (day: string, block: string) => {
    if (!paint) return;
    const on = paint === "add";
    if (isOn(day, block) === on) return;
    setHours(day, block, on);
  };

  const applyPreset = (preset: keyof typeof PRESETS) => {
    const hours = ["10:00", "12:00", "14:00", "16:00"];
    const days = preset === "weekdays" ? DAYS.slice(0, 5) : DAYS;
    const next: WeekHours = {};
    for (const day of days) next[day.key] = [...hours];
    onChange(next);
  };

  return (
    <div className="flex flex-col gap-3">
      <FieldLabel label="When are you available?" hint={hint} />

      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => applyPreset("weekdays")}
          className="min-h-9 rounded-full border border-line px-3 text-caption font-medium text-ink hover:border-line-strong focus-visible:focus-ring focus-visible:outline-none"
        >
          {PRESETS.weekdays}
        </button>
        <button
          type="button"
          onClick={() => applyPreset("everyDay")}
          className="min-h-9 rounded-full border border-line px-3 text-caption font-medium text-ink hover:border-line-strong focus-visible:focus-ring focus-visible:outline-none"
        >
          {PRESETS.everyDay}
        </button>
        <button
          type="button"
          onClick={() => onChange({})}
          className="min-h-9 rounded-full px-3 text-caption font-medium text-ink-muted hover:text-ink focus-visible:focus-ring focus-visible:outline-none"
        >
          Clear
        </button>
      </div>

      <div className="overflow-x-auto">
        <div
          className="min-w-[420px] touch-none select-none"
          onPointerUp={() => setPaint(null)}
          onPointerLeave={() => setPaint(null)}
        >
          <div className="mb-1 grid grid-cols-[44px_repeat(8,minmax(0,1fr))] gap-1">
            <span />
            {BLOCKS.map((block) => (
              <span key={block} className="text-center text-[11px] text-ink-muted tabular">
                {block.slice(0, 2)}
              </span>
            ))}
          </div>

          {DAYS.map((day) => (
            <div key={day.key} className="mb-1 grid grid-cols-[44px_repeat(8,minmax(0,1fr))] gap-1">
              <span className="flex items-center text-caption font-medium text-ink-muted">
                {day.label}
              </span>
              {BLOCKS.map((block) => {
                const on = isOn(day.key, block);
                return (
                  <button
                    key={block}
                    type="button"
                    aria-pressed={on}
                    aria-label={`${day.label} ${block} to ${String(Number(block.slice(0, 2)) + 2).padStart(2, "0")}:00`}
                    onPointerDown={() => {
                      const nextPaint = on ? "remove" : "add";
                      setPaint(nextPaint);
                      setHours(day.key, block, nextPaint === "add");
                    }}
                    onPointerEnter={() => apply(day.key, block)}
                    className={cn(
                      "h-8 rounded-[4px] border transition-colors duration-[var(--duration-fast)]",
                      "focus-visible:focus-ring focus-visible:outline-none",
                      on
                        ? "border-brand bg-brand hover:bg-teal-500"
                        : "border-line bg-surface-muted hover:border-line-strong",
                    )}
                  />
                );
              })}
            </div>
          ))}
        </div>
      </div>

      <p className="text-caption text-ink-muted">
        {Object.values(value).reduce((total, hours) => total + hours.length, 0) > 0
          ? `${Object.keys(value).length} day${Object.keys(value).length === 1 ? "" : "s"} set. You can change this any week.`
          : "Nothing set yet. People will ask, so set at least one day."}
      </p>
    </div>
  );
}

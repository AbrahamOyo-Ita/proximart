"use client";

import { cn } from "@proximart/ui";
import { CalendarDays, ChevronLeft, ChevronRight } from "lucide-react";
import { useMemo, useState } from "react";

export type DateRange = { start: string | null; end: string | null; nights: number };

function iso(date: Date): string {
  return date.toISOString().slice(0, 10);
}

function addDays(base: Date, days: number): Date {
  const next = new Date(base);
  next.setDate(next.getDate() + days);
  return next;
}

/**
 * A date range that refuses to lie.
 *
 * Booked days are disabled rather than merely struck through, a range that
 * crosses one is reported in the owner's words, and the minimum stay is applied
 * by the pricing function — not by silently shifting the guest's dates.
 */
export function DateRangePicker({
  bookedDates,
  minUnits,
  maxUnits,
  unit = "night",
  onRangeChange,
}: {
  bookedDates: string[];
  minUnits?: number;
  maxUnits?: number;
  unit?: "night" | "day";
  onRangeChange?: (range: DateRange) => void;
}) {
  const today = useMemo(() => {
    const base = new Date();
    base.setHours(12, 0, 0, 0);
    return base;
  }, []);
  const booked = useMemo(() => new Set(bookedDates), [bookedDates]);
  const [offset, setOffset] = useState(0);
  const [start, setStart] = useState<string | null>(null);
  const [end, setEnd] = useState<string | null>(null);

  const days = Array.from({ length: 14 }, (_, index) => addDays(today, offset + index));
  const nights =
    start && end ? Math.max(0, Math.round((new Date(end).getTime() - new Date(start).getTime()) / 86_400_000)) : 0;

  const conflict = useMemo(() => {
    if (!start || !end) return null;
    const cursor = new Date(start);
    while (iso(cursor) < end) {
      if (booked.has(iso(cursor))) return cursor;
      cursor.setDate(cursor.getDate() + 1);
    }
    return null;
  }, [booked, end, start]);

  const tooShort = nights > 0 && minUnits ? nights < minUnits : false;
  const tooLong = maxUnits ? nights > maxUnits : false;

  const pick = (day: Date) => {
    const value = iso(day);
    if (booked.has(value)) return;
    if (!start || (start && end) || value < start) {
      setStart(value);
      setEnd(null);
      onRangeChange?.({ start: value, end: null, nights: 0 });
      return;
    }
    setEnd(value);
    onRangeChange?.({
      start,
      end: value,
      nights: Math.round((new Date(value).getTime() - new Date(start).getTime()) / 86_400_000),
    });
  };

  return (
    <div className="flex flex-col gap-2 rounded-md border border-line bg-surface p-3">
      <div className="flex items-center justify-between">
        <p className="flex items-center gap-1.5 text-body-sm font-semibold text-ink">
          <CalendarDays aria-hidden="true" className="size-4 text-brand" />
          {start ? (end ? `${start} → ${end}` : `${start} → pick a return`) : "Pick your dates"}
        </p>
        <div className="flex gap-1">
          <button
            type="button"
            aria-label="Earlier dates"
            disabled={offset === 0}
            onClick={() => setOffset((value) => Math.max(0, value - 14))}
            className="rounded-sm p-2 text-ink-muted disabled:opacity-30 focus-visible:focus-ring"
          >
            <ChevronLeft aria-hidden="true" className="size-4" />
          </button>
          <button
            type="button"
            aria-label="Later dates"
            onClick={() => setOffset((value) => value + 14)}
            className="rounded-sm p-2 text-ink-muted focus-visible:focus-ring"
          >
            <ChevronRight aria-hidden="true" className="size-4" />
          </button>
        </div>
      </div>

      <div className="-mx-1 flex gap-1.5 overflow-x-auto px-1 pb-1">
        {days.map((day) => {
          const value = iso(day);
          const isBooked = booked.has(value);
          const selected = value === start || value === end || (start && end && value > start && value < end);
          return (
            <button
              key={value}
              type="button"
              onClick={() => pick(day)}
              disabled={isBooked}
              data-date={value}
              aria-pressed={value === start || value === end}
              className={cn(
                "flex min-w-11 shrink-0 flex-col items-center rounded-md border px-2 py-1.5 text-caption",
                "focus-visible:focus-ring focus-visible:outline-none",
                isBooked && "cursor-not-allowed border-dashed border-line bg-surface-muted text-ink-muted line-through",
                !isBooked && selected && "border-brand bg-brand text-white",
                !isBooked && !selected && "border-line bg-surface text-ink hover:bg-surface-muted",
              )}
            >
              <span>{day.toLocaleDateString("en-NG", { weekday: "short" })}</span>
              <span className="text-body-sm font-semibold tabular-nums">{day.getDate()}</span>
            </button>
          );
        })}
      </div>

      {conflict ? (
        <p role="alert" className="text-caption text-danger">
          One of those days is already booked. Pick around it — the owner has to hand the item over.
        </p>
      ) : tooShort ? (
        <p role="alert" className="text-caption text-warning-ink">
          The minimum stay is {minUnits} {unit}
          {minUnits === 1 ? "" : "s"}. You will be charged for {minUnits}.
        </p>
      ) : tooLong ? (
        <p role="alert" className="text-caption text-danger">
          The owner lets this out for at most {maxUnits} {unit}
          {maxUnits === 1 ? "" : "s"}. Shorten the range or ask in chat.
        </p>
      ) : nights > 0 ? (
        <p className="text-caption text-ink-muted">
          {nights} {unit}
          {nights === 1 ? "" : "s"} selected
        </p>
      ) : null}
    </div>
  );
}

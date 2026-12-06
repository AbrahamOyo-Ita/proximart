"use client";

import { useId, useMemo, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "../lib/cn";

/* --------------------------------------------------------------- date maths */

const pad = (value: number) => String(value).padStart(2, "0");

/** Local calendar date as YYYY-MM-DD. Never UTC — Lagos is not London. */
export function toIsoDate(date: Date): string {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

export function parseIsoDate(value: string | null | undefined): Date | null {
  if (!value || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
  const [year, month, day] = value.split("-").map(Number) as [number, number, number];
  const date = new Date(year, month - 1, day);
  return date.getFullYear() === year && date.getMonth() === month - 1 && date.getDate() === day
    ? date
    : null;
}

export function todayIsoDate(): string {
  return toIsoDate(new Date());
}

export function addDaysIso(value: string, days: number): string {
  const date = parseIsoDate(value);
  if (!date) return value;
  date.setDate(date.getDate() + days);
  return toIsoDate(date);
}

export function addMonths(value: string, months: number): string {
  const date = parseIsoDate(value) ?? new Date();
  date.setDate(1);
  date.setMonth(date.getMonth() + months);
  return toIsoDate(date);
}

const MONTHS = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];
const WEEKDAYS = ["Mo", "Tu", "We", "Th", "Fr", "Sa", "Su"];

/** "Sat, 6 Dec 2026" — the trigger label. */
export function formatLongDate(value: string | null | undefined): string {
  const date = parseIsoDate(value);
  if (!date) return "";
  return date.toLocaleDateString("en-NG", {
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

/**
 * A six-week grid for a month, Monday first, as ISO dates.
 *
 * Six rows always: the height of the picker must not jump when a month starts
 * on a Sunday.
 */
export function monthGrid(year: number, month: number): string[] {
  const first = new Date(year, month, 1);
  const offset = (first.getDay() + 6) % 7;
  const cells: string[] = [];
  for (let index = 0; index < 42; index += 1) {
    cells.push(toIsoDate(new Date(year, month, index - offset + 1)));
  }
  return cells;
}

/* ----------------------------------------------------------------- calendar */

export type CalendarProps = {
  value?: string | null;
  onChange: (value: string) => void;
  /** Earliest selectable date, inclusive. */
  min?: string;
  /** Latest selectable date, inclusive. */
  max?: string;
  /** Month to show when nothing is selected. */
  initialMonth?: string;
  className?: string;
  /** Called after a date is chosen, so a popover can close. */
  onConfirm?: () => void;
};

/**
 * A month calendar that belongs to the design system, not the operating system.
 *
 * Native `input[type=date]` renders three browser-specific widgets, an
 * un-styleable picker and a US-first format. This is one control with brand
 * tokens, Nigerian date order and arrow-key movement that matches the list
 * conventions used elsewhere in the product.
 */
export function Calendar({
  value,
  onChange,
  min,
  max,
  initialMonth,
  className,
  onConfirm,
}: CalendarProps) {
  const [cursor, setCursor] = useState<string>(() => value ?? initialMonth ?? todayIsoDate());
  const [month, setMonth] = useState<string>(
    () => `${(value ?? initialMonth ?? todayIsoDate()).slice(0, 7)}-01`,
  );
  const gridRef = useRef<HTMLDivElement | null>(null);
  const monthDate = parseIsoDate(month) ?? new Date();

  const year = monthDate.getFullYear();
  const monthIndex = monthDate.getMonth();
  const cells = useMemo(() => monthGrid(year, monthIndex), [year, monthIndex]);
  const monthLabel = `${MONTHS[monthIndex]} ${year}`;
  const today = todayIsoDate();

  const unavailable = (iso: string) => (min ? iso < min : false) || (max ? iso > max : false);
  const canGoBack = !min || `${month.slice(0, 7)}-01` > min.slice(0, 7);
  const canGoForward = !max || `${month.slice(0, 7)}-28` < max;

  const move = (days: number) => {
    const next = addDaysIso(cursor, days);
    if (unavailable(next)) return;
    setCursor(next);
    if (next.slice(0, 7) !== month.slice(0, 7)) setMonth(`${next.slice(0, 7)}-01`);
    requestAnimationFrame(() => {
      gridRef.current?.querySelector<HTMLButtonElement>(`[data-date="${next}"]`)?.focus();
    });
  };

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === "ArrowLeft") {
      event.preventDefault();
      move(-1);
    } else if (event.key === "ArrowRight") {
      event.preventDefault();
      move(1);
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      move(-7);
    } else if (event.key === "ArrowDown") {
      event.preventDefault();
      move(7);
    } else if (event.key === "PageUp") {
      event.preventDefault();
      setMonth(addMonths(month, -1));
    } else if (event.key === "PageDown") {
      event.preventDefault();
      setMonth(addMonths(month, 1));
    }
  };

  return (
    <div className={cn("flex w-full flex-col gap-2", className)}>
      <div className="flex items-center justify-between gap-1">
        <button
          type="button"
          aria-label="Previous month"
          disabled={!canGoBack}
          onClick={() => setMonth(addMonths(month, -1))}
          className="flex size-11 items-center justify-center rounded-md text-ink hover:bg-surface-muted focus-visible:focus-ring focus-visible:outline-none disabled:opacity-40"
        >
          <ChevronLeft aria-hidden="true" className="size-4" />
        </button>
        <p className="text-body-sm font-semibold text-ink" aria-live="polite">
          {monthLabel}
        </p>
        <button
          type="button"
          aria-label="Next month"
          disabled={!canGoForward}
          onClick={() => setMonth(addMonths(month, 1))}
          className="flex size-11 items-center justify-center rounded-md text-ink hover:bg-surface-muted focus-visible:focus-ring focus-visible:outline-none disabled:opacity-40"
        >
          <ChevronRight aria-hidden="true" className="size-4" />
        </button>
      </div>

      <div className="grid grid-cols-7 gap-0.5" aria-hidden="true">
        {WEEKDAYS.map((day) => (
          <span
            key={day}
            className="py-1 text-center text-[10px] font-semibold tracking-wide text-ink-muted uppercase"
          >
            {day}
          </span>
        ))}
      </div>

      <div
        ref={gridRef}
        role="grid"
        aria-label={monthLabel}
        onKeyDown={onKeyDown}
        className="grid grid-cols-7 gap-0.5"
      >
        {cells.map((iso) => {
          const date = parseIsoDate(iso);
          const inMonth = date ? date.getMonth() === monthIndex : false;
          const isSelected = iso === value;
          const isToday = iso === today;
          const isDisabled = unavailable(iso);
          return (
            <button
              key={iso}
              type="button"
              role="gridcell"
              data-date={iso}
              aria-selected={isSelected}
              aria-current={isToday ? "date" : undefined}
              aria-label={formatLongDate(iso)}
              tabIndex={iso === cursor ? 0 : -1}
              disabled={isDisabled}
              onClick={() => {
                setCursor(iso);
                onChange(iso);
                onConfirm?.();
              }}
              className={cn(
                "flex h-9 items-center justify-center rounded-sm text-[13px] tabular-nums",
                "focus-visible:focus-ring focus-visible:outline-none",
                !inMonth && "text-ink-muted/50",
                inMonth && !isSelected && "text-ink hover:bg-surface-muted",
                isSelected && "bg-brand font-semibold text-white",
                isToday && !isSelected && "ring-1 ring-line-strong ring-inset",
                isDisabled &&
                  "cursor-not-allowed text-ink-muted/40 line-through hover:bg-transparent",
              )}
            >
              {date ? date.getDate() : ""}
            </button>
          );
        })}
      </div>

      <div className="flex items-center justify-between gap-2 border-t border-line pt-2">
        <button
          type="button"
          onClick={() => {
            if (unavailable(today)) return;
            setCursor(today);
            setMonth(`${today.slice(0, 7)}-01`);
            onChange(today);
            onConfirm?.();
          }}
          disabled={unavailable(today)}
          className="text-[12px] font-medium text-brand hover:underline focus-visible:focus-ring focus-visible:outline-none disabled:text-ink-muted disabled:no-underline"
        >
          Today
        </button>
        {value ? (
          <span className="text-[11px] text-ink-muted">Selected {formatLongDate(value)}</span>
        ) : null}
      </div>
    </div>
  );
}

/** A label + calendar composition for places that are not a popover. */
export function CalendarField({ label, children }: { label: ReactNode; children: ReactNode }) {
  const id = useId();
  return (
    <div className="flex flex-col gap-1.5">
      <span id={id} className="text-body-sm font-medium text-ink">
        {label}
      </span>
      <div role="group" aria-labelledby={id}>
        {children}
      </div>
    </div>
  );
}

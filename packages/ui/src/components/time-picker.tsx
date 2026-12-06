"use client";

import { useId, useMemo, useState, type ReactNode } from "react";
import { Clock } from "lucide-react";
import { cn } from "../lib/cn";
import { Popover, PopoverContent, PopoverTrigger } from "./popover";
import { FieldShell } from "./field";

/** "14:30" → "2:30 pm". The stored value stays 24-hour. */
export function formatTime12(value: string | null | undefined): string {
  if (!value || !/^\d{2}:\d{2}$/.test(value)) return "";
  const [hours, minutes] = value.split(":").map(Number) as [number, number];
  const suffix = hours >= 12 ? "pm" : "am";
  const twelve = hours % 12 === 0 ? 12 : hours % 12;
  return `${twelve}:${String(minutes).padStart(2, "0")} ${suffix}`;
}

/** Every selectable time in a day, at a fixed step, as "HH:MM". */
export function timeOptions(step = 30, extra?: string | null): string[] {
  const times: string[] = [];
  for (let minutes = 0; minutes < 24 * 60; minutes += step) {
    times.push(
      `${String(Math.floor(minutes / 60)).padStart(2, "0")}:${String(minutes % 60).padStart(2, "0")}`,
    );
  }
  // A saved value that is not on the grid (an older 08:10 opening time) must
  // still be visible and selectable rather than silently dropped.
  if (extra && /^\d{2}:\d{2}$/.test(extra) && !times.includes(extra)) {
    times.push(extra);
    times.sort();
  }
  return times;
}

export type TimePickerProps = {
  value?: string | null;
  onChange: (value: string) => void;
  label?: ReactNode;
  hideLabel?: boolean;
  "aria-label"?: string;
  step?: 15 | 30 | 60;
  hint?: ReactNode;
  error?: string | null;
  disabled?: boolean;
  size?: "sm" | "md";
  className?: string;
  containerClassName?: string;
};

/**
 * A custom time field.
 *
 * `input[type=time]` shows an AM/PM spinner chosen by the browser, and on a
 * phone it opens a wheel that ignores the 30-minute rhythm a shop actually
 * runs on. This popover lists the day in 12-hour labels while keeping a 24-hour
 * string in state, so opening hours and check-in times read the way staff speak.
 */
export function TimePicker({
  value,
  onChange,
  label,
  hideLabel = false,
  "aria-label": ariaLabel,
  step = 30,
  hint,
  error,
  disabled,
  size = "md",
  className,
  containerClassName,
}: TimePickerProps) {
  const id = useId();
  const [open, setOpen] = useState(false);
  const options = useMemo(() => timeOptions(step, value), [step, value]);

  return (
    <FieldShell
      id={id}
      label={hideLabel ? undefined : label}
      hint={hint}
      error={error}
      disabled={disabled}
      className={containerClassName}
    >
      {({ inputId, describedBy, invalid }) => (
        <Popover open={open} onOpenChange={setOpen}>
          <PopoverTrigger asChild>
            <button
              id={inputId}
              type="button"
              aria-label={hideLabel ? ariaLabel : undefined}
              aria-describedby={describedBy}
              aria-invalid={invalid || undefined}
              aria-haspopup="listbox"
              disabled={disabled}
              className={cn(
                "flex w-full items-center gap-2 rounded-md border border-line-strong bg-surface px-2.5 text-left text-ink",
                "hover:border-ink-muted/60 focus-visible:border-brand focus-visible:shadow-[0_0_0_3px_var(--focus-ring-color)] focus-visible:outline-none",
                "disabled:cursor-not-allowed disabled:bg-surface-muted disabled:text-ink-muted",
                size === "md" ? "h-12 text-body" : "h-11 text-body-sm",
                invalid && "border-danger",
                !value && "text-ink-muted",
                className,
              )}
            >
              <Clock
                aria-hidden="true"
                className="size-4 shrink-0 text-ink-muted"
                strokeWidth={1.75}
              />
              <span className="truncate tabular-nums">
                {value ? formatTime12(value) : "Set a time"}
              </span>
            </button>
          </PopoverTrigger>
          <PopoverContent className="w-[264px] p-2">
            <p className="px-1 pb-1 text-[11px] font-semibold tracking-wide text-ink-muted uppercase">
              {formatTime12(value) || "Choose a time"}
            </p>
            <div
              role="listbox"
              aria-label="Time"
              className="grid max-h-64 grid-cols-3 gap-1 overflow-y-auto"
            >
              {options.map((time) => {
                const selected = time === value;
                return (
                  <button
                    key={time}
                    type="button"
                    role="option"
                    aria-selected={selected}
                    onClick={() => {
                      onChange(time);
                      setOpen(false);
                    }}
                    className={cn(
                      "flex h-11 items-center justify-center rounded-sm text-[12px] tabular-nums",
                      "focus-visible:focus-ring focus-visible:outline-none",
                      selected
                        ? "bg-brand font-semibold text-white"
                        : "text-ink hover:bg-surface-muted",
                    )}
                  >
                    {formatTime12(time)}
                  </button>
                );
              })}
            </div>
          </PopoverContent>
        </Popover>
      )}
    </FieldShell>
  );
}

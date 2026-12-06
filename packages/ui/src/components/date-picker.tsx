"use client";

import { useId, useState, type ReactNode } from "react";
import { CalendarDays } from "lucide-react";
import { cn } from "../lib/cn";
import { Popover, PopoverContent, PopoverTrigger } from "./popover";
import { FieldShell } from "./field";
import { Calendar, formatLongDate } from "./calendar";

export type DatePickerProps = {
  value?: string | null;
  onChange: (value: string) => void;
  label?: ReactNode;
  /** Use when the field's name lives in a table header instead of on screen. */
  hideLabel?: boolean;
  placeholder?: string;
  min?: string;
  max?: string;
  initialMonth?: string;
  hint?: ReactNode;
  error?: string | null;
  required?: boolean;
  disabled?: boolean;
  size?: "sm" | "md";
  /** Passed to the button for lists where the label is visual only. */
  "aria-label"?: string;
  className?: string;
  containerClassName?: string;
};

/**
 * A date field with a custom calendar, not `input[type=date]`.
 *
 * The trigger is a real button so its 44px target, focus ring and disabled
 * state are ours. The popover calendar handles min/max, keyboard movement and
 * month paging, and closes as soon as a day is chosen.
 */
export function DatePicker({
  value,
  onChange,
  label,
  hideLabel = false,
  placeholder = "Pick a date",
  min,
  max,
  initialMonth,
  hint,
  error,
  required,
  disabled,
  size = "md",
  "aria-label": ariaLabel,
  className,
  containerClassName,
}: DatePickerProps) {
  const generatedId = useId();
  const id = generatedId;
  const [open, setOpen] = useState(false);

  return (
    <FieldShell
      id={id}
      label={hideLabel ? undefined : label}
      hint={hint}
      error={error}
      required={required}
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
              aria-haspopup="dialog"
              disabled={disabled}
              className={cn(
                "flex w-full items-center gap-2 rounded-md border border-line-strong bg-surface px-3 text-left text-ink",
                "hover:border-ink-muted/60 focus-visible:border-brand focus-visible:shadow-[0_0_0_3px_var(--focus-ring-color)] focus-visible:outline-none",
                "disabled:cursor-not-allowed disabled:bg-surface-muted disabled:text-ink-muted",
                size === "md" ? "h-12 text-body" : "h-11 text-body-sm",
                invalid && "border-danger",
                !value && "text-ink-muted",
                className,
              )}
            >
              <CalendarDays
                aria-hidden="true"
                className="size-4 shrink-0 text-ink-muted"
                strokeWidth={1.75}
              />
              <span className="truncate">{value ? formatLongDate(value) : placeholder}</span>
            </button>
          </PopoverTrigger>
          <PopoverContent className="w-[324px] p-3">
            <Calendar
              value={value}
              onChange={onChange}
              min={min}
              max={max}
              initialMonth={initialMonth}
              onConfirm={() => setOpen(false)}
            />
          </PopoverContent>
        </Popover>
      )}
    </FieldShell>
  );
}

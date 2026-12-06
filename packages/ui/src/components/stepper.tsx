"use client";

import { Minus, Plus } from "lucide-react";
import { cn } from "../lib/cn";

export type StepperProps = {
  value: number;
  onChange: (value: number) => void;
  min?: number;
  max?: number;
  step?: number;
  label: string;
  /** Keeps the unit visible next to the number. */
  suffix?: string;
  disabled?: boolean;
  className?: string;
};

export function Stepper({
  value,
  onChange,
  min = 1,
  max = 99,
  step = 1,
  label,
  suffix,
  disabled,
  className,
}: StepperProps) {
  const atMin = value <= min;
  const atMax = value >= max;

  const button =
    "flex size-11 items-center justify-center rounded-sm text-ink transition-colors duration-[var(--duration-fast)] hover:bg-surface-muted disabled:opacity-40 disabled:hover:bg-transparent focus-visible:focus-ring focus-visible:outline-none";

  return (
    <div
      className={cn(
        "inline-flex items-center gap-1 rounded-md border border-line-strong bg-surface p-0.5",
        disabled && "opacity-60",
        className,
      )}
      role="group"
      aria-label={label}
    >
      <button
        type="button"
        aria-label={`Decrease ${label}`}
        className={button}
        disabled={disabled || atMin}
        onClick={() => onChange(Math.max(min, value - step))}
      >
        <Minus aria-hidden="true" className="size-4" strokeWidth={2} />
      </button>
      <output
        aria-live="polite"
        className="min-w-10 px-1 text-center text-body font-semibold text-ink tabular"
      >
        {value}
        {suffix ? (
          <span className="ml-0.5 text-body-sm font-normal text-ink-muted">{suffix}</span>
        ) : null}
      </output>
      <button
        type="button"
        aria-label={`Increase ${label}`}
        className={button}
        disabled={disabled || atMax}
        onClick={() => onChange(Math.min(max, value + step))}
      >
        <Plus aria-hidden="true" className="size-4" strokeWidth={2} />
      </button>
    </div>
  );
}

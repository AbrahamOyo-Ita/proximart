"use client";

import { Star } from "lucide-react";
import { useState } from "react";
import { cn } from "../lib/cn";

const sizeMap = { sm: "size-3.5", md: "size-4", lg: "size-5" } as const;

type RatingStarsProps = {
  value: number;
  count?: number;
  size?: keyof typeof sizeMap;
  showValue?: boolean;
  className?: string;
  label?: string;
};

/** Read-only rating. The exact number is always exposed to screen readers. */
export function RatingStars({
  value,
  count,
  size = "md",
  showValue = true,
  className,
  label = "rating",
}: RatingStarsProps) {
  const rounded = Math.round(value * 2) / 2;

  return (
    <span className={cn("inline-flex items-center gap-1.5", className)}>
      <span
        className="inline-flex items-center gap-0.5"
        role="img"
        aria-label={`${value.toFixed(1)} out of 5 ${label}${typeof count === "number" ? `, ${count} reviews` : ""}`}
      >
        {[1, 2, 3, 4, 5].map((star) => {
          const filled = rounded >= star;
          const half = !filled && rounded >= star - 0.5;
          return (
            <span key={star} className="relative inline-flex" aria-hidden="true">
              <Star className={cn(sizeMap[size], "text-line-strong")} strokeWidth={1.75} />
              {filled || half ? (
                <span
                  className="absolute inset-0 overflow-hidden"
                  style={{ width: half ? "50%" : "100%" }}
                >
                  <Star
                    className={cn(sizeMap[size], "fill-lime-500 text-lime-600")}
                    strokeWidth={1.75}
                  />
                </span>
              ) : null}
            </span>
          );
        })}
      </span>
      {showValue ? (
        <span className="text-body-sm font-medium text-ink tabular">{value.toFixed(1)}</span>
      ) : null}
      {typeof count === "number" ? (
        <span className="text-body-sm text-ink-muted">({count})</span>
      ) : null}
    </span>
  );
}

export type RatingInputProps = {
  value: number;
  onChange: (value: number) => void;
  size?: keyof typeof sizeMap;
  label?: string;
  error?: string | null;
  disabled?: boolean;
  className?: string;
};

/**
 * Star input. Roving-tabindex radio group: one tab stop, arrow keys move,
 * hover previews, and the chosen value is announced as "3 of 5 stars".
 */
export function RatingInput({
  value,
  onChange,
  size = "lg",
  label = "Your rating",
  error,
  disabled,
  className,
}: RatingInputProps) {
  const [hovered, setHovered] = useState(0);
  const active = hovered || value;
  const id = "rating-input";

  const onKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    if (event.key === "ArrowRight" || event.key === "ArrowUp") {
      event.preventDefault();
      onChange(Math.min(5, value + 1));
    } else if (event.key === "ArrowLeft" || event.key === "ArrowDown") {
      event.preventDefault();
      onChange(Math.max(1, value - 1));
    } else if (event.key === "Home") {
      event.preventDefault();
      onChange(1);
    } else if (event.key === "End") {
      event.preventDefault();
      onChange(5);
    }
  };

  return (
    <div className={cn("flex flex-col gap-1", className)}>
      <span id={`${id}-label`} className="text-body-sm font-medium text-ink">
        {label}
      </span>
      <div
        role="radiogroup"
        aria-labelledby={`${id}-label`}
        aria-invalid={error ? true : undefined}
        onKeyDown={onKeyDown}
        onMouseLeave={() => setHovered(0)}
        className="inline-flex items-center gap-0.5"
      >
        {[1, 2, 3, 4, 5].map((star) => (
          <button
            key={star}
            type="button"
            role="radio"
            aria-checked={value === star}
            aria-label={`${star} of 5 stars`}
            tabIndex={value === star || (value === 0 && star === 1) ? 0 : -1}
            disabled={disabled}
            onMouseEnter={() => setHovered(star)}
            onFocus={() => setHovered(star)}
            onBlur={() => setHovered(0)}
            onClick={() => onChange(star)}
            className={cn(
              "flex size-11 items-center justify-center rounded-sm",
              "focus-visible:focus-ring focus-visible:outline-none",
              "disabled:pointer-events-none disabled:opacity-50",
            )}
          >
            <Star
              aria-hidden="true"
              className={cn(
                sizeMap[size],
                "transition-[color,fill] duration-[var(--duration-fast)]",
                active >= star ? "fill-lime-500 text-lime-600" : "text-line-strong",
              )}
              strokeWidth={1.75}
            />
          </button>
        ))}
        <span className="ml-2 text-body-sm text-ink-muted" aria-live="polite">
          {value > 0 ? `${value}/5` : ""}
        </span>
      </div>
      {error ? (
        <p role="alert" className="text-body-sm text-danger">
          {error}
        </p>
      ) : null}
    </div>
  );
}

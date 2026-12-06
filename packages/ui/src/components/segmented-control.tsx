"use client";

import { motion } from "motion/react";
import { useId, type ReactNode } from "react";
import { cn } from "../lib/cn";
import { useReducedMotion } from "../lib/use-reduced-motion";
import { transitionBase } from "../lib/motion";

export type SegmentedOption<T extends string> = {
  value: T;
  label: ReactNode;
  icon?: ReactNode;
  disabled?: boolean;
};

export type SegmentedControlProps<T extends string> = {
  options: SegmentedOption<T>[];
  value: T;
  onValueChange: (value: T) => void;
  label: string;
  size?: "sm" | "md";
  className?: string;
  fullWidth?: boolean;
};

/**
 * Two-to-four exclusive options where seeing all choices matters. Native radio
 * inputs underneath, so arrow keys and screen readers work for free.
 */
export function SegmentedControl<T extends string>({
  options,
  value,
  onValueChange,
  label,
  size = "md",
  className,
  fullWidth = false,
}: SegmentedControlProps<T>) {
  const groupId = useId();
  const reduceMotion = useReducedMotion();

  return (
    <div
      role="radiogroup"
      aria-label={label}
      className={cn(
        "inline-flex rounded-md border border-line bg-surface-muted p-1",
        fullWidth && "flex w-full",
        className,
      )}
    >
      {options.map((option) => {
        const selected = option.value === value;
        return (
          <button
            key={option.value}
            type="button"
            role="radio"
            aria-checked={selected}
            aria-label={typeof option.label === "string" ? option.label : undefined}
            disabled={option.disabled}
            onClick={() => onValueChange(option.value)}
            className={cn(
              "relative flex min-h-9 items-center justify-center gap-1.5 rounded-sm px-3 text-body-sm font-medium",
              "transition-colors duration-[var(--duration-fast)]",
              "focus-visible:focus-ring focus-visible:outline-none",
              "disabled:pointer-events-none disabled:opacity-50",
              fullWidth && "flex-1",
              size === "md" ? "h-12" : "h-11",
              selected ? "text-brand" : "text-ink-muted hover:text-ink",
            )}
          >
            {selected ? (
              <motion.span
                layoutId={reduceMotion ? undefined : `segmented-${groupId}`}
                className="absolute inset-0 rounded-sm bg-surface shadow-sm"
                transition={reduceMotion ? { duration: 0 } : transitionBase}
              />
            ) : null}
            {option.icon ? (
              <span aria-hidden="true" className="relative [&_svg]:size-4">
                {option.icon}
              </span>
            ) : null}
            <span className="relative">{option.label}</span>
          </button>
        );
      })}
    </div>
  );
}

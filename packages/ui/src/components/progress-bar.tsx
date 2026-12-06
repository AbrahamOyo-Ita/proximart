"use client";

import * as ProgressPrimitive from "@radix-ui/react-progress";
import { cn } from "../lib/cn";

export type ProgressBarProps = {
  value?: number;
  max?: number;
  label?: string;
  /** Hides the numeric readout but keeps it for screen readers. */
  hideValue?: boolean;
  /** Visually hides the label but keeps it as the control's accessible name. */
  hideLabel?: boolean;
  tone?: "brand" | "lime" | "success" | "warning" | "danger" | "neutral";
  size?: "sm" | "md";
  indeterminate?: boolean;
  className?: string;
};

const toneMap = {
  brand: "bg-brand",
  lime: "bg-lime-500",
  success: "bg-success",
  warning: "bg-warning",
  danger: "bg-danger",
  neutral: "bg-ink-muted",
} as const;

export function ProgressBar({
  value = 0,
  max = 100,
  label,
  hideValue = false,
  hideLabel = false,
  tone = "brand",
  size = "md",
  indeterminate = false,
  className,
}: ProgressBarProps) {
  const percent = Math.max(0, Math.min(100, Math.round((value / max) * 100)));

  return (
    <div className={cn("flex w-full flex-col gap-1.5", className)}>
      {label && hideLabel ? <span className="sr-only">{label}</span> : null}
      {(label && !hideLabel) || !hideValue ? (
        <div className="flex items-baseline justify-between gap-2">
          {label && !hideLabel ? <span className="text-body-sm font-medium text-ink">{label}</span> : <span />}
          {hideValue ? null : (
            <span className="text-caption text-ink-muted tabular">{percent}%</span>
          )}
        </div>
      ) : null}
      <ProgressPrimitive.Root
        value={indeterminate ? null : percent}
        max={100}
        aria-label={label ?? "Progress"}
        aria-valuetext={indeterminate ? "Loading" : `${percent}%`}
        className={cn(
          "relative w-full overflow-hidden rounded-full bg-surface-muted",
          size === "md" ? "h-2" : "h-1.5",
        )}
      >
        <ProgressPrimitive.Indicator
          className={cn(
            "h-full rounded-full transition-transform duration-[var(--duration-base)] ease-out",
            toneMap[tone],
            indeterminate && "w-1/3 animate-pulse",
          )}
          style={indeterminate ? undefined : { transform: `translateX(-${100 - percent}%)` }}
        />
      </ProgressPrimitive.Root>
    </div>
  );
}

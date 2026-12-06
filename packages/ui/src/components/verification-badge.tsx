"use client";

import {
  BadgeCheck,
  Building2,
  Fingerprint,
  MapPin,
  Landmark,
  ShieldCheck,
  Smartphone,
  type LucideIcon,
} from "lucide-react";
import { verificationCopy, type VerificationLevel } from "@proximart/shared";
import { cn } from "../lib/cn";
import { Tooltip } from "./tooltip";

const iconFor: Record<VerificationLevel, LucideIcon> = {
  phone: Smartphone,
  identity: Fingerprint,
  business: Building2,
  category: BadgeCheck,
  field: MapPin,
  payout: Landmark,
};

const order: VerificationLevel[] = ["identity", "business", "category", "field", "phone"];

export type VerificationBadgeProps = {
  level: VerificationLevel;
  size?: "sm" | "md";
  /** Icon only by default: the tooltip carries the meaning. */
  showLabel?: boolean;
  className?: string;
};

/**
 * Every badge says exactly what was checked and that it is not a quality
 * guarantee. The wording comes from packages/shared so no screen can reword it.
 */
export function VerificationBadge({
  level,
  size = "sm",
  showLabel = false,
  className,
}: VerificationBadgeProps) {
  const Icon = iconFor[level];
  const copy = verificationCopy[level];

  if (level === "phone" && !showLabel) return null; // too noisy to show on cards

  return (
    <Tooltip
      content={
        <span className="flex flex-col gap-1">
          <span className="font-semibold">{copy.label}</span>
          <span className="text-white/85">{copy.explanation}</span>
        </span>
      }
    >
      <span
        tabIndex={0}
        role="img"
        aria-label={`${copy.label}. ${copy.explanation}`}
        className={cn(
          "inline-flex items-center gap-1 rounded-full border border-teal-200 bg-teal-50 font-medium text-brand",
          "focus-visible:focus-ring focus-visible:outline-none",
          size === "sm" ? "h-6 min-h-6 px-1.5 text-caption" : "h-7 px-2 text-body-sm",
          className,
        )}
      >
        <Icon
          aria-hidden="true"
          className={size === "sm" ? "size-3.5" : "size-4"}
          strokeWidth={1.75}
        />
        {showLabel ? <span>{copy.short}</span> : null}
      </span>
    </Tooltip>
  );
}

export function VerificationList({
  levels,
  size = "sm",
  max = 3,
  className,
}: {
  levels: VerificationLevel[];
  size?: "sm" | "md";
  max?: number;
  className?: string;
}) {
  const sorted = [...levels].sort((a, b) => order.indexOf(a) - order.indexOf(b)).slice(0, max);
  if (sorted.length === 0) return null;

  return (
    <span className={cn("inline-flex items-center gap-1", className)}>
      {sorted.map((level) => (
        <VerificationBadge key={level} level={level} size={size} />
      ))}
    </span>
  );
}

/** The verified seller trust strip used on store and listing pages. */
export function VerificationSummary({ levels }: { levels: VerificationLevel[] }) {
  return (
    <div className="flex flex-col gap-2">
      {levels.map((level) => (
        <div key={level} className="flex items-start gap-2.5">
          <ShieldCheck
            aria-hidden="true"
            className="mt-0.5 size-4 shrink-0 text-brand"
            strokeWidth={1.75}
          />
          <div className="flex flex-col">
            <span className="text-body-sm font-medium text-ink">
              {verificationCopy[level].label}
            </span>
            <span className="text-caption text-ink-muted">
              {verificationCopy[level].explanation}
            </span>
          </div>
        </div>
      ))}
    </div>
  );
}

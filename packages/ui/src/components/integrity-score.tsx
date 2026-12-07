"use client";

import { Info } from "lucide-react";
import { useId } from "react";
import { cn } from "../lib/cn";
import { Sheet, SheetContent, SheetTrigger } from "./sheet";
import { INTEGRITY_BANDS, bandForScore, type IntegrityBreakdown } from "@proximart/shared";

const bandColour: Record<string, string> = {
  excellent: "var(--color-teal-600)",
  strong: "var(--color-success)",
  fair: "var(--color-warning)",
  building: "var(--color-danger)",
};

const bandSoft: Record<string, string> = {
  excellent: "bg-teal-50 text-brand",
  strong: "bg-success-soft text-success-ink",
  fair: "bg-warning-soft text-warning-ink",
  building: "bg-danger-soft text-danger-ink",
};

const sizeMap = {
  sm: { box: 32, stroke: 3, text: "text-[11px]" },
  md: { box: 44, stroke: 3.5, text: "text-body-sm" },
  lg: { box: 64, stroke: 4.5, text: "text-title" },
} as const;

export type IntegrityScoreProps = {
  /** `null` for a new provider: too little history to score yet. Never shown as zero. */
  score: number | null;
  size?: keyof typeof sizeMap;
  /** When present, the sheet shows the full weighted breakdown. */
  breakdown?: IntegrityBreakdown | null;
  className?: string;
  /** Hide the "Integrity" caption beside the ring. */
  compact?: boolean;
};

/**
 * The Integrity Score is public, explained and tappable — never a mystery
 * number. The ring is the visual; the sheet is the receipt.
 */
export function IntegrityScore({
  score,
  size = "md",
  breakdown,
  className,
  compact = false,
}: IntegrityScoreProps) {
  const headingId = useId();
  const isNew = score === null;
  const band = bandForScore(score ?? 0);
  const dims = sizeMap[size];
  const radius = (dims.box - dims.stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  const clamped = Math.max(0, Math.min(100, score ?? 0));
  const dash = isNew ? 0 : (clamped / 100) * circumference;
  const colour = isNew ? "var(--color-ink-muted)" : (bandColour[band] ?? bandColour.building);
  const bandLabel = isNew ? "New provider" : INTEGRITY_BANDS[band].label;

  return (
    <Sheet>
      <SheetTrigger asChild>
        <button
          type="button"
          className={cn(
            "group inline-flex items-center gap-2 rounded-full text-left",
            "focus-visible:focus-ring focus-visible:outline-none",
            compact ? "min-h-11 min-w-11 justify-center" : "min-h-11 pr-2",
            className,
          )}
          aria-label={
            isNew
              ? "New provider, no Integrity Score yet. Tap to see how the score is built."
              : `Integrity Score ${clamped} out of 100, ${bandLabel}. Tap to see how it is calculated.`
          }
        >
          <span
            className="relative inline-flex items-center justify-center"
            style={{ width: dims.box, height: dims.box }}
          >
            <svg
              aria-hidden="true"
              width={dims.box}
              height={dims.box}
              viewBox={`0 0 ${dims.box} ${dims.box}`}
              className="-rotate-90"
            >
              <circle
                cx={dims.box / 2}
                cy={dims.box / 2}
                r={radius}
                fill="none"
                stroke="var(--color-line)"
                strokeWidth={dims.stroke}
              />
              <circle
                cx={dims.box / 2}
                cy={dims.box / 2}
                r={radius}
                fill="none"
                stroke={colour}
                strokeWidth={dims.stroke}
                strokeLinecap="round"
                strokeDasharray={`${dash} ${circumference}`}
                className="transition-[stroke-dasharray] duration-[var(--duration-slow)] ease-out"
              />
            </svg>
            <span
              className={cn(
                "absolute inset-0 flex items-center justify-center font-semibold text-ink tabular",
                dims.text,
              )}
            >
              {isNew ? "New" : clamped}
            </span>
          </span>
          {compact ? null : (
            <span className="flex flex-col">
              <span className="text-caption leading-tight text-ink-muted">Integrity</span>
              <span className="text-body-sm leading-tight font-medium" style={{ color: colour }}>
                {bandLabel}
              </span>
            </span>
          )}
        </button>
      </SheetTrigger>

      <SheetContent
        title="Integrity Score"
        description={
          isNew
            ? "New provider · not scored yet"
            : `${clamped} out of 100 · ${bandLabel} · ${INTEGRITY_BANDS[band].range}`
        }
      >
        <div className="flex flex-col gap-5 pb-4" aria-labelledby={headingId}>
          {isNew ? (
            <div className="flex flex-col gap-1 rounded-md bg-surface-muted p-4">
              <span className="text-body font-semibold text-ink">New provider</span>
              <p className="text-body-sm text-ink-muted">
                Not enough completed work on Proximart to score yet. A score appears after the first
                few jobs. Check the Verification Badge for what Proximart has already confirmed.
              </p>
            </div>
          ) : (
            <div className={cn("flex items-start gap-3 rounded-md p-4", bandSoft[band])}>
              <span className="text-h2 leading-none font-bold tabular">{clamped}</span>
              <div className="flex flex-col gap-1">
                <span className="text-body font-semibold">{bandLabel}</span>
                <p className="text-body-sm">{breakdown?.summary ?? INTEGRITY_BANDS[band].blurb}</p>
              </div>
            </div>
          )}

          {breakdown && !isNew ? (
            <div className="flex flex-col gap-3">
              <h3 className="text-body font-semibold text-ink">How this score is calculated</h3>
              <ul className="flex flex-col gap-3">
                {breakdown.components.map((component) => (
                  <li key={component.key} className="flex flex-col gap-1.5">
                    <div className="flex items-baseline justify-between gap-3">
                      <span className="text-body-sm font-medium text-ink">{component.label}</span>
                      <span className="text-caption text-ink-muted tabular">
                        {component.points}/100 · weight {component.weight}%
                      </span>
                    </div>
                    <div className="h-1.5 overflow-hidden rounded-full bg-surface-muted">
                      <div
                        className="h-full rounded-full transition-[width] duration-[var(--duration-slow)] ease-out"
                        style={{
                          width: `${Math.max(2, Math.round(component.points))}%`,
                          backgroundColor: colour,
                        }}
                      />
                    </div>
                    <p className="text-caption text-ink-muted">{component.description}</p>
                  </li>
                ))}
              </ul>
              <p className="border-t border-line pt-3 text-caption text-ink-muted">
                Updated {new Date(breakdown.updated_at).toLocaleDateString("en-NG")}. Reviews are
                only counted when they come from a paid order or a completed booking.
              </p>
            </div>
          ) : (
            <div className="flex flex-col gap-2 rounded-md border border-line p-4">
              <h3 className="text-body font-semibold text-ink">What moves this score</h3>
              <p className="text-body-sm text-ink-muted">
                Verification depth, completed jobs, review quality, how disputes are resolved,
                response time and how long the account has been active on Proximart.
              </p>
            </div>
          )}

          <p className="flex items-start gap-2 rounded-md bg-surface-muted p-3 text-caption text-ink-muted">
            <Info aria-hidden="true" className="mt-0.5 size-3.5 shrink-0" strokeWidth={1.75} />
            <span>
              A high score is a track record, not a guarantee. Always pay through Proximart Pay so
              the Resolution Centre can help if something goes wrong.
            </span>
          </p>
        </div>
      </SheetContent>
    </Sheet>
  );
}

"use client";

import { cn } from "@proximart/ui";
import { useCountdownNow } from "@/components/workspace/use-countdown";

export type SlaState = "breached" | "at_risk" | "on_track" | "unknown";

/**
 * SLA state always carries a label *and* a colour. Colour alone is not a
 * status: a clock that reads "Overdue by 2h" survives greyscale, a screenshot
 * and a screen reader.
 */
export function slaState(dueAt: string, now: number | null): { state: SlaState; label: string } {
  if (now === null) return { state: "unknown", label: "Checking clock" };
  const diff = new Date(dueAt).getTime() - now;
  if (Number.isNaN(diff)) return { state: "unknown", label: "No SLA set" };
  const minutes = Math.round(Math.abs(diff) / 60_000);
  const duration =
    minutes >= 1440
      ? `${Math.floor(minutes / 1440)}d ${Math.floor((minutes % 1440) / 60)}h`
      : minutes >= 60
        ? `${Math.floor(minutes / 60)}h ${minutes % 60}m`
        : `${minutes}m`;
  if (diff < 0) return { state: "breached", label: `Overdue by ${duration}` };
  if (diff < 4 * 3_600_000) return { state: "at_risk", label: `Due in ${duration}` };
  return { state: "on_track", label: `Due in ${duration}` };
}

const tone: Record<SlaState, string> = {
  breached: "bg-danger-soft text-danger-ink",
  at_risk: "bg-warning-soft text-warning-ink",
  on_track: "bg-success-soft text-success-ink",
  unknown: "bg-surface-muted text-ink-muted",
};

export function SlaBadge({ dueAt, className }: { dueAt: string; className?: string }) {
  const now = useCountdownNow(60_000);
  const { state, label } = slaState(dueAt, now);
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-[11px] leading-4 font-medium whitespace-nowrap",
        tone[state],
        className,
      )}
    >
      <span aria-hidden="true" className="size-1.5 rounded-full bg-current" />
      <span className="sr-only">SLA: </span>
      {label}
    </span>
  );
}

/** Age since submission — for queues where what matters is time waited. */
export function AgeLabel({ since, className }: { since: string; className?: string }) {
  const now = useCountdownNow(60_000);
  if (now === null) return <span className={cn("text-ink-muted", className)}>—</span>;
  const minutes = Math.max(0, Math.round((now - new Date(since).getTime()) / 60_000));
  const label =
    minutes >= 1440
      ? `${Math.floor(minutes / 1440)}d ${Math.floor((minutes % 1440) / 60)}h`
      : minutes >= 60
        ? `${Math.floor(minutes / 60)}h ${minutes % 60}m`
        : `${minutes}m`;
  return <span className={cn("whitespace-nowrap", className)}>{label} old</span>;
}

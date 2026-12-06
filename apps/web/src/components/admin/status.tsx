import { Badge } from "@proximart/ui";
import type { ComponentProps } from "react";

type Tone = NonNullable<ComponentProps<typeof Badge>["tone"]>;

const TONES: Record<string, Tone> = {
  active: "success",
  live: "success",
  approved: "success",
  visible: "success",
  success: "success",
  successful: "success",
  matched: "success",
  resolved: "neutral",
  kept: "neutral",
  on_track: "success",
  pending: "warning",
  new: "warning",
  open: "warning",
  processing: "info",
  awaiting_evidence: "warning",
  needs_call: "warning",
  in_review: "warning",
  investigating: "warning",
  at_risk: "danger",
  restricted: "warning",
  hidden: "neutral",
  dismissed: "neutral",
  removed: "danger",
  rejected: "danger",
  suspended: "danger",
  banned: "danger",
  failed: "danger",
  stuck: "danger",
  mismatch: "danger",
  missing_in_provider: "danger",
  disputed: "danger",
  breached: "danger",
  appealed: "danger",
  decision_due: "warning",
  decided: "success",
};

export function statusTone(status: string): Tone {
  return TONES[status] ?? "neutral";
}

/** A status is never a bare coloured dot: the word is always there. */
export function StatusBadge({ status, label }: { status: string; label?: string }) {
  return (
    <Badge tone={statusTone(status)} dot>
      {label ?? status.replaceAll("_", " ")}
    </Badge>
  );
}

"use client";

import { Switch, cn, toast } from "@proximart/ui";
import type { WorkspaceRole } from "@proximart/shared";
import { useAvailabilityToggle } from "@/features/workspace/queries";

/**
 * "Accepting new work", saved the instant it is tapped.
 *
 * The switch is the whole control — no Save button. A failure rolls the state
 * back and says so, because a toggle that silently reverts is worse than one
 * that never moved.
 */
export function AvailabilityToggle({
  role,
  value,
  className,
}: {
  role: WorkspaceRole;
  value: boolean;
  className?: string;
}) {
  const toggle = useAvailabilityToggle(role);

  return (
    <label
      className={cn(
        "flex min-h-11 items-center gap-3 rounded-md border border-line bg-surface px-3",
        className,
      )}
    >
      <span aria-hidden="true" className={cn("size-2 rounded-full", value ? "bg-success" : "bg-ink-muted")} />
      <span className="flex-1">
        <span className="block text-body-sm font-semibold text-ink">Accepting new work</span>
        <span className="block text-caption text-ink-muted">
          {value ? "You appear in search and can receive leads." : "Your profile is hidden from new enquiries."}
        </span>
      </span>
      <Switch
        aria-label="Accepting new work"
        checked={value}
        disabled={toggle.isPending}
        onCheckedChange={(next) =>
          toggle.mutate(next, {
            onSuccess: () =>
              toast.success(next ? "You are open for work" : "New enquiries paused"),
            onError: () =>
              toast.error("That did not save", {
                description: "Your previous setting is still in place. Check your connection.",
              }),
          })
        }
      />
    </label>
  );
}

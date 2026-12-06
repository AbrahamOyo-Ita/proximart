"use client";

import { useState } from "react";
import {
  Button,
  Dialog,
  DialogBody,
  DialogContent,
  DialogFooter,
  DialogHeader,
  Input,
  Textarea,
  cn,
} from "@proximart/ui";
import { AlertTriangle, ShieldAlert } from "lucide-react";

export const MIN_REASON = 10;

/**
 * One dialog for every sensitive action.
 *
 * It names the exact record, states the consequence in the row it will change,
 * and refuses to submit until the reason clears 10 characters. A permanent ban
 * additionally demands the person's name typed out — the same friction a
 * support lead would want before ending someone's account.
 */
export function ActionDialog({
  open,
  onOpenChange,
  title,
  record,
  consequence,
  confirmLabel,
  tone = "destructive",
  requireTypedName,
  reasonLabel = "Reason (staff can read this; it is written to the audit log)",
  reasonPlaceholder = "What did you see, and what did you check?",
  isPending,
  error,
  onConfirm,
  extra,
  templates,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  /** The exact record: name, id, amount. */
  record: string;
  consequence: string;
  confirmLabel: string;
  tone?: "destructive" | "primary";
  requireTypedName?: string;
  reasonLabel?: string;
  reasonPlaceholder?: string;
  isPending?: boolean;
  error?: string | null;
  onConfirm: (input: { reason: string; typedName?: string }) => void;
  /** Extra required fields a decision template may need. */
  extra?: React.ReactNode;
  /** Ready-made reasons, so decisions are phrased consistently. */
  templates?: { label: string; text: string }[];
}) {
  const [reason, setReason] = useState("");
  const [typedName, setTypedName] = useState("");

  const typedOk = !requireTypedName || typedName.trim().toLowerCase() === requireTypedName.trim().toLowerCase();
  const reasonOk = reason.trim().length >= MIN_REASON;
  const canSubmit = reasonOk && typedOk && !isPending;

  const handleOpenChange = (next: boolean) => {
    if (!next) {
      setReason("");
      setTypedName("");
    }
    onOpenChange(next);
  };

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent size="md" aria-describedby="action-consequence">
        <DialogHeader>
          <div className="flex items-start gap-2">
            <span
              aria-hidden="true"
              className={cn(
                "mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-full",
                tone === "destructive" ? "bg-danger-soft text-danger-ink" : "bg-teal-50 text-brand",
              )}
            >
              {tone === "destructive" ? (
                <ShieldAlert className="size-4" />
              ) : (
                <AlertTriangle className="size-4" />
              )}
            </span>
            <div>
              <h2 className="text-h3 font-semibold text-ink">{title}</h2>
              <p className="mt-0.5 text-body-sm font-medium text-ink">{record}</p>
            </div>
          </div>
        </DialogHeader>

        <DialogBody className="flex flex-col gap-3">
          <p id="action-consequence" className="rounded-md bg-surface-muted px-3 py-2 text-body-sm text-ink">
            {consequence}
          </p>

          {extra}

          {requireTypedName ? (
            <Input
              label={`Type “${requireTypedName}” to confirm`}
              value={typedName}
              onChange={(event) => setTypedName(event.target.value)}
              autoComplete="off"
              spellCheck={false}
              error={typedName.length > 0 && !typedOk ? "That does not match the name on the record." : null}
            />
          ) : null}

          {templates && templates.length > 0 ? (
            <div className="flex flex-wrap gap-1.5">
              <span className="self-center text-[11px] text-ink-muted">Templates:</span>
              {templates.map((template) => (
                <button
                  key={template.label}
                  type="button"
                  onClick={() => setReason(template.text)}
                  className="rounded-full border border-line px-2 py-0.5 text-[11px] text-ink hover:border-line-strong hover:bg-surface-muted focus-visible:focus-ring focus-visible:outline-none"
                >
                  {template.label}
                </button>
              ))}
            </div>
          ) : null}

          <div>
            <Textarea
              label={reasonLabel}
              value={reason}
              onChange={(event) => setReason(event.target.value)}
              placeholder={reasonPlaceholder}
              rows={3}
              hint={`${reason.trim().length}/${MIN_REASON} characters minimum`}
              error={reason.length > 0 && !reasonOk ? "Add a little more detail — at least 10 characters." : null}
            />
          </div>

          {error ? (
            <p role="alert" className="rounded-md border border-danger bg-danger-soft px-3 py-2 text-body-sm text-danger-ink">
              {error}
            </p>
          ) : null}
        </DialogBody>

        <DialogFooter>
          <Button variant="ghost" size="sm" onClick={() => onOpenChange(false)} disabled={isPending}>
            Cancel
          </Button>
          <Button
            variant={tone === "destructive" ? "destructive" : "primary"}
            size="sm"
            isLoading={isPending}
            disabled={!canSubmit}
            onClick={() => onConfirm({ reason: reason.trim(), typedName: typedName.trim() })}
          >
            {confirmLabel}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

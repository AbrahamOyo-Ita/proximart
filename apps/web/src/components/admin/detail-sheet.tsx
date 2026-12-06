"use client";

import type { ReactNode } from "react";
import { Sheet, SheetContent, cn } from "@proximart/ui";

/**
 * The side panel every list opens into.
 *
 * A row click keeps the list mounted underneath, so a reviewer can close the
 * panel with Escape and still be exactly where they were.
 */
export function DetailSheet({
  open,
  onOpenChange,
  title,
  subtitle,
  children,
  footer,
  width = "wide",
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  subtitle?: string;
  children: ReactNode;
  footer?: ReactNode;
  width?: "wide" | "narrow";
}) {
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side="right"
        hideHandle
        title={title}
        className={width === "wide" ? "w-[min(620px,100vw)]" : "w-[min(440px,100vw)]"}
      >
        <div className="flex-1 overflow-y-auto px-4 py-3">
          <header className="pb-3">
            <h2 className="text-h3 font-semibold text-ink">{title}</h2>
            {subtitle ? <p className="mt-0.5 text-body-sm text-ink-muted">{subtitle}</p> : null}
          </header>
          <div className="flex flex-col gap-4">{children}</div>
        </div>
        {footer ? <div className={cn("border-t border-line px-4 py-3")}>{footer}</div> : null}
      </SheetContent>
    </Sheet>
  );
}

/** Label/value row used across detail panels. */
export function DetailRow({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex items-baseline justify-between gap-3 border-b border-line py-1.5 last:border-0">
      <dt className="text-[12px] text-ink-muted">{label}</dt>
      <dd className="text-right text-body-sm text-ink">{children}</dd>
    </div>
  );
}

export function DetailBlock({ title, children, actions }: { title: string; children: ReactNode; actions?: ReactNode }) {
  return (
    <section>
      <div className="mb-1.5 flex items-center justify-between gap-2">
        <h3 className="text-[11px] font-semibold tracking-wide text-ink-muted uppercase">{title}</h3>
        {actions}
      </div>
      {children}
    </section>
  );
}

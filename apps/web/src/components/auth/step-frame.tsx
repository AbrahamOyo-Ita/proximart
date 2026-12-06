"use client";

import { cn } from "@proximart/ui";
import type { ReactNode } from "react";

/**
 * One step, one idea. The heading is the question, the description is the why,
 * and anything red appears in a single live region above the actions.
 */
export function StepFrame({
  title,
  description,
  children,
  footer,
  className,
}: {
  title: string;
  description?: string;
  children: ReactNode;
  footer?: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("flex flex-col gap-4", className)}>
      <div className="flex flex-col gap-1">
        <h2 className="text-h3 font-semibold text-pretty text-ink">{title}</h2>
        {description ? <p className="text-body-sm text-pretty text-ink-muted">{description}</p> : null}
      </div>
      {children}
      {footer ? <div className="flex flex-col gap-2 pt-1">{footer}</div> : null}
    </div>
  );
}

/** Errors say what happened and what to do; never a code, never a stack. */
export function StepError({ message, id }: { message: string | null; id?: string }) {
  if (!message) return null;
  return (
    <p
      id={id}
      role="alert"
      className="rounded-md border border-danger/30 bg-danger-soft px-3 py-2 text-body-sm text-danger-ink"
    >
      {message}
    </p>
  );
}

"use client";

import { cn } from "@proximart/ui";
import type { ReactNode } from "react";
import { useAuthSurface } from "./auth-context";

/**
 * One step, one idea. The heading is the question, the description is the why,
 * and anything red appears in a single live region above the actions.
 *
 * On the full /sign-in and /sign-up pages the step title is the page's h1 (the
 * page draws no heading of its own, so nothing is said twice). In the sheet it
 * is an h2 under the sheet's own title.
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
  const onPage = useAuthSurface() === "page";
  const Heading = onPage ? "h1" : "h2";

  return (
    <div className={cn("flex flex-col gap-4", onPage && "gap-5", className)}>
      <div className={cn("flex flex-col gap-1.5", onPage && "gap-2.5 pb-2")}>
        <Heading className={cn("text-pretty text-ink", onPage ? "text-h1" : "text-h3")}>
          {title}
        </Heading>
        {description ? (
          <p className={cn("text-pretty text-ink-muted", onPage ? "text-body" : "text-body-sm")}>
            {description}
          </p>
        ) : null}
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

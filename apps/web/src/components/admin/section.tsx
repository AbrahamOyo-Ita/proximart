"use client";

import { Suspense, type ReactNode } from "react";
import { cn } from "@proximart/ui";

/** Standard section frame: title, one-line purpose, then the work. */
export function AdminSection({
  title,
  description,
  actions,
  children,
  className,
}: {
  title: string;
  description: string;
  actions?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("flex min-w-0 flex-col gap-4", className)}>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h1 className="text-h2 font-semibold text-ink">{title}</h1>
          <p className="mt-0.5 max-w-2xl text-body-sm text-ink-muted">{description}</p>
        </div>
        {actions ? <div className="flex flex-wrap items-center gap-2">{actions}</div> : null}
      </div>
      {/* Tables read the URL, so they need a suspense boundary to prerender. */}
      <Suspense fallback={<div className="h-64 animate-pulse rounded-lg bg-surface-muted" aria-hidden="true" />}>
        {children}
      </Suspense>
    </div>
  );
}

/** A dense panel inside the console. */
export function AdminCard({
  title,
  description,
  actions,
  children,
  className,
  bodyClassName,
}: {
  title?: string;
  description?: string;
  actions?: ReactNode;
  children: ReactNode;
  className?: string;
  bodyClassName?: string;
}) {
  return (
    <section className={cn("rounded-lg border border-line bg-surface", className)}>
      {title ? (
        <header className="flex flex-wrap items-center justify-between gap-2 border-b border-line px-3 py-2.5">
          <div className="min-w-0">
            <h2 className="text-body-sm font-semibold text-ink">{title}</h2>
            {description ? <p className="text-[12px] text-ink-muted">{description}</p> : null}
          </div>
          {actions ? <div className="flex items-center gap-2">{actions}</div> : null}
        </header>
      ) : null}
      <div className={cn("p-3", bodyClassName)}>{children}</div>
    </section>
  );
}

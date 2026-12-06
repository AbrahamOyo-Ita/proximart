"use client";

import type { ReactNode } from "react";
import { cn } from "../lib/cn";
import { illustrationRegistry, type IllustrationName } from "../illustrations";

export type EmptyStateProps = {
  illustration?: IllustrationName;
  title: string;
  body?: string;
  action?: ReactNode;
  /** Secondary help, e.g. a link to the Resolution Centre. */
  secondaryAction?: ReactNode;
  size?: "sm" | "md" | "lg";
  tone?: "plain" | "beige";
  className?: string;
};

const artSize = { sm: "w-32", md: "w-44", lg: "w-56" } as const;

export function EmptyState({
  illustration = "no-results",
  title,
  body,
  action,
  secondaryAction,
  size = "md",
  tone = "plain",
  className,
}: EmptyStateProps) {
  const Art = illustrationRegistry[illustration];

  return (
    <div
      className={cn(
        "flex flex-col items-center justify-center gap-3 text-center",
        size === "sm" ? "px-4 py-8" : size === "md" ? "px-6 py-12" : "px-6 py-16",
        tone === "beige" && "rounded-lg border border-beige-300/60 bg-beige",
        className,
      )}
    >
      <Art className={cn(artSize[size], "h-auto")} />
      <div className="flex max-w-sm flex-col gap-1.5">
        <h3 className={cn("font-semibold text-ink", size === "sm" ? "text-title" : "text-h3")}>
          {title}
        </h3>
        {body ? <p className="text-body-sm text-pretty text-ink-muted">{body}</p> : null}
      </div>
      {action ? <div className="mt-1 flex flex-col items-center gap-1">{action}</div> : null}
      {secondaryAction ? <div className="mt-1">{secondaryAction}</div> : null}
    </div>
  );
}

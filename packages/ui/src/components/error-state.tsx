"use client";

import { RefreshCw } from "lucide-react";
import type { ReactNode } from "react";
import { cn } from "../lib/cn";
import { illustrationRegistry, type IllustrationName } from "../illustrations";
import { Button } from "./button";

export type ErrorStateProps = {
  /** What happened, in plain language. Never an error code on its own. */
  title?: string;
  /** What the person can do about it. */
  description?: string;
  onRetry?: () => void;
  retryLabel?: string;
  /** Shown under the retry button, e.g. "Error code 503" for support. */
  reference?: string;
  secondaryAction?: ReactNode;
  illustration?: IllustrationName;
  size?: "sm" | "md";
  className?: string;
  isRetrying?: boolean;
};

export function ErrorState({
  title = "Something went wrong",
  description = "We could not load this. Check your connection and try again — nothing you did was charged or saved.",
  onRetry,
  retryLabel = "Try again",
  reference,
  secondaryAction,
  illustration = "error",
  size = "md",
  className,
  isRetrying = false,
}: ErrorStateProps) {
  const Art = illustrationRegistry[illustration];

  return (
    <div
      role="alert"
      className={cn(
        "flex flex-col items-center justify-center gap-3 text-center",
        size === "sm" ? "px-4 py-8" : "px-6 py-12",
        className,
      )}
    >
      <Art className={cn(size === "sm" ? "w-28" : "w-40", "h-auto")} />
      <div className="flex max-w-sm flex-col gap-1.5">
        <h3 className={cn("font-semibold text-ink", size === "sm" ? "text-title" : "text-h3")}>
          {title}
        </h3>
        <p className="text-body-sm text-pretty text-ink-muted">{description}</p>
      </div>
      <div className="mt-1 flex flex-wrap items-center justify-center gap-2">
        {onRetry ? (
          <Button
            variant="primary"
            size="sm"
            onClick={onRetry}
            isLoading={isRetrying}
            leftIcon={<RefreshCw strokeWidth={1.75} />}
          >
            {retryLabel}
          </Button>
        ) : null}
        {secondaryAction}
      </div>
      {reference ? (
        <p className="text-caption text-ink-muted">
          If this keeps happening, contact support with reference{" "}
          <span className="font-medium text-ink tabular">{reference}</span>.
        </p>
      ) : null}
    </div>
  );
}

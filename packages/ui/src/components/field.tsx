"use client";

import { AlertCircle } from "lucide-react";
import type { ReactNode } from "react";
import { cn } from "../lib/cn";

export type FieldIds = {
  inputId: string;
  describedBy: string | undefined;
  invalid: boolean;
};

type FieldShellProps = {
  id: string;
  label?: ReactNode;
  hint?: ReactNode;
  error?: string | null;
  required?: boolean;
  optional?: boolean;
  disabled?: boolean;
  className?: string;
  labelClassName?: string;
  /** Rendered at the right edge of the label row, e.g. a counter or "Forgot?" */
  labelAside?: ReactNode;
  children: (ids: FieldIds) => ReactNode;
};

/**
 * One place that wires label → control → hint → error for assistive tech:
 * htmlFor, aria-describedby and aria-invalid are always consistent, and the
 * error replaces the hint so screen readers never hear two competing messages.
 */
export function FieldShell({
  id,
  label,
  hint,
  error,
  required,
  optional,
  disabled,
  className,
  labelClassName,
  labelAside,
  children,
}: FieldShellProps) {
  const hintId = hint ? `${id}-hint` : undefined;
  const errorId = error ? `${id}-error` : undefined;
  const describedBy = [errorId ?? hintId].filter(Boolean).join(" ") || undefined;

  return (
    <div className={cn("flex w-full flex-col gap-1.5", className)}>
      {label || labelAside ? (
        <div className="flex items-baseline justify-between gap-3">
          {label ? (
            <label
              htmlFor={id}
              className={cn(
                "text-body-sm font-medium text-ink",
                disabled && "opacity-60",
                labelClassName,
              )}
            >
              {label}
              {required ? (
                <span aria-hidden="true" className="ml-0.5 text-danger">
                  *
                </span>
              ) : null}
              {optional ? (
                <span className="ml-1 font-normal text-ink-muted">(optional)</span>
              ) : null}
            </label>
          ) : (
            <span />
          )}
          {labelAside}
        </div>
      ) : null}

      {children({ inputId: id, describedBy, invalid: Boolean(error) })}

      {error ? (
        <p
          id={`${id}-error`}
          role="alert"
          className="flex items-start gap-1.5 text-body-sm text-danger"
        >
          <AlertCircle aria-hidden="true" className="mt-0.5 size-4 shrink-0" strokeWidth={1.75} />
          <span>{error}</span>
        </p>
      ) : hint ? (
        <p id={`${id}-hint`} className="text-body-sm text-ink-muted">
          {hint}
        </p>
      ) : null}
    </div>
  );
}

/** Shared visual treatment for text-ish controls so Input/Textarea/Select match. */
export const controlBase = [
  "w-full rounded-md border bg-surface text-ink",
  "placeholder:text-ink-muted/80",
  "transition-[border-color,box-shadow,background-color] duration-[var(--duration-fast)] ease-out",
  "focus-visible:outline-none focus-visible:border-brand focus-visible:shadow-[0_0_0_3px_var(--focus-ring-color)]",
  "disabled:cursor-not-allowed disabled:bg-surface-muted disabled:text-ink-muted",
  "read-only:bg-surface-muted/60",
].join(" ");

export const controlState = {
  default: "border-line-strong hover:border-ink-muted/60",
  error:
    "border-danger hover:border-danger focus-visible:border-danger focus-visible:shadow-[0_0_0_3px_color-mix(in_oklab,var(--color-danger)_25%,transparent)]",
} as const;

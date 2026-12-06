"use client";

import { Loader2 } from "lucide-react";
import { forwardRef, useId, type InputHTMLAttributes, type ReactNode } from "react";
import { cn } from "../lib/cn";
import { FieldShell, controlBase, controlState } from "./field";

export type InputProps = Omit<InputHTMLAttributes<HTMLInputElement>, "size"> & {
  label?: ReactNode;
  hint?: ReactNode;
  error?: string | null;
  leadingIcon?: ReactNode;
  trailingIcon?: ReactNode;
  /** Replaces the trailing icon with a spinner. Keeps the box the same size. */
  isLoading?: boolean;
  optional?: boolean;
  /** Rendered at the right edge of the label row. */
  labelAside?: ReactNode;
  containerClassName?: string;
};

export const Input = forwardRef<HTMLInputElement, InputProps>(function Input(
  {
    className,
    containerClassName,
    label,
    hint,
    error,
    leadingIcon,
    trailingIcon,
    isLoading = false,
    optional,
    labelAside,
    id,
    required,
    disabled,
    ...props
  },
  ref,
) {
  const generatedId = useId();
  const inputId = id ?? generatedId;

  return (
    <FieldShell
      id={inputId}
      label={label}
      hint={hint}
      error={error}
      required={required}
      optional={optional}
      disabled={disabled}
      labelAside={labelAside}
      className={containerClassName}
    >
      {({ inputId: fieldId, describedBy, invalid }) => (
        <div className="relative">
          {leadingIcon ? (
            <span
              aria-hidden="true"
              className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-ink-muted [&_svg]:size-5"
            >
              {leadingIcon}
            </span>
          ) : null}
          <input
            ref={ref}
            id={fieldId}
            required={required}
            disabled={disabled}
            aria-invalid={invalid || undefined}
            aria-describedby={describedBy}
            aria-busy={isLoading || undefined}
            className={cn(
              controlBase,
              "h-12 px-3 text-body",
              leadingIcon && "pl-10",
              trailingIcon || isLoading ? "pr-10" : "",
              invalid ? controlState.error : controlState.default,
              className,
            )}
            {...props}
          />
          {isLoading ? (
            <span className="absolute top-1/2 right-3 -translate-y-1/2 text-ink-muted">
              <Loader2 aria-hidden="true" className="size-5 animate-spin" strokeWidth={1.75} />
            </span>
          ) : trailingIcon ? (
            <span
              aria-hidden="true"
              className="absolute top-1/2 right-3 -translate-y-1/2 text-ink-muted [&_svg]:size-5"
            >
              {trailingIcon}
            </span>
          ) : null}
        </div>
      )}
    </FieldShell>
  );
});

Input.displayName = "Input";

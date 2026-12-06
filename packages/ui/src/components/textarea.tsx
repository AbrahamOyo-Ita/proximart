"use client";

import { forwardRef, useId, type ReactNode, type TextareaHTMLAttributes } from "react";
import { cn } from "../lib/cn";
import { FieldShell, controlBase, controlState } from "./field";

export type TextareaProps = TextareaHTMLAttributes<HTMLTextAreaElement> & {
  label?: ReactNode;
  hint?: ReactNode;
  error?: string | null;
  optional?: boolean;
  showCount?: boolean;
  containerClassName?: string;
};

export const Textarea = forwardRef<HTMLTextAreaElement, TextareaProps>(function Textarea(
  {
    className,
    containerClassName,
    label,
    hint,
    error,
    optional,
    showCount,
    id,
    required,
    disabled,
    rows = 4,
    maxLength,
    value,
    defaultValue,
    ...props
  },
  ref,
) {
  const generatedId = useId();
  const textareaId = id ?? generatedId;
  const length =
    typeof value === "string"
      ? value.length
      : typeof defaultValue === "string"
        ? defaultValue.length
        : 0;

  return (
    <FieldShell
      id={textareaId}
      label={label}
      hint={hint}
      error={error}
      required={required}
      optional={optional}
      disabled={disabled}
      className={containerClassName}
      labelAside={
        showCount && maxLength ? (
          <span aria-hidden="true" className="text-caption text-ink-muted tabular">
            {length}/{maxLength}
          </span>
        ) : null
      }
    >
      {({ inputId, describedBy, invalid }) => (
        <textarea
          ref={ref}
          id={inputId}
          rows={rows}
          maxLength={maxLength}
          required={required}
          disabled={disabled}
          aria-invalid={invalid || undefined}
          aria-describedby={describedBy}
          value={value}
          defaultValue={defaultValue}
          className={cn(
            controlBase,
            "min-h-24 resize-y px-3 py-3 text-body",
            invalid ? controlState.error : controlState.default,
            className,
          )}
          {...props}
        />
      )}
    </FieldShell>
  );
});

Textarea.displayName = "Textarea";

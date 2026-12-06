"use client";

import { Button, Input, Textarea, cn } from "@proximart/ui";
import { Check } from "lucide-react";
import type { ReactNode } from "react";

/** A label + optional "why" line for a custom control (not an <Input>). */
export function FieldLabel({
  label,
  hint,
  children,
}: {
  label: string;
  hint?: string;
  children?: ReactNode;
}) {
  return (
    <div className="flex flex-col gap-1">
      <p className="text-body-sm font-medium text-ink">{label}</p>
      {hint ? <p className="text-caption text-ink-muted">{hint}</p> : null}
      {children}
    </div>
  );
}

export type ChoiceOption = { value: string; label: string; description?: string };

/**
 * Choice cards — the same control for one answer or several.
 *
 * Multi-select shows the limit in the heading rather than silently refusing the
 * fourth tap: "Pick up to 3" then "3 of 3 chosen".
 */
export function ChoiceCards({
  options,
  values,
  onChange,
  multiple = false,
  max,
  legend,
  hint,
  error,
  columns = 2,
}: {
  options: ChoiceOption[];
  values: string[];
  onChange: (values: string[]) => void;
  multiple?: boolean;
  max?: number;
  legend?: string;
  hint?: string;
  error?: string | null;
  columns?: 1 | 2;
}) {
  const toggle = (value: string) => {
    if (!multiple) {
      onChange([value]);
      return;
    }
    if (values.includes(value)) {
      onChange(values.filter((entry) => entry !== value));
      return;
    }
    if (max && values.length >= max) return;
    onChange([...values, value]);
  };

  return (
    <fieldset className="flex flex-col gap-2">
      {legend ? (
        <legend className="text-body-sm font-medium text-ink">
          {legend}
          {multiple && max ? (
            <span className="ml-2 text-caption font-normal text-ink-muted">
              {values.length} of {max} chosen
            </span>
          ) : null}
        </legend>
      ) : null}
      {hint ? <p className="text-caption text-ink-muted">{hint}</p> : null}
      <div className={cn("grid gap-2", columns === 2 ? "sm:grid-cols-2" : "grid-cols-1")}>
        {options.map((option) => {
          const selected = values.includes(option.value);
          const blocked = multiple && !!max && !selected && values.length >= max;
          return (
            <button
              key={option.value}
              type="button"
              aria-pressed={selected}
              disabled={blocked}
              onClick={() => toggle(option.value)}
              className={cn(
                "flex min-h-14 items-start gap-3 rounded-md border-2 bg-surface p-3 text-left",
                "transition-colors duration-[var(--duration-fast)] focus-visible:focus-ring focus-visible:outline-none",
                selected ? "border-brand bg-teal-50" : "border-line hover:border-line-strong",
                blocked && "cursor-not-allowed opacity-55",
              )}
            >
              <span
                aria-hidden="true"
                className={cn(
                  "mt-0.5 flex size-5 shrink-0 items-center justify-center border-2",
                  multiple ? "rounded-[5px]" : "rounded-full",
                  selected ? "border-brand bg-brand text-white" : "border-line-strong text-transparent",
                )}
              >
                <Check className="size-3" strokeWidth={3} />
              </span>
              <span className="flex min-w-0 flex-col gap-0.5">
                <span className="text-body-sm font-medium text-ink">{option.label}</span>
                {option.description ? (
                  <span className="text-caption text-ink-muted">{option.description}</span>
                ) : null}
              </span>
            </button>
          );
        })}
      </div>
      {error ? (
        <p role="alert" className="text-caption text-danger-ink">
          {error}
        </p>
      ) : null}
    </fieldset>
  );
}

/** A short, honest note inside the step — never a warning box for normal things. */
export function StepNote({ children }: { children: ReactNode }) {
  return <p className="rounded-md bg-surface-muted px-3 py-2 text-caption text-ink-muted">{children}</p>;
}

export function FieldError({ message }: { message: string | null }) {
  if (!message) return null;
  return (
    <p role="alert" className="text-caption text-danger-ink">
      {message}
    </p>
  );
}

export { Button, Input, Textarea };

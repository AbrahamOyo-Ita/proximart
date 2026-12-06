"use client";

import * as CheckboxPrimitive from "@radix-ui/react-checkbox";
import { Check, Minus } from "lucide-react";
import {
  forwardRef,
  useId,
  type ComponentPropsWithoutRef,
  type ElementRef,
  type ReactNode,
} from "react";
import { cn } from "../lib/cn";

export type CheckboxProps = Omit<
  ComponentPropsWithoutRef<typeof CheckboxPrimitive.Root>,
  "children"
> & {
  label: ReactNode;
  description?: ReactNode;
  error?: string | null;
  /** Renders the label as normal weight with muted description, for lists. */
  variant?: "default" | "row";
  /** Keeps the accessible name but hides it, for table selection cells. */
  hideLabel?: boolean;
};

export const Checkbox = forwardRef<ElementRef<typeof CheckboxPrimitive.Root>, CheckboxProps>(
  function Checkbox(
    { className, label, description, error, id, variant = "default", hideLabel = false, ...props },
    ref,
  ) {
    const generatedId = useId();
    const checkboxId = id ?? generatedId;
    const descriptionId = description ? `${checkboxId}-description` : undefined;

    return (
      <div className={cn("flex flex-col gap-1.5", className)}>
        <div className={cn("flex items-start gap-3", variant === "row" && "min-h-11 items-center")}>
          <CheckboxPrimitive.Root
            ref={ref}
            id={checkboxId}
            aria-describedby={descriptionId}
            aria-invalid={error ? true : undefined}
            className={cn(
              "peer mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-[6px] border bg-surface",
              "transition-[background-color,border-color,box-shadow] duration-[var(--duration-fast)]",
              "border-line-strong hover:border-ink-muted",
              "focus-visible:focus-ring focus-visible:outline-none",
              "data-[state=checked]:border-brand data-[state=checked]:bg-brand data-[state=checked]:text-white",
              "data-[state=indeterminate]:border-brand data-[state=indeterminate]:bg-brand data-[state=indeterminate]:text-white",
              "disabled:cursor-not-allowed disabled:opacity-50",
              error && "border-danger",
            )}
            {...props}
          >
            <CheckboxPrimitive.Indicator className="flex items-center justify-center text-current">
              {props.checked === "indeterminate" ? (
                <Minus aria-hidden="true" className="size-3.5" strokeWidth={3} />
              ) : (
                <Check aria-hidden="true" className="size-3.5" strokeWidth={3} />
              )}
            </CheckboxPrimitive.Indicator>
          </CheckboxPrimitive.Root>

          <div className={cn("flex flex-col gap-0.5", hideLabel && "sr-only")}>
            <label
              htmlFor={checkboxId}
              className="cursor-pointer text-body text-ink select-none peer-disabled:cursor-not-allowed"
            >
              {label}
            </label>
            {description ? (
              <p id={descriptionId} className="text-body-sm text-ink-muted">
                {description}
              </p>
            ) : null}
          </div>
        </div>
        {error ? (
          <p role="alert" className="text-body-sm text-danger">
            {error}
          </p>
        ) : null}
      </div>
    );
  },
);

Checkbox.displayName = "Checkbox";

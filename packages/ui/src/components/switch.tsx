"use client";

import * as SwitchPrimitive from "@radix-ui/react-switch";
import {
  forwardRef,
  useId,
  type ComponentPropsWithoutRef,
  type ElementRef,
  type ReactNode,
} from "react";
import { cn } from "../lib/cn";

export type SwitchProps = Omit<
  ComponentPropsWithoutRef<typeof SwitchPrimitive.Root>,
  "children"
> & {
  label?: ReactNode;
  description?: ReactNode;
  /** Adds a "Saving…" hint and blocks interaction. */
  isLoading?: boolean;
};

export const Switch = forwardRef<ElementRef<typeof SwitchPrimitive.Root>, SwitchProps>(
  function Switch({ className, label, description, id, isLoading, disabled, ...props }, ref) {
    const generatedId = useId();
    const switchId = id ?? generatedId;
    const descriptionId = description ? `${switchId}-description` : undefined;

    return (
      <div className={cn("flex items-center justify-between gap-4", className)}>
        {label || description ? (
          <div className="flex flex-col gap-0.5">
            {label ? (
              <label htmlFor={switchId} className="cursor-pointer text-body font-medium text-ink">
                {label}
              </label>
            ) : null}
            {description ? (
              <p id={descriptionId} className="text-body-sm text-ink-muted">
                {description}
              </p>
            ) : null}
          </div>
        ) : null}
        <SwitchPrimitive.Root
          ref={ref}
          id={switchId}
          aria-describedby={descriptionId}
          disabled={disabled || isLoading}
          className={cn(
            "relative inline-flex h-7 w-12 shrink-0 cursor-pointer items-center rounded-full border-2 border-transparent",
            "transition-colors duration-[var(--duration-fast)] ease-out",
            "bg-line-strong data-[state=checked]:bg-brand",
            "focus-visible:focus-ring focus-visible:outline-none",
            "disabled:cursor-not-allowed disabled:opacity-50",
          )}
          {...props}
        >
          <SwitchPrimitive.Thumb
            className={cn(
              "pointer-events-none block size-5 rounded-full bg-surface shadow-sm ring-0",
              "transition-transform duration-[var(--duration-fast)] ease-out",
              "translate-x-0 data-[state=checked]:translate-x-5",
            )}
          />
        </SwitchPrimitive.Root>
      </div>
    );
  },
);

Switch.displayName = "Switch";

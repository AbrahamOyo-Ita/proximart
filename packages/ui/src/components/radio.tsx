"use client";

import * as RadioGroupPrimitive from "@radix-ui/react-radio-group";
import {
  forwardRef,
  useId,
  type ComponentPropsWithoutRef,
  type ElementRef,
  type ReactNode,
} from "react";
import { cn } from "../lib/cn";

export const RadioGroup = forwardRef<
  ElementRef<typeof RadioGroupPrimitive.Root>,
  ComponentPropsWithoutRef<typeof RadioGroupPrimitive.Root>
>(function RadioGroup({ className, ...props }, ref) {
  return (
    <RadioGroupPrimitive.Root
      ref={ref}
      className={cn("flex flex-col gap-1", className)}
      {...props}
    />
  );
});

RadioGroup.displayName = "RadioGroup";

export type RadioProps = Omit<
  ComponentPropsWithoutRef<typeof RadioGroupPrimitive.Item>,
  "children"
> & {
  label: ReactNode;
  description?: ReactNode;
};

export const Radio = forwardRef<ElementRef<typeof RadioGroupPrimitive.Item>, RadioProps>(
  function Radio({ className, label, description, id, ...props }, ref) {
    const generatedId = useId();
    const radioId = id ?? generatedId;
    const descriptionId = description ? `${radioId}-description` : undefined;

    return (
      <div className={cn("flex min-h-11 items-start gap-3 py-2", className)}>
        <RadioGroupPrimitive.Item
          ref={ref}
          id={radioId}
          aria-describedby={descriptionId}
          className={cn(
            "mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full border border-line-strong bg-surface",
            "transition-[border-color,box-shadow] duration-[var(--duration-fast)]",
            "hover:border-ink-muted",
            "focus-visible:focus-ring focus-visible:outline-none",
            "data-[state=checked]:border-brand",
            "disabled:cursor-not-allowed disabled:opacity-50",
          )}
          {...props}
        >
          <RadioGroupPrimitive.Indicator className="block size-2.5 rounded-full bg-brand" />
        </RadioGroupPrimitive.Item>
        <div className="flex flex-col gap-0.5">
          <label htmlFor={radioId} className="cursor-pointer text-body text-ink select-none">
            {label}
          </label>
          {description ? (
            <p id={descriptionId} className="text-body-sm text-ink-muted">
              {description}
            </p>
          ) : null}
        </div>
      </div>
    );
  },
);

Radio.displayName = "Radio";

"use client";

import * as SelectPrimitive from "@radix-ui/react-select";
import { Check, ChevronDown, Loader2 } from "lucide-react";
import { forwardRef, useId, type ReactNode } from "react";
import { cn } from "../lib/cn";
import { FieldShell, controlState } from "./field";

export type SelectOption = {
  value: string;
  label: string;
  description?: string;
  disabled?: boolean;
};

export type SelectProps = {
  options: SelectOption[];
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string) => void;
  placeholder?: string;
  label?: ReactNode;
  hint?: ReactNode;
  error?: string | null;
  optional?: boolean;
  disabled?: boolean;
  isLoading?: boolean;
  size?: "sm" | "md";
  className?: string;
  containerClassName?: string;
  name?: string;
  id?: string;
  /** Rendered above the list: useful for long lists of areas or categories. */
  menuHeader?: ReactNode;
};

/**
 * A real listbox on Radix (not a native select) so options can carry
 * descriptions and icons, while keeping full keyboard + screen-reader support.
 */
export const Select = forwardRef<HTMLButtonElement, SelectProps>(function Select(
  {
    options,
    value,
    defaultValue,
    onValueChange,
    placeholder = "Select an option",
    label,
    hint,
    error,
    optional,
    disabled,
    isLoading,
    size = "md",
    className,
    containerClassName,
    name,
    id,
    menuHeader,
  },
  ref,
) {
  const generatedId = useId();
  const selectId = id ?? generatedId;
  const invalid = Boolean(error);
  const isDisabled = disabled || isLoading;

  return (
    <FieldShell
      id={selectId}
      label={label}
      hint={hint}
      error={error}
      optional={optional}
      disabled={isDisabled}
      className={containerClassName}
    >
      {({ inputId, describedBy, invalid: ariaInvalid }) => (
        <SelectPrimitive.Root
          value={value}
          defaultValue={defaultValue}
          onValueChange={onValueChange}
          disabled={isDisabled}
          name={name}
        >
          <SelectPrimitive.Trigger
            ref={ref}
            id={inputId}
            aria-describedby={describedBy}
            aria-invalid={ariaInvalid || undefined}
            className={cn(
              "flex w-full items-center justify-between gap-2 rounded-md border bg-surface px-3 text-left text-ink",
              "transition-[border-color,box-shadow] duration-[var(--duration-fast)] ease-out",
              "hover:border-ink-muted/60",
              "focus-visible:border-brand focus-visible:shadow-[0_0_0_3px_var(--focus-ring-color)] focus-visible:outline-none",
              "disabled:cursor-not-allowed disabled:bg-surface-muted disabled:text-ink-muted",
              "data-[placeholder]:text-ink-muted",
              size === "md" ? "h-12 text-body" : "h-11 text-body-sm",
              invalid ? controlState.error : "border-line-strong",
              className,
            )}
          >
            <SelectPrimitive.Value placeholder={placeholder} />
            {isLoading ? (
              <Loader2 aria-hidden="true" className="size-5 animate-spin text-ink-muted" />
            ) : (
              <SelectPrimitive.Icon asChild>
                <ChevronDown
                  aria-hidden="true"
                  className="size-5 text-ink-muted"
                  strokeWidth={1.75}
                />
              </SelectPrimitive.Icon>
            )}
          </SelectPrimitive.Trigger>

          <SelectPrimitive.Portal>
            <SelectPrimitive.Content
              position="popper"
              sideOffset={6}
              className={cn(
                "z-50 max-h-[min(60vh,320px)] min-w-[var(--radix-select-trigger-width)] overflow-hidden",
                "rounded-md border border-line bg-surface shadow-md",
              )}
            >
              {menuHeader ? <div className="border-b border-line p-2">{menuHeader}</div> : null}
              <SelectPrimitive.Viewport className="p-1">
                {options.length === 0 ? (
                  <div className="px-3 py-6 text-center text-body-sm text-ink-muted">
                    No options yet
                  </div>
                ) : null}
                {options.map((option) => (
                  <SelectPrimitive.Item
                    key={option.value}
                    value={option.value}
                    disabled={option.disabled}
                    className={cn(
                      "relative flex min-h-11 w-full cursor-pointer flex-col justify-center rounded-sm px-3 py-2 pr-9 text-body text-ink outline-none select-none",
                      "data-[highlighted]:bg-surface-muted",
                      "data-[state=checked]:font-medium data-[state=checked]:text-brand",
                      "data-[disabled]:pointer-events-none data-[disabled]:opacity-50",
                    )}
                  >
                    <SelectPrimitive.ItemText>{option.label}</SelectPrimitive.ItemText>
                    {option.description ? (
                      <span className="text-body-sm text-ink-muted">{option.description}</span>
                    ) : null}
                    <SelectPrimitive.ItemIndicator className="absolute top-1/2 right-3 -translate-y-1/2">
                      <Check aria-hidden="true" className="size-4 text-brand" strokeWidth={2} />
                    </SelectPrimitive.ItemIndicator>
                  </SelectPrimitive.Item>
                ))}
              </SelectPrimitive.Viewport>
            </SelectPrimitive.Content>
          </SelectPrimitive.Portal>
        </SelectPrimitive.Root>
      )}
    </FieldShell>
  );
});

Select.displayName = "Select";

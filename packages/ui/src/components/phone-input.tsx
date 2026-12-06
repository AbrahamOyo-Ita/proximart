"use client";

import { forwardRef, useId, type InputHTMLAttributes, type ReactNode } from "react";
import { cn } from "../lib/cn";
import { FieldShell, controlState } from "./field";

/** "08031234567" -> "0803 123 4567" (groups of 4/3/4). */
export function formatNigerianPhone(digits: string): string {
  const national = digits.replace(/\D/g, "").slice(0, 11);
  if (national.length <= 4) return national;
  if (national.length <= 7) return `${national.slice(0, 4)} ${national.slice(4)}`;
  return `${national.slice(0, 4)} ${national.slice(4, 7)} ${national.slice(7)}`;
}

/** "08031234567" -> "+2348031234567". Returns "" when incomplete. */
export function toE164(national: string): string {
  const digits = national.replace(/\D/g, "");
  if (digits.length !== 11 || !digits.startsWith("0")) return "";
  return `+234${digits.slice(1)}`;
}

export type PhoneInputProps = Omit<InputHTMLAttributes<HTMLInputElement>, "onChange" | "value"> & {
  value?: string;
  onChange?: (national: string) => void;
  label?: ReactNode;
  hint?: ReactNode;
  error?: string | null;
  optional?: boolean;
  containerClassName?: string;
};

/**
 * Nigerian phone entry. The dial code is fixed to +234 and the number is
 * grouped the way people read it locally. Pasted numbers in any Nigerian
 * format (0803…, 803…, +234803…) are normalised to 11 national digits.
 */
export const PhoneInput = forwardRef<HTMLInputElement, PhoneInputProps>(function PhoneInput(
  {
    className,
    containerClassName,
    value = "",
    onChange,
    label,
    hint,
    error,
    optional,
    id,
    disabled,
    ...props
  },
  ref,
) {
  const generatedId = useId();
  const inputId = id ?? generatedId;

  const handleChange = (raw: string) => {
    let digits = raw.replace(/\D/g, "");
    if (digits.startsWith("234")) digits = `0${digits.slice(3)}`;
    else if (digits.length === 10 && /^[789]/.test(digits)) digits = `0${digits}`;
    onChange?.(digits.slice(0, 11));
  };

  return (
    <FieldShell
      id={inputId}
      label={label}
      hint={hint}
      error={error}
      optional={optional}
      disabled={disabled}
      className={containerClassName}
    >
      {({ inputId: fieldId, describedBy, invalid }) => (
        <div
          className={cn(
            "flex h-12 w-full items-stretch overflow-hidden rounded-md border bg-surface",
            "transition-[border-color,box-shadow] duration-[var(--duration-fast)] ease-out",
            "focus-within:border-brand focus-within:shadow-[0_0_0_3px_var(--focus-ring-color)]",
            "has-[:disabled]:cursor-not-allowed has-[:disabled]:bg-surface-muted",
            invalid ? controlState.error : "border-line-strong hover:border-ink-muted/60",
            className,
          )}
        >
          <span
            aria-hidden="true"
            className="flex items-center gap-1.5 border-r border-line bg-surface-muted px-3 text-body text-ink-muted select-none"
          >
            <span className="text-[15px]">🇳🇬</span>
            <span className="font-medium text-ink">+234</span>
          </span>
          <input
            ref={ref}
            id={fieldId}
            type="tel"
            inputMode="numeric"
            autoComplete="tel-national"
            placeholder="0803 123 4567"
            value={formatNigerianPhone(value)}
            onChange={(event) => handleChange(event.target.value)}
            disabled={disabled}
            aria-invalid={invalid || undefined}
            aria-describedby={describedBy}
            className="h-full w-full bg-transparent px-3 text-body text-ink outline-none placeholder:text-ink-muted/80 disabled:cursor-not-allowed"
            {...props}
          />
        </div>
      )}
    </FieldShell>
  );
});

PhoneInput.displayName = "PhoneInput";

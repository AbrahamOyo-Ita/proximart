"use client";

import { Check, Eye, EyeOff } from "lucide-react";
import { forwardRef, useId, useState, type InputHTMLAttributes, type ReactNode } from "react";
import { cn } from "../lib/cn";
import { FieldShell, controlBase, controlState } from "./field";

export type PasswordStrength = {
  score: 0 | 1 | 2 | 3 | 4;
  label: "Too short" | "Weak" | "Fair" | "Good" | "Strong";
  checks: { key: string; label: string; met: boolean }[];
};

/** Deterministic so the meter never disagrees with the signup Zod rules. */
export function scorePassword(password: string): PasswordStrength {
  const checks = [
    { key: "length", label: "At least 8 characters", met: password.length >= 8 },
    {
      key: "case",
      label: "Upper and lower case",
      met: /[a-z]/.test(password) && /[A-Z]/.test(password),
    },
    { key: "number", label: "A number", met: /\d/.test(password) },
    { key: "symbol", label: "A symbol", met: /[^A-Za-z0-9]/.test(password) },
  ];
  const met = checks.filter((check) => check.met).length;
  let score: PasswordStrength["score"] = 0;
  if (password.length > 0 && password.length < 8) score = 1;
  else if (met <= 1) score = password.length ? 1 : 0;
  else if (met === 2) score = 2;
  else if (met === 3) score = 3;
  else score = 4;

  const label: PasswordStrength["label"] =
    password.length > 0 && password.length < 8
      ? "Too short"
      : score === 0
        ? "Too short"
        : score === 1
          ? "Weak"
          : score === 2
            ? "Fair"
            : score === 3
              ? "Good"
              : "Strong";

  return { score, label, checks };
}

const strengthTone: Record<PasswordStrength["score"], string> = {
  0: "bg-line",
  1: "bg-danger",
  2: "bg-warning",
  3: "bg-lime-500",
  4: "bg-success",
};

export type PasswordInputProps = Omit<InputHTMLAttributes<HTMLInputElement>, "type"> & {
  label?: ReactNode;
  hint?: ReactNode;
  error?: string | null;
  optional?: boolean;
  /** Shows the four-segment meter plus the criteria checklist. */
  showStrength?: boolean;
  containerClassName?: string;
};

export const PasswordInput = forwardRef<HTMLInputElement, PasswordInputProps>(
  function PasswordInput(
    {
      className,
      containerClassName,
      label,
      hint,
      error,
      optional,
      showStrength = false,
      id,
      value,
      disabled,
      ...props
    },
    ref,
  ) {
    const generatedId = useId();
    const inputId = id ?? generatedId;
    const [visible, setVisible] = useState(false);
    const strength = scorePassword(typeof value === "string" ? value : "");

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
          <div className="flex flex-col gap-2">
            <div className="relative">
              <input
                ref={ref}
                id={fieldId}
                type={visible ? "text" : "password"}
                value={value}
                disabled={disabled}
                aria-invalid={invalid || undefined}
                aria-describedby={describedBy}
                className={cn(
                  controlBase,
                  "h-12 px-3 pr-12 text-body",
                  invalid ? controlState.error : controlState.default,
                  className,
                )}
                {...props}
              />
              <button
                type="button"
                onClick={() => setVisible((current) => !current)}
                aria-label={visible ? "Hide password" : "Show password"}
                aria-pressed={visible}
                disabled={disabled}
                className="absolute top-1/2 right-1 flex size-11 -translate-y-1/2 items-center justify-center rounded-sm text-ink-muted hover:bg-surface-muted hover:text-ink disabled:opacity-50"
              >
                {visible ? (
                  <EyeOff aria-hidden="true" className="size-5" strokeWidth={1.75} />
                ) : (
                  <Eye aria-hidden="true" className="size-5" strokeWidth={1.75} />
                )}
              </button>
            </div>

            {showStrength ? (
              <div className="flex flex-col gap-2" aria-live="polite">
                <div className="flex items-center gap-2">
                  <div className="flex flex-1 gap-1" aria-hidden="true">
                    {[1, 2, 3, 4].map((segment) => (
                      <span
                        key={segment}
                        className={cn(
                          "h-1.5 flex-1 rounded-full transition-colors duration-[var(--duration-base)]",
                          strength.score >= segment ? strengthTone[strength.score] : "bg-line",
                        )}
                      />
                    ))}
                  </div>
                  <span className="w-20 text-right text-caption text-ink-muted">
                    {strength.label}
                  </span>
                </div>
                <ul className="grid grid-cols-2 gap-x-3 gap-y-1">
                  {strength.checks.map((check) => (
                    <li
                      key={check.key}
                      className={cn(
                        "flex items-center gap-1.5 text-caption",
                        check.met ? "text-success-ink" : "text-ink-muted",
                      )}
                    >
                      <span
                        aria-hidden="true"
                        className={cn(
                          "flex size-3.5 items-center justify-center rounded-full border",
                          check.met ? "border-success bg-success text-white" : "border-line-strong",
                        )}
                      >
                        {check.met ? <Check className="size-2.5" strokeWidth={3} /> : null}
                      </span>
                      {check.label}
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}
          </div>
        )}
      </FieldShell>
    );
  },
);

PasswordInput.displayName = "PasswordInput";

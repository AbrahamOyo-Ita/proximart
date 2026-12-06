"use client";

import {
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  type ClipboardEvent,
  type KeyboardEvent,
} from "react";
import { cn } from "../lib/cn";

export type OTPInputProps = {
  /** Number of boxes. Proximart uses 6. */
  length?: number;
  value?: string;
  onChange?: (value: string) => void;
  onComplete?: (value: string) => void;
  label?: string;
  error?: string | null;
  disabled?: boolean;
  autoFocus?: boolean;
  isLoading?: boolean;
  className?: string;
  /** Accessible name for the whole group. */
  groupLabel?: string;
};

export function OTPInput({
  length = 6,
  value = "",
  onChange,
  onComplete,
  label,
  error,
  disabled = false,
  autoFocus = false,
  isLoading = false,
  className,
  groupLabel = "Verification code",
}: OTPInputProps) {
  const generatedId = useId();
  const inputsRef = useRef<Array<HTMLInputElement | null>>([]);
  const digits = useMemo(
    () => Array.from({ length }, (_, index) => value[index] ?? ""),
    [value, length],
  );
  const lastCompleted = useRef<string | null>(null);

  useEffect(() => {
    if (autoFocus && !disabled) inputsRef.current[0]?.focus();
  }, [autoFocus, disabled]);

  useEffect(() => {
    if (value.length === length && value !== lastCompleted.current) {
      lastCompleted.current = value;
      onComplete?.(value);
    }
    if (value.length < length) lastCompleted.current = null;
  }, [value, length, onComplete]);

  const focusAt = useCallback(
    (index: number) => {
      const clamped = Math.max(0, Math.min(index, length - 1));
      inputsRef.current[clamped]?.focus();
      inputsRef.current[clamped]?.select();
    },
    [length],
  );

  const commit = useCallback(
    (nextDigits: string[], focusIndex?: number) => {
      const next = nextDigits.join("").slice(0, length);
      onChange?.(next);
      if (typeof focusIndex === "number") focusAt(focusIndex);
    },
    [focusAt, length, onChange],
  );

  const handleChange = (index: number, raw: string) => {
    const clean = raw.replace(/\D/g, "");
    if (!clean) {
      const next = [...digits];
      next[index] = "";
      commit(next, index);
      return;
    }

    // Typing or SMS autofill can drop several digits at once.
    const next = [...digits];
    const chars = clean.split("");
    let cursor = index;
    for (const char of chars) {
      if (cursor >= length) break;
      next[cursor] = char;
      cursor += 1;
    }
    commit(next, Math.min(cursor, length - 1));
  };

  const handleKeyDown = (index: number, event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "Backspace") {
      event.preventDefault();
      const next = [...digits];
      if (next[index]) {
        next[index] = "";
        commit(next, index);
      } else if (index > 0) {
        next[index - 1] = "";
        commit(next, index - 1);
      }
      return;
    }
    if (event.key === "ArrowLeft") {
      event.preventDefault();
      focusAt(index - 1);
      return;
    }
    if (event.key === "ArrowRight") {
      event.preventDefault();
      focusAt(index + 1);
      return;
    }
    if (event.key === "Delete") {
      event.preventDefault();
      const next = [...digits];
      next[index] = "";
      commit(next, index);
    }
  };

  const handlePaste = (event: ClipboardEvent<HTMLInputElement>) => {
    event.preventDefault();
    const pasted = event.clipboardData.getData("text").replace(/\D/g, "");
    if (!pasted) return;
    const chars = pasted.slice(0, length).split("");
    const next = [...digits];
    chars.forEach((char, offset) => {
      next[offset] = char;
    });
    commit(next, Math.min(chars.length, length - 1));
  };

  return (
    <div className={cn("flex flex-col gap-2", className)}>
      {label ? (
        <span id={`${generatedId}-label`} className="text-body-sm font-medium text-ink">
          {label}
        </span>
      ) : null}
      <div
        role="group"
        aria-label={groupLabel}
        aria-describedby={error ? `${generatedId}-error` : undefined}
        aria-busy={isLoading || undefined}
        className="flex items-center gap-2"
      >
        {digits.map((digit, index) => (
          <input
            key={index}
            ref={(node) => {
              inputsRef.current[index] = node;
            }}
            type="text"
            inputMode="numeric"
            autoComplete={index === 0 ? "one-time-code" : "off"}
            pattern="[0-9]*"
            maxLength={1}
            value={digit}
            disabled={disabled || isLoading}
            onChange={(event) => handleChange(index, event.target.value)}
            onKeyDown={(event) => handleKeyDown(index, event)}
            onPaste={handlePaste}
            onFocus={(event) => event.target.select()}
            aria-label={`Digit ${index + 1} of ${length}`}
            aria-invalid={error ? true : undefined}
            className={cn(
              "h-14 w-full min-w-0 rounded-md border bg-surface text-center text-title font-semibold text-ink",
              "transition-[border-color,box-shadow] duration-[var(--duration-fast)] ease-out",
              "focus-visible:border-brand focus-visible:shadow-[0_0_0_3px_var(--focus-ring-color)] focus-visible:outline-none",
              "disabled:cursor-not-allowed disabled:bg-surface-muted disabled:opacity-60",
              error ? "border-danger" : digit ? "border-brand/60" : "border-line-strong",
            )}
          />
        ))}
      </div>
      {error ? (
        <p id={`${generatedId}-error`} role="alert" className="text-body-sm text-danger">
          {error}
        </p>
      ) : null}
    </div>
  );
}

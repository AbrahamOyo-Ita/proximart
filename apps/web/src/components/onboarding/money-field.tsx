"use client";

import { Input } from "@proximart/ui";
import { useState } from "react";
import { formatNaira } from "@proximart/shared";

/**
 * Naira in, kobo out.
 *
 * The field keeps what was typed (so a half-typed number never jumps), and the
 * step saves `Math.round(naira * 100)`. Everything downstream is integer kobo.
 */
export function MoneyField({
  label,
  value,
  onChange,
  error,
  hint,
  placeholder = "15,000",
}: {
  label: string;
  value: number | null;
  onChange: (naira: number | null) => void;
  error?: string | null;
  hint?: string;
  placeholder?: string;
}) {
  const [text, setText] = useState(() => (value ? String(value) : ""));

  return (
    <div className="flex flex-col gap-1.5">
      <Input
        label={label}
        inputMode="numeric"
        value={text}
        placeholder={placeholder}
        onChange={(event) => {
          const digits = event.target.value.replace(/[^\d]/g, "");
          setText(digits);
          onChange(digits ? Number(digits) : null);
        }}
        leadingIcon={<span className="text-body-sm font-medium text-ink-muted">₦</span>}
        error={error ?? null}
        hint={hint}
      />
      {value ? (
        <p className="text-caption text-ink-muted">That reads as {formatNaira(value * 100)}.</p>
      ) : null}
    </div>
  );
}

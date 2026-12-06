"use client";

import { Check, Circle } from "lucide-react";
import { cn } from "@proximart/ui";

/**
 * The three rules, live. Not "your password is weak" — a list that fills in as
 * you type, because a checklist you can watch satisfies more often than a score.
 */
export function passwordRules(value: string) {
  return [
    { key: "length", label: "8 characters or more", met: value.length >= 8 },
    { key: "number", label: "A number", met: /\d/.test(value) },
    { key: "letter", label: "A letter", met: /[A-Za-z]/.test(value) },
  ];
}

export function isPasswordReady(value: string): boolean {
  return passwordRules(value).every((rule) => rule.met);
}

export function PasswordChecklist({ value, id }: { value: string; id?: string }) {
  const rules = passwordRules(value);

  return (
    <ul id={id} className="flex flex-wrap gap-x-4 gap-y-1" aria-label="Password requirements">
      {rules.map((rule) => (
        <li
          key={rule.key}
          className={cn(
            "inline-flex items-center gap-1.5 text-caption transition-colors duration-[var(--duration-fast)]",
            rule.met ? "text-success-ink" : "text-ink-muted",
          )}
        >
          {rule.met ? (
            <Check aria-hidden="true" className="size-3.5" strokeWidth={2.5} />
          ) : (
            <Circle aria-hidden="true" className="size-3.5" strokeWidth={2} />
          )}
          {rule.label}
          <span className="sr-only">{rule.met ? " — done" : " — not yet"}</span>
        </li>
      ))}
    </ul>
  );
}

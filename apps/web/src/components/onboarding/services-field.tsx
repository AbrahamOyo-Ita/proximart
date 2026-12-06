"use client";

import { Button, Input, Textarea, cn } from "@proximart/ui";
import { Plus, Trash2 } from "lucide-react";
import { useState } from "react";
import { formatNaira } from "@proximart/shared";
import { ChoiceCards, FieldLabel, FieldError } from "./fields";
import { MoneyField } from "./money-field";

export type ServiceLine = {
  id: string;
  name: string;
  description: string;
  price_kobo: number;
  price_unit: "fixed" | "hour" | "day" | "job";
};

const UNITS = [
  { value: "fixed", label: "Fixed price", description: "One number, no surprises" },
  { value: "hour", label: "Per hour", description: "For work with an unknown length" },
  { value: "day", label: "Per day", description: "Day-rate jobs" },
  { value: "job", label: "After inspection", description: "You quote once you have seen it" },
];

let counter = 0;
export const newService = (): ServiceLine => ({
  id: `service-${Date.now().toString(36)}-${(counter += 1)}`,
  name: "",
  description: "",
  price_kobo: 0,
  price_unit: "fixed",
});

/**
 * The services a professional sells, as a short editable list.
 *
 * Rows collapse to a one-line summary once they are valid, so a five-service
 * profile does not become a five-screen form. Prices are typed in naira and
 * stored in kobo.
 */
export function ServicesField({
  value,
  onChange,
  error,
}: {
  value: ServiceLine[];
  onChange: (next: ServiceLine[]) => void;
  error?: string | null;
}) {
  const [openId, setOpenId] = useState<string | null>(value[0]?.id ?? null);

  const update = (id: string, patch: Partial<ServiceLine>) => {
    onChange(value.map((line) => (line.id === id ? { ...line, ...patch } : line)));
  };

  const add = () => {
    const line = newService();
    onChange([...value, line]);
    setOpenId(line.id);
  };

  return (
    <div className="flex flex-col gap-3">
      <FieldLabel
        label="What do you do, and what does it cost?"
        hint="One row per service. People compare two or three prices before they call."
      />

      <ul className="flex flex-col gap-2">
        {value.map((line, index) => {
          const open = openId === line.id;
          const complete = line.name.trim().length > 1 && line.price_kobo > 0;
          return (
            <li
              key={line.id}
              className={cn(
                "rounded-md border bg-surface",
                complete && !open ? "border-line" : "border-line-strong/60",
              )}
            >
              <div className="flex items-center gap-2 p-2.5">
                <button
                  type="button"
                  onClick={() => setOpenId(open ? null : line.id)}
                  aria-expanded={open}
                  className="flex min-w-0 flex-1 flex-col items-start rounded-sm text-left focus-visible:focus-ring focus-visible:outline-none"
                >
                  <span className="truncate text-body-sm font-medium text-ink">
                    {line.name || `Service ${index + 1}`}
                  </span>
                  <span className="text-caption text-ink-muted">
                    {line.price_kobo > 0
                      ? `${formatNaira(line.price_kobo)}${line.price_unit === "job" ? " after inspection" : line.price_unit === "fixed" ? "" : ` per ${line.price_unit}`}`
                      : "Add a name and a price"}
                  </span>
                </button>
                {value.length > 1 ? (
                  <button
                    type="button"
                    onClick={() => onChange(value.filter((entry) => entry.id !== line.id))}
                    aria-label={`Remove ${line.name || `service ${index + 1}`}`}
                    className="flex size-9 items-center justify-center rounded-full text-ink-muted hover:bg-surface-muted hover:text-danger-ink focus-visible:focus-ring focus-visible:outline-none"
                  >
                    <Trash2 aria-hidden="true" className="size-4" />
                  </button>
                ) : null}
              </div>

              {open ? (
                <div className="flex flex-col gap-3 border-t border-line p-3">
                  <Input
                    label="Service name"
                    placeholder="Rewire a two-bedroom flat"
                    value={line.name}
                    onChange={(event) => update(line.id, { name: event.target.value })}
                    maxLength={70}
                  />
                  <Textarea
                    label="What is included?"
                    placeholder="Parts, call-out, and how long it usually takes."
                    value={line.description}
                    onChange={(event) => update(line.id, { description: event.target.value })}
                    maxLength={260}
                    rows={3}
                  />
                  <div className="grid gap-3 sm:grid-cols-2">
                    <MoneyField
                      label="Starting price"
                      value={line.price_kobo ? line.price_kobo / 100 : null}
                      onChange={(naira) => update(line.id, { price_kobo: (naira ?? 0) * 100 })}
                    />
                    <ChoiceCards
                      options={UNITS}
                      values={[line.price_unit]}
                      onChange={(next) => update(line.id, { price_unit: (next[0] ?? "fixed") as ServiceLine["price_unit"] })}
                      columns={1}
                    />
                  </div>
                </div>
              ) : null}
            </li>
          );
        })}
      </ul>

      <FieldError message={error ?? null} />

      <Button
        type="button"
        variant="outline"
        size="sm"
        onClick={add}
        disabled={value.length >= 6}
        leftIcon={<Plus aria-hidden="true" className="size-4" />}
        className="self-start"
      >
        {value.length >= 6 ? "Six is the limit" : "Add another service"}
      </Button>
    </div>
  );
}

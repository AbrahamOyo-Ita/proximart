"use client";

import { Input, cn } from "@proximart/ui";
import { Check, Loader2, X } from "lucide-react";
import { useStoreSlug } from "@/features/onboarding/queries";

/** Store name, and the address it becomes on the web. */
export function SlugField({
  name,
  slug,
  onName,
  onSlug,
  error,
}: {
  name: string;
  slug: string;
  onName: (next: string) => void;
  onSlug: (next: string) => void;
  error?: string | null;
}) {
  const check = useStoreSlug(slug);
  const tooShort = slug.trim().length > 0 && slug.trim().length < 3;

  return (
    <div className="flex flex-col gap-4">
      <Input
        label="Store name"
        placeholder="Ngozi Fabrics"
        value={name}
        onChange={(event) => {
          const next = event.target.value;
          onName(next);
          onSlug(toSlug(next));
        }}
        error={error ?? null}
        hint="What customers will see on your receipts and in search."
        autoFocus
        maxLength={48}
      />

      <div className="flex flex-col gap-1.5">
        <Input
          label="Store link"
          value={slug}
          onChange={(event) => onSlug(toSlug(event.target.value))}
          leadingIcon={<span className="text-body-sm text-ink-muted">proximart.ng/store/</span>}
          aria-describedby="slug-status"
          maxLength={40}
        />
        <p id="slug-status" aria-live="polite" className="flex items-center gap-1.5 text-caption">
          {tooShort ? (
            <span className="text-ink-muted">At least three letters.</span>
          ) : check.isFetching ? (
            <span className="inline-flex items-center gap-1.5 text-ink-muted">
              <Loader2 aria-hidden="true" className="size-3 animate-spin" />
              Checking…
            </span>
          ) : check.data?.available ? (
            <span className="inline-flex items-center gap-1.5 text-success-ink">
              <Check aria-hidden="true" className="size-3.5" />
              Free. This link is yours.
            </span>
          ) : check.data && !check.data.available ? (
            <span className={cn("inline-flex items-center gap-1.5 text-danger-ink")}>
              <X aria-hidden="true" className="size-3.5" />
              Taken. {check.data.suggestion ? `Try ${check.data.suggestion}.` : "Add a word or a number."}
            </span>
          ) : (
            <span className="text-ink-muted">Letters, numbers and dashes.</span>
          )}
        </p>
      </div>
    </div>
  );
}

/** "Ngozi Fabrics & Co" → "ngozi-fabrics-co". Good enough for real names. */
export function toSlug(value: string): string {
  return value
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^a-z0-9\s-]/g, "")
    .trim()
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .slice(0, 40);
}

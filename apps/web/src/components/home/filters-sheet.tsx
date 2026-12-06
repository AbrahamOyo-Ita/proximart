"use client";

import {
  Button,
  FilterChip,
  Input,
  SegmentedControl,
  Select,
  Sheet,
  SheetContent,
  Switch,
} from "@proximart/ui";
import { useState } from "react";
import type { BrowseKind } from "@/lib/home-params";
import type { HomeFilters } from "@/lib/home-params";

const RATING_OPTIONS = [
  { value: "any", label: "Any" },
  { value: "4", label: "4.0+" },
  { value: "4.5", label: "4.5+" },
];

const DISTANCE_OPTIONS = [
  { value: "1", label: "Within 1 km", disabled: true },
  { value: "3", label: "Within 3 km", disabled: true },
  { value: "5", label: "Within 5 km", disabled: true },
  { value: "10", label: "Within 10 km", disabled: true },
  { value: "25", label: "Within 25 km", disabled: true },
];

type Draft = {
  min: string;
  max: string;
  rating: string;
  verified: boolean;
  available: boolean;
  open: boolean;
};

function draftFrom(filters: HomeFilters): Draft {
  return {
    min: filters.minKobo !== null ? String(Math.round(filters.minKobo / 100)) : "",
    max: filters.maxKobo !== null ? String(Math.round(filters.maxKobo / 100)) : "",
    rating: filters.minRating !== null ? String(filters.minRating) : "any",
    verified: filters.verifiedOnly,
    available: filters.availableOnly,
    open: filters.openNow,
  };
}

function nairaToKobo(value: string): number | null {
  const parsed = Number.parseInt(value.replace(/[^\d]/g, ""), 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed * 100 : null;
}

/**
 * The full filter set, as a bottom sheet on every screen size.
 *
 * Values are held in a draft until "Show results" is pressed, so the list never
 * re-fetches on every keystroke. Distance is present but disabled and labelled:
 * it needs the map milestone, and a filter that quietly does nothing would be a
 * lie.
 */
export function FiltersSheet({
  open,
  onOpenChange,
  kind,
  filters,
  onApply,
  onClear,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  kind: BrowseKind;
  filters: HomeFilters;
  onApply: (patch: Partial<HomeFilters>) => void;
  onClear: () => void;
}) {
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side="bottom"
        title="Filters"
        description="Narrow the list. Everything here is saved in the address bar."
        className="max-h-[88svh] overflow-y-auto"
      >
        {/* Remounted on every open, so the draft always starts from the URL. */}
        <FiltersForm
          key={open ? "open" : "closed"}
          kind={kind}
          filters={filters}
          onApply={onApply}
          onClear={onClear}
          onClose={() => onOpenChange(false)}
        />
      </SheetContent>
    </Sheet>
  );
}

function FiltersForm({
  kind,
  filters,
  onApply,
  onClear,
  onClose,
}: {
  kind: BrowseKind;
  filters: HomeFilters;
  onApply: (patch: Partial<HomeFilters>) => void;
  onClear: () => void;
  onClose: () => void;
}) {
  const [draft, setDraft] = useState<Draft>(() => draftFrom(filters));

  const showPrice = kind !== "places";
  const showRating = kind === "professionals" || kind === "places";
  const showVerified = kind === "professionals";
  const showAvailability = kind === "professionals" || kind === "spaces";
  const showOpenNow = kind === "places";

  const apply = () => {
    onApply({
      minKobo: showPrice ? nairaToKobo(draft.min) : null,
      maxKobo: showPrice ? nairaToKobo(draft.max) : null,
      minRating: draft.rating === "any" ? null : Number(draft.rating),
      verifiedOnly: draft.verified,
      availableOnly: draft.available,
      openNow: draft.open,
    });
    onClose();
  };

  return (
    <div className="flex flex-col gap-5 pb-2">
      {showPrice ? (
        <fieldset className="flex flex-col gap-2">
          <legend className="text-body-sm font-medium text-ink">Price range</legend>
          <div className="grid grid-cols-2 gap-2">
            <Input
              label="From (₦)"
              inputMode="numeric"
              placeholder="0"
              value={draft.min}
              onChange={(event) => setDraft({ ...draft, min: event.target.value })}
            />
            <Input
              label="To (₦)"
              inputMode="numeric"
              placeholder="Any"
              value={draft.max}
              onChange={(event) => setDraft({ ...draft, max: event.target.value })}
            />
          </div>
        </fieldset>
      ) : null}

      <div className="flex flex-col gap-2">
        <span className="text-body-sm font-medium text-ink">Distance</span>
        <Select
          label="Distance"
          options={DISTANCE_OPTIONS}
          value="5"
          onValueChange={() => undefined}
          disabled
          hint="Distance filtering arrives with the map milestone. Today every result is inside your city."
        />
      </div>

      {showRating ? (
        <div className="flex flex-col gap-2">
          <span className="text-body-sm font-medium text-ink">Minimum rating</span>
          <SegmentedControl
            label="Minimum rating"
            options={RATING_OPTIONS}
            value={draft.rating}
            onValueChange={(value) => setDraft({ ...draft, rating: value })}
            fullWidth
          />
        </div>
      ) : null}

      {showVerified ? (
        <Switch
          label="Verified providers only"
          description="Identity, address and references all checked."
          checked={draft.verified}
          onCheckedChange={(checked) => setDraft({ ...draft, verified: checked })}
        />
      ) : null}

      {showAvailability ? (
        <Switch
          label={kind === "spaces" ? "Free this week" : "Available now"}
          description={
            kind === "spaces"
              ? "Only spaces with open dates in the next seven days."
              : "Only professionals taking new jobs today."
          }
          checked={draft.available}
          onCheckedChange={(checked) => setDraft({ ...draft, available: checked })}
        />
      ) : null}

      {showOpenNow ? (
        <Switch
          label="Open right now"
          description="Uses today&apos;s opening hours."
          checked={draft.open}
          onCheckedChange={(checked) => setDraft({ ...draft, open: checked })}
        />
      ) : null}

      <div className="flex flex-col gap-2 border-t border-line pt-4">
        <Button onClick={apply} size="lg" fullWidth>
          Show results
        </Button>
        <Button
          variant="ghost"
          size="md"
          fullWidth
          onClick={() => {
            onClear();
            onClose();
          }}
        >
          Clear all filters
        </Button>
      </div>
    </div>
  );
}

/** The chips that summarise active filters, each removable. */
export function ActiveFilterChips({
  filters,
  onRemove,
}: {
  filters: HomeFilters;
  onRemove: (patch: Partial<HomeFilters>) => void;
}) {
  const chips: { key: string; label: string; patch: Partial<HomeFilters> }[] = [];
  if (filters.minKobo !== null || filters.maxKobo !== null) {
    const min = filters.minKobo !== null ? `₦${Math.round(filters.minKobo / 100).toLocaleString("en-NG")}` : "Any";
    const max = filters.maxKobo !== null ? `₦${Math.round(filters.maxKobo / 100).toLocaleString("en-NG")}` : "Any";
    chips.push({
      key: "price",
      label: `${min} – ${max}`,
      patch: { minKobo: null, maxKobo: null },
    });
  }
  if (filters.minRating !== null) {
    chips.push({
      key: "rating",
      label: `${filters.minRating.toFixed(1)}+ rated`,
      patch: { minRating: null },
    });
  }
  if (filters.verifiedOnly) {
    chips.push({ key: "verified", label: "Verified only", patch: { verifiedOnly: false } });
  }
  if (filters.availableOnly) {
    chips.push({ key: "available", label: "Free this week", patch: { availableOnly: false } });
  }
  if (filters.openNow) {
    chips.push({ key: "open", label: "Open now", patch: { openNow: false } });
  }
  if (filters.query) {
    chips.push({ key: "query", label: `“${filters.query}”`, patch: { query: "" } });
  }

  if (chips.length === 0) return null;

  return (
    <ul className="flex flex-wrap items-center gap-1.5">
      {chips.map((chip) => (
        <li key={chip.key}>
          <FilterChip
            selected
            onClick={() => onRemove(chip.patch)}
            removeLabel={`Remove ${chip.label} filter`}
          >
            {chip.label}
          </FilterChip>
        </li>
      ))}
    </ul>
  );
}

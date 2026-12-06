"use client";

import { Input, cn } from "@proximart/ui";
import { MapPin, Search } from "lucide-react";
import { useState } from "react";
import { useClaimablePlaces } from "@/features/onboarding/queries";
import { FieldLabel, FieldError } from "./fields";

export type ClaimedPlace = {
  id: string;
  name: string;
  address: string;
  city: string;
};

/**
 * Search the directory for a business that is already listed but unclaimed.
 *
 * If it is not there, the honest answer is "list it fresh" — inventing a
 * listing for a business that does not exist is how directories rot.
 */
export function PlaceField({
  value,
  onChange,
  error,
}: {
  value: ClaimedPlace | null;
  onChange: (next: ClaimedPlace | null) => void;
  error?: string | null;
}) {
  const [query, setQuery] = useState("");
  const results = useClaimablePlaces(query);

  if (value) {
    return (
      <div className="flex flex-col gap-2">
        <FieldLabel label="Your business" />
        <div className="flex items-start gap-3 rounded-md border border-brand/40 bg-teal-50 p-3">
          <MapPin aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-brand" />
          <div className="flex min-w-0 flex-col">
            <p className="text-body-sm font-semibold text-ink">{value.name}</p>
            <p className="text-caption text-ink-muted">
              {value.address} · {value.city}
            </p>
          </div>
          <button
            type="button"
            onClick={() => onChange(null)}
            className="ml-auto shrink-0 rounded-sm text-caption font-medium text-brand underline underline-offset-2"
          >
            Change
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-2">
      <Input
        label="Find your business"
        placeholder="Search by name, for example Bluebird Lounge"
        value={query}
        onChange={(event) => setQuery(event.target.value)}
        leadingIcon={<Search aria-hidden="true" className="size-4" />}
        hint="Places that are already on Proximart but not yet claimed."
        autoFocus
      />

      {query.trim().length < 2 ? (
        <p className="text-caption text-ink-muted">Type at least two letters.</p>
      ) : results.isPending ? (
        <p className="text-caption text-ink-muted">Looking…</p>
      ) : results.data && results.data.length > 0 ? (
        <ul className="flex flex-col gap-1">
          {results.data.map((place) => (
            <li key={place.id}>
              <button
                type="button"
                onClick={() =>
                  onChange({
                    id: place.id,
                    name: place.name,
                    address: place.address,
                    city: place.city_slug === "calabar" ? "Calabar" : "Uyo",
                  })
                }
                className={cn(
                  "flex w-full items-start gap-3 rounded-md border border-line bg-surface p-3 text-left",
                  "hover:border-line-strong hover:bg-surface-muted focus-visible:focus-ring focus-visible:outline-none",
                )}
              >
                <MapPin aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-ink-muted" />
                <span className="flex min-w-0 flex-col">
                  <span className="text-body-sm font-medium text-ink">{place.name}</span>
                  <span className="text-caption text-ink-muted">
                    {place.address} · {place.city_slug === "calabar" ? "Calabar" : "Uyo"}
                  </span>
                </span>
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-caption text-ink-muted">
          Nothing matches “{query}”. You can add it as a new listing instead — the next step asks for
          proof it is yours.
        </p>
      )}

      <FieldError message={error ?? null} />
    </div>
  );
}

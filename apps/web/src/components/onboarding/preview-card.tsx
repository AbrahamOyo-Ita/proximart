"use client";

import { BadgeCheck, MapPin, Star } from "lucide-react";
import { formatNaira } from "@proximart/shared";
import type { ServiceLine } from "./services-field";
import type { PhotoAsset } from "./photo-field";

/**
 * The public card, rendered from the draft before anything is published.
 *
 * Same layout as the card in search results, so what someone approves here is
 * what a stranger sees. Ratings start empty on a new profile — no invented
 * reviews, no fake stars.
 */
export function PreviewCard({
  name,
  area,
  categories,
  services,
  photos,
  rating,
  reviewCount,
  verified,
}: {
  name: string;
  area: string | null;
  categories: string[];
  services: ServiceLine[];
  photos: PhotoAsset[];
  rating?: number | null;
  reviewCount?: number;
  verified?: boolean;
}) {
  const cover = photos[0]?.src ?? null;
  const cheapest = services.reduce<ServiceLine | null>(
    (best, line) => (!best || line.price_kobo < best.price_kobo ? line : best),
    null,
  );

  return (
    <article className="overflow-hidden rounded-lg border border-line bg-surface">
      <div className="relative aspect-[16/9] bg-surface-muted">
        {cover ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={cover} alt="" className="size-full object-cover" />
        ) : (
          <div className="flex size-full flex-col items-center justify-center gap-1 text-center text-caption text-ink-muted">
            <span>Your cover photo goes here</span>
          </div>
        )}
        {verified ? (
          <span className="absolute top-2 left-2 inline-flex items-center gap-1 rounded-full bg-surface px-2 py-1 text-caption font-medium text-brand shadow-sm">
            <BadgeCheck aria-hidden="true" className="size-3.5" /> Verified
          </span>
        ) : null}
      </div>

      <div className="flex flex-col gap-2 p-3">
        <div className="flex items-start justify-between gap-2">
          <h3 className="text-body font-semibold text-ink">{name || "Your name"}</h3>
          {rating ? (
            <span className="inline-flex items-center gap-1 text-caption font-medium text-ink">
              <Star aria-hidden="true" className="size-3.5 fill-warning text-warning" />
              {rating.toFixed(1)}
              <span className="font-normal text-ink-muted">({reviewCount ?? 0})</span>
            </span>
          ) : (
            <span className="text-caption text-ink-muted">New</span>
          )}
        </div>

        <p className="inline-flex items-center gap-1 text-caption text-ink-muted">
          <MapPin aria-hidden="true" className="size-3.5" />
          {area ?? "Your area"} · {categories.slice(0, 2).join(", ") || "Your categories"}
        </p>

        {services.length > 0 ? (
          <p className="text-body-sm text-ink">
            {cheapest && cheapest.price_kobo > 0
              ? `From ${formatNaira(cheapest.price_kobo)}`
              : "Prices to be added"}
            <span className="text-ink-muted">
              {services.length === 1 ? " · 1 service" : ` · ${services.length} services`}
            </span>
          </p>
        ) : (
          <p className="text-caption text-ink-muted">Add a service and it appears here.</p>
        )}
      </div>
    </article>
  );
}

"use client";

import type { Deal } from "@proximart/shared";
import { Clock, Heart, Store } from "lucide-react";
import { useState } from "react";
import { cn } from "../lib/cn";
import { Badge } from "./badge";
import { useLinkRenderer } from "./link-provider";

export type DealCardProps = {
  deal: Deal;
  href: string;
  /** "9 days left" — computed by the caller from the demo clock. */
  countdownLabel?: string;
  onSave?: (id: string) => void;
  isSaved?: boolean;
  className?: string;
};

/**
 * A deal is a store's promise with an expiry: what you get, who is offering it,
 * and how long is left. The countdown is the only thing that makes the card
 * urgent, so it sits on the image, not in a corner of the body.
 */
export function DealCard({
  deal,
  href,
  countdownLabel,
  onSave,
  isSaved = false,
  className,
}: DealCardProps) {
  const Link = useLinkRenderer();
  const [failed, setFailed] = useState(false);
  const showImage = Boolean(deal.image_url) && !failed;

  return (
    <div
      className={cn(
        "group relative flex h-full flex-col overflow-hidden rounded-lg border border-line bg-surface shadow-sm transition-[transform,border-color,box-shadow] duration-[var(--duration-base)] hover:-translate-y-0.5 hover:border-line-strong hover:shadow-md motion-reduce:transform-none",
        className,
      )}
    >
      <div className="relative aspect-[16/10] overflow-hidden bg-surface-muted">
        {showImage ? (
          <img
            src={deal.image_url}
            alt={deal.title}
            loading="lazy"
            decoding="async"
            onError={() => setFailed(true)}
            className="size-full object-cover transition-transform duration-[var(--duration-slow)] ease-out group-hover:scale-[1.03] motion-reduce:transform-none"
          />
        ) : (
          <div className="flex size-full items-center justify-center text-ink-muted">
            <Store aria-hidden="true" className="size-8" strokeWidth={1.5} />
          </div>
        )}

        <div className="absolute top-2 left-2 flex flex-col items-start gap-1">
          <Badge tone="accent" size="sm">
            {deal.badge_label}
          </Badge>
        </div>

        {onSave ? (
          <button
            type="button"
            aria-label={isSaved ? `Remove ${deal.title} from saved` : `Save ${deal.title}`}
            aria-pressed={isSaved}
            onClick={() => onSave(deal.id)}
            className="absolute top-1.5 right-1.5 z-10 flex size-11 items-center justify-center rounded-full bg-surface/90 text-ink-muted shadow-sm backdrop-blur-[2px] hover:text-danger focus-visible:focus-ring focus-visible:outline-none"
          >
            <Heart
              aria-hidden="true"
              className={cn("size-4", isSaved && "fill-danger text-danger")}
              strokeWidth={1.75}
            />
          </button>
        ) : null}

        {countdownLabel ? (
          <span className="absolute bottom-2 left-2 inline-flex items-center gap-1 rounded-full bg-surface/95 px-2 py-1 text-[11px] font-medium text-ink shadow-sm">
            <Clock aria-hidden="true" className="size-3.5 text-orange-600" strokeWidth={2} />
            {countdownLabel}
          </span>
        ) : null}
      </div>

      <div className="flex flex-1 flex-col gap-1.5 p-3">
        <p className="line-clamp-2 text-body-sm font-semibold text-ink">
          <Link
            href={href}
            className="outline-none after:absolute after:inset-0 focus-visible:after:rounded-lg focus-visible:after:ring-2 focus-visible:after:ring-[var(--focus-ring)]"
          >
            {deal.title}
          </Link>
        </p>
        <p className="line-clamp-1 text-caption text-ink-muted">{deal.subtitle}</p>
        <p className="mt-auto flex items-center gap-1.5 pt-1 text-caption text-ink-muted">
          <Store aria-hidden="true" className="size-3.5 shrink-0" strokeWidth={1.75} />
          <span className="truncate">{deal.merchant_name}</span>
        </p>
      </div>
    </div>
  );
}

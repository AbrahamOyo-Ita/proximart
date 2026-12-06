"use client";

import { Badge, Chip, RatingStars, cn } from "@proximart/ui";
import { Camera, ShieldCheck } from "lucide-react";
import Image from "next/image";
import { useMemo, useState } from "react";
import type { Review } from "@proximart/shared";

/**
 * Reviews with the four bars that actually answer "should I trust this person":
 * quality, communication, punctuality and value. Each bar is the mean of the
 * reviews that carry a sub-rating — when nobody rated a dimension it is hidden
 * rather than shown as a helpful zero.
 */
export function ReviewSection({
  reviews,
  rating,
  reviewCount,
  heading = "Reviews",
  showBars = true,
  className,
}: {
  reviews: Review[];
  rating: number;
  reviewCount: number;
  heading?: string;
  showBars?: boolean;
  className?: string;
}) {
  const [filter, setFilter] = useState<number | null>(null);
  const [withPhotosOnly, setWithPhotosOnly] = useState(false);

  const bars = useMemo(() => {
    const keys = ["quality", "communication", "punctuality", "value"] as const;
    return keys.map((key) => {
      const values = reviews
        .map((review) => review.sub_ratings?.[key])
        .filter((value): value is number => typeof value === "number");
      const mean = values.length ? values.reduce((total, value) => total + value, 0) / values.length : null;
      return { key, label: key[0]!.toUpperCase() + key.slice(1), value: mean, count: values.length };
    });
  }, [reviews]);

  const distribution = useMemo(() => {
    const counts = [5, 4, 3, 2, 1].map((star) => ({
      star,
      count: reviews.filter((review) => Math.round(review.rating) === star).length,
    }));
    const total = counts.reduce((sum, entry) => sum + entry.count, 0) || 1;
    return counts.map((entry) => ({ ...entry, percent: Math.round((entry.count / total) * 100) }));
  }, [reviews]);

  const visible = reviews.filter((review) => {
    if (withPhotosOnly && !(review.photos && review.photos.length > 0)) return false;
    if (filter !== null && Math.round(review.rating) !== filter) return false;
    return true;
  });

  return (
    <section aria-labelledby="reviews-heading" className={cn("flex flex-col gap-4", className)}>
      <div className="flex flex-wrap items-end justify-between gap-2">
        <h2 id="reviews-heading" className="text-h2 font-semibold text-ink">
          {heading}
        </h2>
        <p className="text-body-sm text-ink-muted">
          {reviewCount} review{reviewCount === 1 ? "" : "s"}
        </p>
      </div>

      <div className="grid gap-4 rounded-lg border border-line bg-surface p-4 sm:grid-cols-[8rem_1fr]">
        <div className="flex flex-col items-center justify-center gap-1 border-line sm:border-r sm:pr-4">
          <span className="text-display font-semibold text-ink">{rating.toFixed(1)}</span>
          <RatingStars value={rating} showValue={false} size="sm" />
          <span className="text-caption text-ink-muted">out of 5</span>
        </div>
        <div className="flex flex-col gap-2">
          {showBars
            ? bars
                .filter((bar) => bar.value !== null)
                .map((bar) => (
                  <div key={bar.key} className="flex items-center gap-3">
                    <span className="w-28 shrink-0 text-body-sm text-ink-muted">{bar.label}</span>
                    <span
                      className="h-2 flex-1 overflow-hidden rounded-full bg-surface-muted"
                      role="presentation"
                    >
                      <span
                        className="block h-full rounded-full bg-brand"
                        style={{ width: `${((bar.value ?? 0) / 5) * 100}%` }}
                      />
                    </span>
                    <span className="w-8 text-right text-body-sm font-medium tabular-nums text-ink">
                      {bar.value?.toFixed(1)}
                    </span>
                  </div>
                ))
            : null}
          <ul className="mt-1 flex flex-col gap-0.5">
            {distribution.map((entry) => (
              <li key={entry.star} className="flex items-center gap-2 text-caption text-ink-muted">
                <span className="w-8 tabular-nums">{entry.star}★</span>
                <span className="h-1 flex-1 overflow-hidden rounded-full bg-surface-muted">
                  <span className="block h-full bg-lime-500" style={{ width: `${entry.percent}%` }} />
                </span>
                <span className="w-6 text-right tabular-nums">{entry.count}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-1.5">
        <Chip selected={filter === null} onClick={() => setFilter(null)}>
          All
        </Chip>
        {[5, 4, 3, 2, 1].map((star) => (
          <Chip key={star} selected={filter === star} onClick={() => setFilter(star)}>
            {star}★
          </Chip>
        ))}
        <Chip selected={withPhotosOnly} onClick={() => setWithPhotosOnly((current) => !current)}>
          <Camera aria-hidden="true" className="mr-1 size-3.5" />
          With photos
        </Chip>
      </div>

      {visible.length === 0 ? (
        <p className="rounded-md border border-line bg-surface-muted px-3 py-4 text-body-sm text-ink-muted">
          No review matches that filter. Clear it to read all {reviews.length}.
        </p>
      ) : (
        <ul className="flex flex-col gap-3">
          {visible.map((review) => (
            <li key={review.id} className="rounded-lg border border-line bg-surface p-4">
              <div className="flex flex-wrap items-center gap-2">
                <span className="flex size-9 items-center justify-center rounded-full bg-teal-50 text-body-sm font-semibold text-brand">
                  {review.author_name
                    .split(" ")
                    .slice(0, 2)
                    .map((part) => part[0])
                    .join("")}
                </span>
                <div className="min-w-0">
                  <p className="text-body-sm font-semibold text-ink">{review.author_name}</p>
                  <p className="text-caption text-ink-muted">
                    {new Date(review.created_at).toLocaleDateString("en-NG", {
                      day: "numeric",
                      month: "short",
                      year: "numeric",
                    })}
                  </p>
                </div>
                <RatingStars value={review.rating} showValue={false} size="sm" className="ml-auto" />
              </div>
              {review.from_verified_transaction ? (
                <Badge tone="success" size="sm" className="mt-2">
                  <ShieldCheck aria-hidden="true" className="mr-1 size-3" />
                  Verified booking
                </Badge>
              ) : null}
              <p className="mt-2 text-body-sm text-pretty text-ink">{review.body}</p>
              {review.photos && review.photos.length > 0 ? (
                <ul className="mt-2 flex gap-2">
                  {review.photos.map((photo) => (
                    <li key={photo.url} className="relative size-20 overflow-hidden rounded-sm">
                      <Image src={photo.url} alt={photo.alt} fill sizes="80px" className="object-cover" />
                    </li>
                  ))}
                </ul>
              ) : null}
              {review.response ? (
                <div className="mt-3 rounded-md border-l-2 border-brand bg-teal-50/60 px-3 py-2">
                  <p className="text-caption font-semibold text-brand">Reply from the provider</p>
                  <p className="text-body-sm text-ink">{review.response.body}</p>
                </div>
              ) : null}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

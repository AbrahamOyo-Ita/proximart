"use client";

import {
  Badge,
  Button,
  Card,
  Chip,
  Divider,
  Dialog,
  DialogContent,
  RatingStars,
  VerificationBadge,
} from "@proximart/ui";
import { CalendarCheck, Clock, MapPin, ShieldCheck, Ticket, Users } from "lucide-react";
import Link from "next/link";
import { useMemo, useState } from "react";
import { SPACE_TYPE_LABELS, quoteSpace } from "@proximart/shared";
import type { SpaceDetail } from "@/features/detail/data.server";
import { DateRangePicker, type DateRange } from "./date-range";
import { Gallery } from "./gallery";
import { PriceLines, formatKobo } from "./price-lines";
import { ReviewSection } from "./review-section";
import { useDetailActions } from "./use-detail-actions";

/**
 * A space: event hall, short let, studio. Capacity and cancellation terms sit
 * above the fold because they are the two things that decide a booking.
 */
export function SpaceView({ data }: { data: SpaceDetail }) {
  const { space, bookedDates, reviews, similar, area } = data;
  const [range, setRange] = useState<DateRange>({ start: null, end: null, nights: 0 });
  const [guests, setGuests] = useState(Math.min(2, space.capacity));
  const [showAll, setShowAll] = useState(false);
  const actions = useDetailActions({
    kind: "space",
    id: space.id,
    name: space.name,
    href: `/space/${space.slug}`,
  });

  const units = range.nights > 0 ? range.nights : (space.min_nights ?? 1);
  const quote = useMemo(
    () =>
      quoteSpace({
        priceKobo: space.price_kobo,
        priceUnit: space.price_unit === "day" ? "day" : space.price_unit === "hour" ? "hour" : "night",
        units,
        minUnits: space.min_nights,
        cleaningFeeKobo: space.cleaning_fee_kobo ?? 0,
        guests,
        includedGuests: 2,
        extraGuestFeeKobo: 500_000,
        weeklyDiscountPercent: space.price_unit === "night" ? 10 : 0,
      }),
    [guests, space, units],
  );

  const amenities = space.amenities.slice(0, 8);
  const rest = space.amenities.slice(8);

  return (
    <div className="mx-auto w-full max-w-6xl px-4 pb-24 sm:px-6 lg:pb-10">
      <nav aria-label="Breadcrumb" className="mb-4 flex flex-wrap gap-1 text-caption text-ink-muted">
        <Link href="/" className="hover:underline">
          Home
        </Link>
        <span aria-hidden="true">/</span>
        <Link href="/search?type=spaces" className="hover:underline">
          Spaces
        </Link>
        <span aria-hidden="true">/</span>
        <span className="text-ink">{space.name}</span>
      </nav>

      <div className="relative">
        <Gallery images={space.images} title={space.name} priority />
        {space.images.length > 1 ? (
          <Button
            variant="outline"
            size="sm"
            className="absolute right-3 bottom-3 bg-surface/95"
            onClick={() => setShowAll(true)}
          >
            Show all {space.images.length} photos
          </Button>
        ) : null}
      </div>

      <Dialog open={showAll} onOpenChange={setShowAll}>
        <DialogContent size="lg" className="max-h-[92dvh] overflow-y-auto">
          <div className="flex flex-col gap-2 p-2">
            {space.images.map((image) => (
              <figure key={image.url} className="overflow-hidden rounded-md">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={image.url} alt={image.alt} className="w-full" loading="lazy" />
                <figcaption className="px-2 py-1 text-caption text-ink-muted">{image.alt}</figcaption>
              </figure>
            ))}
          </div>
        </DialogContent>
      </Dialog>

      <div className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,1fr)_22rem] lg:items-start">
        <div className="flex flex-col gap-5">
          <header className="flex flex-col gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <Badge tone="brand" size="sm">
                {SPACE_TYPE_LABELS[space.type]}
              </Badge>
              {space.instant_book ? (
                <Badge tone="lime" size="sm">
                  Instant book
                </Badge>
              ) : (
                <Badge tone="neutral" size="sm">
                  Host approves
                </Badge>
              )}
              {space.verification.map((level) => (
                <VerificationBadge key={level} level={level} showLabel />
              ))}
            </div>
            <h1 className="text-h1 font-semibold text-balance text-ink">{space.name}</h1>
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-body-sm text-ink-muted">
              <RatingStars value={space.rating} count={space.review_count} />
              <span className="inline-flex items-center gap-1">
                <Users aria-hidden="true" className="size-3.5" />
                Up to {space.capacity} guests
              </span>
              {space.bedrooms ? <span>{space.bedrooms} bedrooms</span> : null}
              {space.bathrooms ? <span>{space.bathrooms} baths</span> : null}
              <span className="inline-flex items-center gap-1">
                <MapPin aria-hidden="true" className="size-3.5" />
                {area?.name ?? "Calabar"} · approximate
              </span>
            </div>
          </header>

          <p className="max-w-prose text-body text-pretty text-ink">{space.description}</p>

          <section aria-labelledby="amenities-heading" className="flex flex-col gap-2">
            <h2 id="amenities-heading" className="text-h2 font-semibold text-ink">
              What is here
            </h2>
            <ul className="flex flex-wrap gap-1.5">
              {amenities.map((amenity) => (
                <li key={amenity}>
                  <Chip selected={false}>{amenity}</Chip>
                </li>
              ))}
              {rest.length > 0 ? (
                <li className="self-center text-caption text-ink-muted">+{rest.length} more</li>
              ) : null}
            </ul>
          </section>

          <section aria-labelledby="calendar-heading" className="flex flex-col gap-2">
            <h2 id="calendar-heading" className="text-h2 font-semibold text-ink">
              Availability
            </h2>
            <DateRangePicker
              bookedDates={bookedDates}
              minUnits={space.min_nights}
              unit={space.price_unit === "night" ? "night" : "day"}
              onRangeChange={setRange}
            />
            <p className="text-caption text-ink-muted">
              {bookedDates.length} day{bookedDates.length === 1 ? "" : "s"} already taken in the next two
              months. Blocked days are the host&apos;s, not a guess.
            </p>
          </section>

          <section aria-labelledby="policies-heading" className="grid gap-3 sm:grid-cols-2">
            <Card className="flex flex-col gap-2 p-4">
              <h2 id="policies-heading" className="flex items-center gap-2 text-body font-semibold text-ink">
                <Ticket aria-hidden="true" className="size-4 text-brand" />
                House rules
              </h2>
              {space.house_rules && space.house_rules.length > 0 ? (
                <ul className="flex list-disc flex-col gap-1 pl-5 text-body-sm text-ink">
                  {space.house_rules.map((rule) => (
                    <li key={rule}>{rule}</li>
                  ))}
                </ul>
              ) : (
                <p className="text-body-sm text-ink-muted">No extra rules beyond the standard terms.</p>
              )}
            </Card>
            <Card className="flex flex-col gap-2 p-4">
              <h2 className="flex items-center gap-2 text-body font-semibold text-ink">
                <CalendarCheck aria-hidden="true" className="size-4 text-brand" />
                Cancellation
              </h2>
              <p className="text-body-sm text-ink-muted">
                {space.cancellation_policy ??
                  "Free cancellation up to 48 hours before check-in. After that, the first night is kept."}
              </p>
            </Card>
          </section>

          <section aria-labelledby="host-heading" className="flex flex-col gap-2">
            <h2 id="host-heading" className="text-h2 font-semibold text-ink">
              Your host
            </h2>
            <Card className="flex flex-wrap items-center gap-3 p-4">
              <span className="flex size-12 items-center justify-center rounded-full bg-teal-50 text-body font-semibold text-brand">
                {space.host_name
                  .split(" ")
                  .slice(0, 2)
                  .map((part) => part[0])
                  .join("")}
              </span>
              <div className="min-w-0 flex-1">
                <p className="text-body font-semibold text-ink">{space.host_name}</p>
                <p className="text-caption text-ink-muted">Hosts 3 spaces · replies within an hour</p>
              </div>
              <Button variant="outline" size="sm" onClick={actions.chat}>
                Message {space.host_name.split(" ")[0]}
              </Button>
            </Card>
          </section>

          <section aria-labelledby="space-map" className="flex flex-col gap-2">
            <h2 id="space-map" className="text-h2 font-semibold text-ink">
              Where it is
            </h2>
            <div className="relative flex min-h-56 items-center justify-center overflow-hidden rounded-lg border border-line bg-surface-muted">
              <div
                aria-hidden="true"
                className="absolute inset-0 opacity-60"
                style={{
                  backgroundImage:
                    "radial-gradient(circle at 30% 40%, #e3e7e2 1px, transparent 1px), radial-gradient(circle at 70% 70%, #e3e7e2 1px, transparent 1px)",
                  backgroundSize: "24px 24px, 32px 32px",
                }}
              />
              <div className="relative flex flex-col items-center gap-2">
                <span className="relative flex size-24 items-center justify-center rounded-full bg-brand/10">
                  <span className="absolute inset-4 rounded-full bg-brand/20" />
                  <MapPin aria-hidden="true" className="relative size-6 text-brand" />
                </span>
                <p className="text-body-sm font-semibold text-ink">{area?.name ?? "Calabar"}</p>
                <p className="max-w-xs text-center text-caption text-ink-muted">
                  The circle is the area, not the address. You get the exact address after the host
                  accepts and you pay.
                </p>
              </div>
            </div>
          </section>

          <ReviewSection
            reviews={reviews}
            rating={space.rating}
            reviewCount={space.review_count}
            heading="Guest reviews"
            showBars={false}
          />

          {similar.length > 0 ? (
            <section aria-labelledby="similar-spaces" className="flex flex-col gap-2">
              <h2 id="similar-spaces" className="text-h2 font-semibold text-ink">
                Other spaces
              </h2>
              <ul className="grid gap-2 sm:grid-cols-2">
                {similar.map((entry) => (
                  <li key={entry.id}>
                    <Link
                      href={`/space/${entry.slug}`}
                      className="flex items-center gap-3 rounded-md border border-line bg-surface p-2 hover:bg-surface-muted focus-visible:focus-ring"
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={entry.images[0]?.url} alt="" className="size-14 rounded-sm object-cover" />
                      <span className="min-w-0">
                        <span className="block truncate text-body-sm font-semibold text-ink">{entry.name}</span>
                        <span className="block text-caption text-ink-muted">
                          {formatKobo(entry.price_kobo)} / {entry.price_unit}
                        </span>
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          ) : null}
        </div>

        <aside className="lg:sticky lg:top-[calc(var(--header-height)+1rem)]">
          <Card className="flex flex-col gap-3 p-4">
            <div className="flex items-baseline gap-1">
              <span className="text-h2 font-semibold tabular-nums text-ink">
                {formatKobo(space.price_kobo)}
              </span>
              <span className="text-body-sm text-ink-muted">/ {space.price_unit}</span>
            </div>

            <label className="flex flex-col gap-1 text-body-sm text-ink">
              Guests
              <select
                value={guests}
                onChange={(event) => setGuests(Number(event.target.value))}
                className="h-11 rounded-md border border-line-strong bg-surface px-3 text-body focus-visible:focus-ring"
              >
                {Array.from({ length: space.capacity }, (_, index) => index + 1).map((count) => (
                  <option key={count} value={count}>
                    {count} guest{count === 1 ? "" : "s"}
                  </option>
                ))}
              </select>
            </label>

            <DateRangePicker
              bookedDates={bookedDates}
              minUnits={space.min_nights}
              unit={space.price_unit === "night" ? "night" : "day"}
              onRangeChange={setRange}
            />

            <Divider />
            <PriceLines breakdown={quote} />

            <p className="flex items-start gap-1.5 text-caption text-ink-muted">
              <Clock aria-hidden="true" className="mt-0.5 size-3.5 shrink-0" />
              Check-in from 2pm, check-out by 11am. Early check-in is usually free — ask.
            </p>

            <Button onClick={actions.reserve}>
              {space.instant_book ? "Reserve" : "Request to book"}
            </Button>
            <Button variant="ghost" onClick={actions.chat}>
              Ask a question
            </Button>
            <p className="flex items-start gap-1.5 text-caption text-ink-muted">
              <ShieldCheck aria-hidden="true" className="mt-0.5 size-3.5 shrink-0 text-brand" />
              You are not charged until the host accepts. Proximart holds the payment until check-in.
            </p>
          </Card>
        </aside>
      </div>

      <div className="fixed inset-x-0 bottom-0 z-30 border-t border-line bg-surface/95 px-3 py-2 backdrop-blur lg:hidden">
        <div className="mx-auto flex max-w-lg items-center gap-2">
          <div className="min-w-0 flex-1">
            <p className="text-body font-semibold tabular-nums text-ink">{formatKobo(quote.total_kobo)}</p>
            <p className="truncate text-caption text-ink-muted">
              {quote.charged_units} {quote.unit_label} · {guests} guest{guests === 1 ? "" : "s"}
            </p>
          </div>
          <Button onClick={actions.reserve}>{space.instant_book ? "Reserve" : "Request"}</Button>
        </div>
      </div>

      <footer className="mt-8 flex flex-wrap items-center gap-3 border-t border-line pt-4">
        <Button variant="ghost" size="sm" onClick={actions.report}>
          Report this space
        </Button>
        <Button variant="ghost" size="sm" onClick={actions.toggleSave}>
          {actions.saved ? "Saved" : "Save for later"}
        </Button>
      </footer>
    </div>
  );
}

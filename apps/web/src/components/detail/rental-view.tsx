"use client";

import {
  Badge,
  Button,
  Card,
  Chip,
  Checkbox,
  Divider,
  RatingStars,
  VerificationBadge,
  cn,
} from "@proximart/ui";
import { Clock, MapPin, ShieldAlert, ShieldCheck, Timer, Truck } from "lucide-react";
import Link from "next/link";
import { useMemo, useState } from "react";
import { RENTAL_CATEGORY_LABELS, quoteRental } from "@proximart/shared";
import type { RentalDetail } from "@/features/detail/data.server";
import { DateRangePicker, type DateRange } from "./date-range";
import { Gallery } from "./gallery";
import { PriceLines, formatKobo } from "./price-lines";
import { ReviewSection } from "./review-section";
import { useDetailActions } from "./use-detail-actions";

/**
 * A rental: the item, the owner, the rules, and a live price that changes as the
 * dates change. The deposit is always visible and always separate from the fee.
 */
export function RentalView({ data }: { data: RentalDetail }) {
  const { rental, bookedDates, reviews, similar, area } = data;
  const [range, setRange] = useState<DateRange>({ start: null, end: null, nights: 0 });
  const [delivery, setDelivery] = useState(true);
  const actions = useDetailActions({
    kind: "rental",
    id: rental.id,
    name: rental.name,
    href: `/rent/${rental.slug}`,
  });

  const days = range.nights > 0 ? range.nights : (rental.min_days ?? 1);
  const deliveryFeeKobo = delivery ? 250_000 : 0;

  const quote = useMemo(
    () =>
      quoteRental({
        pricePerDayKobo: rental.price_per_day_kobo,
        pricePerHourKobo: rental.price_per_hour_kobo ?? null,
        pricePerWeekKobo: rental.price_per_week_kobo ?? null,
        depositKobo: rental.deposit_kobo,
        days,
        hours: 0,
        minDays: rental.min_days,
        maxDays: rental.max_days,
        deliveryFeeKobo,
      }),
    [days, deliveryFeeKobo, rental],
  );

  const blocked = Boolean(range.nights > 0 && range.nights > rental.max_days);

  return (
    <div className="mx-auto w-full max-w-6xl px-4 pb-24 sm:px-6 lg:pb-10">
      <nav aria-label="Breadcrumb" className="mb-4 flex flex-wrap gap-1 text-caption text-ink-muted">
        <Link href="/" className="hover:underline">
          Home
        </Link>
        <span aria-hidden="true">/</span>
        <Link href="/search?type=rentals" className="hover:underline">
          Rentals
        </Link>
        <span aria-hidden="true">/</span>
        <span className="text-ink">{rental.name}</span>
      </nav>

      <Gallery images={rental.images} title={rental.name} priority />

      <div className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,1fr)_22rem] lg:items-start">
        <div className="flex flex-col gap-5">
          <header className="flex flex-col gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <Badge tone="brand" size="sm">
                {RENTAL_CATEGORY_LABELS[rental.category]}
              </Badge>
              {rental.verification.map((level) => (
                <VerificationBadge key={level} level={level} showLabel />
              ))}
            </div>
            <h1 className="text-h1 font-semibold text-balance text-ink">{rental.name}</h1>
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-body-sm text-ink-muted">
              <RatingStars value={rental.rating} count={rental.review_count} />
              <span className="inline-flex items-center gap-1">
                <MapPin aria-hidden="true" className="size-3.5" />
                {area?.name ?? "Calabar"} · approximate
              </span>
              <span>
                {rental.min_days}–{rental.max_days} days
              </span>
            </div>
          </header>

          <p className="max-w-prose text-body text-pretty text-ink">{rental.description}</p>

          <div className="grid gap-2 sm:grid-cols-3">
            {rental.price_per_hour_kobo ? (
              <PriceTile
                label="Hourly"
                value={formatKobo(rental.price_per_hour_kobo)}
                icon={<Timer aria-hidden="true" className="size-4" />}
              />
            ) : null}
            <PriceTile
              label="Daily"
              value={formatKobo(rental.price_per_day_kobo)}
              icon={<Clock aria-hidden="true" className="size-4" />}
            />
            {rental.price_per_week_kobo ? (
              <PriceTile
                label="Weekly"
                value={formatKobo(rental.price_per_week_kobo)}
                icon={<Clock aria-hidden="true" className="size-4" />}
                note={
                  rental.price_per_week_kobo < rental.price_per_day_kobo * 7
                    ? `Saves ${formatKobo(rental.price_per_day_kobo * 7 - rental.price_per_week_kobo)}`
                    : undefined
                }
              />
            ) : null}
          </div>

          <ul className="flex flex-wrap gap-1.5">
            {rental.specs.map((spec) => (
              <li key={spec}>
                <Chip selected={false}>{spec}</Chip>
              </li>
            ))}
          </ul>

          <section aria-labelledby="rules-heading" className="flex flex-col gap-2">
            <h2 id="rules-heading" className="text-h2 font-semibold text-ink">
              Rules and damage
            </h2>
            {rentalRules(rental.rules).length > 0 ? (
              <ul className="flex list-disc flex-col gap-1 pl-5 text-body-sm text-ink">
                {rentalRules(rental.rules).map((rule) => (
                  <li key={rule}>{rule}</li>
                ))}
              </ul>
            ) : (
              <p className="text-body-sm text-ink-muted">
                The owner has not listed extra rules. Standard Proximart terms still apply.
              </p>
            )}
            <Card className="flex gap-2 border-warning/30 bg-warning-soft p-3">
              <ShieldAlert aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-warning-ink" />
              <p className="text-body-sm text-ink">
                <strong className="font-semibold">Damage policy.</strong>{" "}
                {rental.damage_policy ??
                  "Small wear is expected. Damage beyond that is assessed against the deposit, with photos from both sides and a Proximart decision if you disagree."}
              </p>
            </Card>
          </section>

          <section aria-labelledby="owner-heading" className="flex flex-col gap-2">
            <h2 id="owner-heading" className="text-h2 font-semibold text-ink">
              Who you are renting from
            </h2>
            <Card className="flex flex-wrap items-center gap-3 p-4">
              <span className="flex size-12 items-center justify-center rounded-full bg-teal-50 text-body font-semibold text-brand">
                {rental.owner_name
                  .split(" ")
                  .slice(0, 2)
                  .map((part) => part[0])
                  .join("")}
              </span>
              <div className="min-w-0 flex-1">
                <p className="text-body font-semibold text-ink">{rental.owner_name}</p>
                <p className="text-caption text-ink-muted">
                  Replied to 94% of requests · usually within 40 minutes
                </p>
              </div>
              <Button variant="outline" size="sm" onClick={actions.chat}>
                Ask a question
              </Button>
            </Card>
          </section>

          <ReviewSection
            reviews={reviews}
            rating={rental.rating}
            reviewCount={rental.review_count}
            heading="Reviews from renters"
            showBars={false}
          />

          {similar.length > 0 ? (
            <section aria-labelledby="similar-rentals" className="flex flex-col gap-2">
              <h2 id="similar-rentals" className="text-h2 font-semibold text-ink">
                Other rentals nearby
              </h2>
              <ul className="grid gap-2 sm:grid-cols-2">
                {similar.map((entry) => (
                  <li key={entry.id}>
                    <Link
                      href={`/rent/${entry.slug}`}
                      className="flex items-center gap-3 rounded-md border border-line bg-surface p-2 hover:bg-surface-muted focus-visible:focus-ring"
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={entry.images[0]?.url} alt="" className="size-14 rounded-sm object-cover" />
                      <span className="min-w-0">
                        <span className="block truncate text-body-sm font-semibold text-ink">{entry.name}</span>
                        <span className="block text-caption text-ink-muted">
                          {formatKobo(entry.price_per_day_kobo)} / day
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
                {formatKobo(rental.price_per_day_kobo)}
              </span>
              <span className="text-body-sm text-ink-muted">/ day</span>
            </div>
            <p className="text-caption text-ink-muted">
              {formatKobo(rental.deposit_kobo)} refundable deposit, returned when the item comes back.
            </p>

            <DateRangePicker
              bookedDates={bookedDates}
              minUnits={rental.min_days}
              maxUnits={rental.max_days}
              unit="day"
              onRangeChange={setRange}
            />

            <div className="flex items-center gap-2 rounded-md border border-line px-3 py-2">
              <Checkbox
                variant="row"
                label={`Deliver to me (${formatKobo(250_000)})`}
                checked={delivery}
                onCheckedChange={(checked) => setDelivery(checked === true)}
                className="flex-1"
              />
              <Truck aria-hidden="true" className="size-4 text-ink-muted" />
            </div>

            <Divider />
            <PriceLines breakdown={quote} note={`Priced for ${quote.charged_days} day(s)`} />

            {quote.minimum_applied ? (
              <p className="rounded-sm bg-teal-50 px-2 py-1.5 text-caption text-brand">
                {rental.owner_name.split(" ")[0]} has a {rental.min_days}-day minimum, so that is what the
                price shows.
              </p>
            ) : null}

            <Button onClick={actions.rent} disabled={blocked}>
              {range.start ? "Request to rent" : "Pick dates to continue"}
            </Button>
            <Button variant="ghost" onClick={actions.chat}>
              Message the owner first
            </Button>
            <p className="flex items-start gap-1.5 text-caption text-ink-muted">
              <ShieldCheck aria-hidden="true" className="mt-0.5 size-3.5 shrink-0 text-brand" />
              You pay the deposit into Proximart, not to the owner. It is released back after handover.
            </p>
          </Card>
        </aside>
      </div>

      <div className="fixed inset-x-0 bottom-0 z-30 border-t border-line bg-surface/95 px-3 py-2 backdrop-blur lg:hidden">
        <div className="mx-auto flex max-w-lg items-center gap-2">
          <div className="min-w-0 flex-1">
            <p className="text-body font-semibold tabular-nums text-ink">{formatKobo(quote.total_kobo)}</p>
            <p className="truncate text-caption text-ink-muted">
              incl. {formatKobo(quote.refundable_kobo)} deposit
            </p>
          </div>
          <Button onClick={actions.rent} disabled={blocked}>
            {range.start ? "Request" : "Pick dates"}
          </Button>
        </div>
      </div>

      <footer className="mt-8 flex flex-wrap items-center gap-3 border-t border-line pt-4">
        <Button variant="ghost" size="sm" onClick={actions.report}>
          Report this rental
        </Button>
        <Button variant="ghost" size="sm" onClick={actions.toggleSave}>
          {actions.saved ? "Saved" : "Save for later"}
        </Button>
      </footer>
    </div>
  );
}

function PriceTile({
  label,
  value,
  icon,
  note,
}: {
  label: string;
  value: string;
  icon: React.ReactNode;
  note?: string;
}) {
  return (
    <div className={cn("flex items-center gap-2 rounded-md border border-line bg-surface p-2.5")}>
      <span className="text-brand">{icon}</span>
      <span>
        <span className="block text-caption text-ink-muted">{label}</span>
        <span className="block text-body-sm font-semibold tabular-nums text-ink">{value}</span>
        {note ? <span className="block text-caption text-success">{note}</span> : null}
      </span>
    </div>
  );
}

function rentalRules(rules: string[] | undefined): string[] {
  return rules ?? [];
}

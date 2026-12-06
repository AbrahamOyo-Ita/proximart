"use client";

import { Badge, Button, Card, Chip, RatingStars, cn } from "@proximart/ui";
import {
  BadgeCheck,
  Clock,
  Globe,
  MapPin,
  MessageCircle,
  Navigation,
  PencilLine,
  Phone,
} from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { PLACE_CATEGORY_LABELS, type WeekHours } from "@proximart/shared";
import type { PlaceDetail } from "@/features/detail/data.server";
import { Gallery } from "./gallery";
import { ReviewSection } from "./review-section";
import { useDetailActions } from "./use-detail-actions";

const DAYS: { key: keyof WeekHours; label: string }[] = [
  { key: "mon", label: "Monday" },
  { key: "tue", label: "Tuesday" },
  { key: "wed", label: "Wednesday" },
  { key: "thu", label: "Thursday" },
  { key: "fri", label: "Friday" },
  { key: "sat", label: "Saturday" },
  { key: "sun", label: "Sunday" },
];

const DAY_KEYS: (keyof WeekHours)[] = ["sun", "mon", "tue", "wed", "thu", "fri", "sat"];

/** A place: somewhere you go, not something you buy. */
export function PlaceView({ data }: { data: PlaceDetail }) {
  const { place, reviews, nearby, area } = data;
  const actions = useDetailActions({
    kind: "place",
    id: place.id,
    name: place.name,
    href: `/place/${place.slug}`,
  });

  const todayKey = DAY_KEYS[new Date().getDay()] ?? "mon";
  const today = place.week_hours?.[todayKey] ?? null;
  const mapsQuery = encodeURIComponent(`${place.name}, ${place.address}, Calabar`);
  const photos = place.images && place.images.length > 0
    ? place.images
    : [{ url: place.image_url, alt: `${place.name} — ${place.address}` }];

  return (
    <div className="mx-auto w-full max-w-6xl px-4 pb-24 sm:px-6 lg:pb-10">
      <nav aria-label="Breadcrumb" className="mb-4 flex flex-wrap gap-1 text-caption text-ink-muted">
        <Link href="/" className="hover:underline">
          Home
        </Link>
        <span aria-hidden="true">/</span>
        <Link href="/search?type=places" className="hover:underline">
          Places
        </Link>
        <span aria-hidden="true">/</span>
        <span className="text-ink">{place.name}</span>
      </nav>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)] lg:items-start">
        <div className="flex flex-col gap-5">
          <Gallery images={photos} title={place.name} priority />

          <header className="flex flex-col gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <Badge tone="brand" size="sm">
                {PLACE_CATEGORY_LABELS[place.category]}
              </Badge>
              <Badge tone={place.is_open_now ? "success" : "neutral"} size="sm">
                <Clock aria-hidden="true" className="mr-1 size-3" />
                {place.is_open_now ? "Open now" : "Closed now"}
              </Badge>
              {place.claimed ? (
                <Badge tone="lime" size="sm">
                  <BadgeCheck aria-hidden="true" className="mr-1 size-3" />
                  Claimed by the owner
                </Badge>
              ) : null}
            </div>
            <h1 className="text-h1 font-semibold text-balance text-ink">{place.name}</h1>
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-body-sm text-ink-muted">
              <RatingStars value={place.rating} count={place.review_count} />
              <span>{PLACE_CATEGORY_LABELS[place.category]}</span>
              <span>{"₦".repeat(place.price_level)} price level</span>
            </div>
          </header>

          <p className="max-w-prose text-body text-pretty text-ink">{place.description}</p>

          <div className="flex flex-wrap gap-2">
            {place.phone ? (
              <Button variant="secondary" size="sm" onClick={() => window.open(`tel:${place.phone}`)}>
                <Phone aria-hidden="true" className="size-4" />
                Call
              </Button>
            ) : null}
            {place.whatsapp ? (
              <Button
                variant="secondary"
                size="sm"
                onClick={() => window.open(`https://wa.me/${place.whatsapp?.replace(/\D/g, "")}`)}
              >
                <MessageCircle aria-hidden="true" className="size-4" />
                WhatsApp
              </Button>
            ) : null}
            {place.website ? (
              <Button
                variant="outline"
                size="sm"
                onClick={() => window.open(place.website, "_blank", "noopener")}
              >
                <Globe aria-hidden="true" className="size-4" />
                Website
              </Button>
            ) : null}
            {actions ? null : null}
          </div>

          <ReviewSection
            reviews={reviews}
            rating={place.rating}
            reviewCount={place.review_count}
            heading="Visitor reviews"
            showBars={false}
          />

          <section aria-labelledby="nearby-heading" className="flex flex-col gap-2">
            <h2 id="nearby-heading" className="text-h2 font-semibold text-ink">
              Also worth knowing nearby
            </h2>
            <ul className="grid gap-2 sm:grid-cols-2">
              {nearby
                .filter((entry) => entry.id !== place.id)
                .slice(0, 4)
                .map((entry) => (
                  <li key={entry.id}>
                    <Link
                      href={`/place/${entry.slug}`}
                      className="flex items-center gap-3 rounded-md border border-line bg-surface p-2 hover:bg-surface-muted focus-visible:focus-ring"
                    >
                      <span className="relative size-14 shrink-0 overflow-hidden rounded-sm">
                        <Image src={entry.image_url} alt="" fill sizes="56px" className="object-cover" />
                      </span>
                      <span className="min-w-0">
                        <span className="block truncate text-body-sm font-semibold text-ink">
                          {entry.name}
                        </span>
                        <span className="block truncate text-caption text-ink-muted">
                          {PLACE_CATEGORY_LABELS[entry.category]} · {entry.address}
                        </span>
                      </span>
                    </Link>
                  </li>
                ))}
            </ul>
          </section>

          <footer className="flex flex-wrap gap-2 border-t border-line pt-4">
            {!place.claimed ? (
              <Button variant="outline" size="sm" onClick={actions.claim}>
                <BadgeCheck aria-hidden="true" className="size-4" />
                Claim this business
              </Button>
            ) : null}
            <Button variant="ghost" size="sm" onClick={actions.suggestEdit}>
              <PencilLine aria-hidden="true" className="size-4" />
              Suggest an edit
            </Button>
            <Button variant="ghost" size="sm" onClick={actions.report}>
              Report a problem
            </Button>
          </footer>
        </div>

        <aside className="flex flex-col gap-3">
          <Card className="flex flex-col gap-3 p-4">
            <div className="flex items-start gap-2">
              <MapPin aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-brand" />
              <div>
                <p className="text-body font-semibold text-ink">{place.address}</p>
                <p className="text-caption text-ink-muted">{area?.name ?? "Calabar"}, Cross River</p>
              </div>
            </div>

            <div className="flex flex-col gap-1.5">
              <p className="text-body-sm font-semibold text-ink">
                {today ? `Today ${today.open} – ${today.close}` : "Closed today"}
              </p>
              <ul className="flex flex-col gap-1">
                {DAYS.map((day) => {
                  const hours = place.week_hours?.[day.key] ?? null;
                  const isToday = day.key === todayKey;
                  return (
                    <li
                      key={day.key}
                      className={cn(
                        "flex items-center justify-between gap-2 text-caption",
                        isToday ? "font-semibold text-ink" : "text-ink-muted",
                      )}
                    >
                      <span>{day.label}</span>
                      <span className="tabular-nums">
                        {hours ? `${hours.open} – ${hours.close}` : "Closed"}
                      </span>
                    </li>
                  );
                })}
              </ul>
              {!place.week_hours ? (
                <p className="text-caption text-ink-muted">
                  Week hours are not listed yet. Call before you go.
                </p>
              ) : null}
            </div>

            <div className="relative h-40 overflow-hidden rounded-md border border-line bg-surface-muted">
              <div
                aria-hidden="true"
                className="absolute inset-0"
                style={{
                  backgroundImage:
                    "linear-gradient(#e3e7e2 1px, transparent 1px), linear-gradient(90deg, #e3e7e2 1px, transparent 1px)",
                  backgroundSize: "28px 28px",
                }}
              />
              <span className="absolute top-1/2 left-1/2 flex size-10 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-brand text-white">
                <MapPin aria-hidden="true" className="size-5" />
              </span>
            </div>

            <div className="flex flex-wrap gap-2">
              <Button
                size="sm"
                className="flex-1"
                onClick={() => window.open(`https://www.google.com/maps/search/?api=1&query=${mapsQuery}`, "_blank", "noopener")}
              >
                <Navigation aria-hidden="true" className="size-4" />
                Google Maps
              </Button>
              <Button
                variant="outline"
                size="sm"
                className="flex-1"
                onClick={() => window.open(`https://maps.apple.com/?q=${mapsQuery}`, "_blank", "noopener")}
              >
                Apple Maps
              </Button>
            </div>
          </Card>

          <Card className="flex flex-col gap-2 p-4">
            <p className="text-body-sm font-semibold text-ink">Is this place yours?</p>
            <p className="text-caption text-ink-muted">
              Claiming lets you answer reviews, update hours and add photos. We check by phone before
              granting it.
            </p>
            <div className="flex flex-wrap gap-1.5">
              <Chip selected={false}>{reviews.length} reviews</Chip>
              <Chip selected={false}>Free to claim</Chip>
            </div>
          </Card>
        </aside>
      </div>

      <div className="fixed inset-x-0 bottom-0 z-30 border-t border-line bg-surface/95 px-3 py-2 backdrop-blur lg:hidden">
        <div className="mx-auto flex max-w-lg items-center gap-2">
          <Button className="flex-1" onClick={() => window.open(`tel:${place.phone}`)}>
            <Phone aria-hidden="true" className="size-4" />
            Call {place.name.split(" ")[0]}
          </Button>
          <Button
            variant="outline"
            aria-label="Directions"
            className="size-11 px-0"
            onClick={() => window.open(`https://www.google.com/maps/search/?api=1&query=${mapsQuery}`, "_blank", "noopener")}
          >
            <Navigation aria-hidden="true" className="size-5" />
          </Button>
        </div>
      </div>
    </div>
  );
}

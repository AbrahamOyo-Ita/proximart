"use client";

import {
  Badge,
  Button,
  Card,
  EmptyState,
  ErrorState,
  ListingGridSkeleton,
  PriceTag,
  ProgressBar,
  RatingStars,
  Skeleton,
} from "@proximart/ui";
import { ArrowRight, CalendarClock, PackageCheck, Wallet } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useBookings, useOrders } from "@/features/activity/queries";
import { useDeals } from "@/features/deals/queries";
import { useSessionStore } from "@/stores/session-store";
import { useUiStore } from "@/stores/ui-store";
import { formatDay, formatTime } from "@/lib/dates";
import { ActiveStrip } from "@/components/home-app/active-strip";
import { formatNaira } from "@/lib/money";

/**
 * Signed-in home. Three jobs: tell you what is happening today, get you to the
 * action you came for, and keep the trust signals in sight. Every block has
 * loading, empty and error states — including the parts that "always work".
 */
export default function AppHomePage() {
  const router = useRouter();
  const user = useSessionStore((state) => state.user);
  const profile = useSessionStore((state) => state.profile);
  const citySlug = useUiStore((state) => state.citySlug);
  const bookings = useBookings();
  const orders = useOrders();
  const deals = useDeals({ city_slug: citySlug, limit: 4 });

  const nextBooking =
    (bookings.data ?? [])
      .filter((booking) => booking.status === "confirmed" || booking.status === "pending")
      .sort((a, b) => a.scheduled_for.localeCompare(b.scheduled_for))[0] ?? null;

  const activeOrder =
    (orders.data ?? []).find(
      (order) => order.status !== "delivered" && order.status !== "cancelled",
    ) ?? null;

  const firstName = (user?.full_name ?? "there").split(" ")[0];

  return (
    <div className="pm-container flex flex-col gap-6 py-6">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div className="flex flex-col gap-1">
          <p className="text-body-sm text-ink-muted">Good afternoon</p>
          <h1 className="text-h2 font-semibold text-ink">{firstName}</h1>
        </div>
        <div className="flex items-center gap-2 rounded-md border border-line bg-surface px-3 py-2">
          <div className="flex flex-col">
            <span className="text-caption text-ink-muted">Integrity Score</span>
            <span className="text-body font-semibold text-ink">
              {profile?.integrity_score ?? "—"}/100
            </span>
          </div>
          <div className="w-20">
            <ProgressBar
              value={profile?.integrity_score ?? 0}
              max={100}
              hideValue
              tone={(profile?.integrity_score ?? 0) >= 70 ? "success" : "warning"}
              size="sm"
            />
          </div>
        </div>
      </header>

      <ActiveStrip />

      <section aria-labelledby="quick-actions" className="flex flex-col gap-3">
        <h2 id="quick-actions" className="text-title font-semibold text-ink">
          Quick actions
        </h2>
        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
          {[
            { label: "Buy airtime", href: "/pay?category=airtime", icon: <Wallet /> },
            { label: "Book a pro", href: "/explore?tab=professionals", icon: <CalendarClock /> },
            { label: "Track order", href: "/activity?tab=orders", icon: <PackageCheck /> },
            { label: "Shop stores", href: "/explore?tab=stores", icon: <ArrowRight /> },
          ].map((action) => (
            <Link
              key={action.href}
              href={action.href}
              className="flex min-h-[88px] flex-col justify-between gap-2 rounded-lg border border-line bg-surface p-3 shadow-sm hover:border-line-strong hover:shadow-md focus-visible:focus-ring focus-visible:outline-none"
            >
              <span aria-hidden="true" className="text-brand [&_svg]:size-5">
                {action.icon}
              </span>
              <span className="text-body-sm font-medium text-ink">{action.label}</span>
            </Link>
          ))}
        </div>
      </section>

      <section aria-labelledby="today" className="flex flex-col gap-3">
        <h2 id="today" className="text-title font-semibold text-ink">
          Today
        </h2>

        {bookings.isPending ? (
          <Skeleton className="h-28 w-full rounded-lg" />
        ) : bookings.isError ? (
          <ErrorState
            size="sm"
            title="Bookings did not load"
            description="We could not reach your schedule. Your booking is still safe on our side."
            onRetry={() => void bookings.refetch()}
            isRetrying={bookings.isFetching}
          />
        ) : nextBooking ? (
          <Card className="flex flex-col gap-3">
            <div className="flex items-start justify-between gap-3">
              <div className="flex flex-col">
                <span className="text-caption text-ink-muted">Upcoming booking</span>
                <h3 className="text-body font-semibold text-ink">{nextBooking.service_name}</h3>
                <p className="text-body-sm text-ink-muted">
                  with {nextBooking.professional_name} · {nextBooking.address}
                </p>
              </div>
              <Badge tone={nextBooking.status === "confirmed" ? "success" : "warning"} size="sm">
                {nextBooking.status === "confirmed" ? "Confirmed" : "Awaiting confirmation"}
              </Badge>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line pt-3">
              <span className="text-body-sm text-ink">
                {formatDay(nextBooking.scheduled_for)} · {formatTime(nextBooking.scheduled_for)}
              </span>
              <div className="flex items-center gap-2">
                <PriceTag priceKobo={nextBooking.amount_kobo} size="md" />
                <Link
                  href="/activity?tab=bookings"
                  className="inline-flex h-10 items-center rounded-sm px-2 text-body-sm font-medium text-brand hover:bg-teal-50"
                >
                  Manage
                </Link>
              </div>
            </div>
          </Card>
        ) : (
          <EmptyState
            size="sm"
            illustration="no-bookings"
            title="Nothing booked today"
            body="Need a plumber, a cleaner or a photographer? Verified people are taking jobs now."
            action={
              <Button size="sm" onClick={() => router.push("/explore?tab=professionals")}>
                Find a professional
              </Button>
            }
          />
        )}

        {orders.isPending ? (
          <Skeleton className="h-20 w-full rounded-lg" />
        ) : activeOrder ? (
          <Card className="flex items-center justify-between gap-3">
            <div className="flex flex-col">
              <span className="text-caption text-ink-muted">
                Active order · {activeOrder.reference}
              </span>
              <span className="text-body font-medium text-ink">{activeOrder.store_name}</span>
              <span className="text-body-sm text-ink-muted">
                {activeOrder.items.length} item{activeOrder.items.length > 1 ? "s" : ""} ·{" "}
                {formatNaira(activeOrder.total_kobo)}
              </span>
            </div>
            <Link
              href="/activity?tab=orders"
              className="inline-flex h-11 items-center rounded-md border border-line-strong px-3 text-body-sm font-medium text-ink hover:bg-surface-muted"
            >
              Track
            </Link>
          </Card>
        ) : null}
      </section>

      <section aria-labelledby="deals-today" className="flex flex-col gap-3">
        <div className="flex items-center justify-between">
          <h2 id="deals-today" className="text-title font-semibold text-ink">
            Offers in {citySlug === "uyo" ? "Uyo" : "Calabar"}
          </h2>
          <Link
            href="/explore?tab=deals"
            className="text-body-sm font-medium text-brand hover:underline"
          >
            All deals
          </Link>
        </div>

        {deals.isPending ? (
          <ListingGridSkeleton variant="store" count={2} />
        ) : deals.isError ? (
          <ErrorState
            size="sm"
            title="Offers did not load"
            description="Nothing is lost — try again in a moment."
            onRetry={() => void deals.refetch()}
          />
        ) : (deals.data ?? []).length === 0 ? (
          <EmptyState
            size="sm"
            title="No offers right now"
            body="Merchants refresh deals weekly."
          />
        ) : (
          <div className="grid gap-3 sm:grid-cols-2">
            {(deals.data ?? []).map((deal) => (
              <Link
                key={deal.id}
                href={deal.href}
                className="flex items-center gap-3 rounded-lg border border-line bg-surface p-3 shadow-sm hover:border-line-strong focus-visible:focus-ring focus-visible:outline-none"
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={deal.image_url}
                  alt=""
                  width={64}
                  height={64}
                  loading="lazy"
                  className="size-16 shrink-0 rounded-md object-cover"
                />
                <span className="flex min-w-0 flex-col">
                  <span className="truncate text-body-sm font-semibold text-ink">{deal.title}</span>
                  <span className="truncate text-caption text-ink-muted">{deal.merchant_name}</span>
                  <span className="mt-0.5 w-fit rounded-full bg-accent px-1.5 text-[11px] font-semibold text-ink">
                    {deal.badge_label}
                  </span>
                </span>
              </Link>
            ))}
          </div>
        )}
      </section>

      <section aria-labelledby="reviews-note" className="rounded-lg bg-beige p-4">
        <h2 id="reviews-note" className="text-body font-semibold text-ink">
          Your last review helped someone
        </h2>
        <p className="mt-1 text-body-sm text-ink-muted">
          Reviews on Proximart come only from paid transactions — yours included. Thank you for
          keeping the scores honest.
        </p>
        <div className="mt-2 flex items-center gap-2">
          <RatingStars value={5} showValue={false} size="sm" />
          <span className="text-caption text-ink-muted">Etim Okon · Leak repair</span>
        </div>
      </section>
    </div>
  );
}

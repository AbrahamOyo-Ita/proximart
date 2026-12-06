"use client";

import { Badge, Button, Card, Skeleton, cn } from "@proximart/ui";
import { ArrowRight, CalendarClock, MessageSquareWarning, PackageCheck, ReceiptText, Timer } from "lucide-react";
import Link from "next/link";
import { useActiveItems, useProxiPoints } from "@/features/customer/queries";

const ICONS = {
  booking: CalendarClock,
  quote: ReceiptText,
  order: PackageCheck,
  rental: Timer,
  dispute: MessageSquareWarning,
} as const;

/**
 * "What needs you right now."
 *
 * The strip only exists when something is genuinely live. An empty container
 * saying "nothing to do" would cost the same space and teach people to ignore it.
 */
export function ActiveStrip() {
  const active = useActiveItems();
  const points = useProxiPoints();

  if (active.isPending) return <Skeleton className="h-24 w-full rounded-lg" />;

  const items = active.data ?? [];

  return (
    <div className="flex flex-col gap-3">
      {active.isError ? (
        <Card className="flex items-center justify-between gap-3 p-3">
          <p className="text-body-sm text-ink-muted">
            We could not check what is live right now. Your bookings are not affected.
          </p>
          <Button variant="outline" size="sm" onClick={() => void active.refetch()}>
            Retry
          </Button>
        </Card>
      ) : null}

      {items.length > 0 ? (
        <section aria-labelledby="active-heading" className="flex flex-col gap-2">
          <h2 id="active-heading" className="text-h3 font-semibold text-ink">
            Happening now
          </h2>
          <ul className="flex gap-2 overflow-x-auto pb-1 sm:grid sm:grid-cols-2 sm:overflow-visible xl:grid-cols-3">
            {items.map((item) => {
              const Icon = ICONS[item.kind as keyof typeof ICONS] ?? CalendarClock;
              return (
                <li key={item.id} className="min-w-72 shrink-0 sm:min-w-0">
                  <Card
                    className={cn(
                      "flex h-full flex-col gap-2 p-4",
                      item.tone === "attention" && "border-brand/30 bg-teal-50/40",
                    )}
                  >
                    <div className="flex items-center gap-2">
                      <span className="flex size-8 items-center justify-center rounded-full bg-teal-50 text-brand">
                        <Icon aria-hidden="true" className="size-4" />
                      </span>
                      <Badge tone={item.tone === "attention" ? "warning" : "neutral"} size="sm">
                        {item.kind === "booking"
                          ? "Today"
                          : item.kind === "quote"
                            ? "Waiting on you"
                            : item.kind === "order"
                              ? "On the way"
                              : item.kind === "rental"
                                ? "Due back"
                                : "Needs a reply"}
                      </Badge>
                    </div>
                    <p className="text-body font-semibold text-ink">{item.title}</p>
                    <p className="text-body-sm text-ink-muted">{item.detail}</p>
                    <Link
                      href={item.href}
                      className="mt-auto inline-flex items-center gap-1 text-body-sm font-semibold text-orange-600 hover:underline"
                    >
                      {item.action_label}
                      <ArrowRight aria-hidden="true" className="size-4" />
                    </Link>
                  </Card>
                </li>
              );
            })}
          </ul>
        </section>
      ) : null}

      {points.data ? (
        <Card className="flex flex-wrap items-center gap-3 p-3">
          <div className="min-w-0 flex-1">
            <p className="text-body-sm font-semibold text-ink">
              {points.data.summary.balance.toLocaleString("en-NG")} Proxi Points ·{" "}
              {points.data.summary.streak_days}-day streak
            </p>
            <p className="text-caption text-ink-muted">
              {points.data.summary.next_tier_at - points.data.summary.balance > 0
                ? `${(points.data.summary.next_tier_at - points.data.summary.balance).toLocaleString("en-NG")} points to the next tier.`
                : "You are on the top tier."}
            </p>
          </div>
          <Link
            href="/account"
            className="text-body-sm font-semibold text-orange-600 hover:underline"
          >
            See points
          </Link>
        </Card>
      ) : null}
    </div>
  );
}

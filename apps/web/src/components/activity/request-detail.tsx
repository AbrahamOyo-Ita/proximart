"use client";

import {
  Avatar,
  Badge,
  Button,
  Card,
  EmptyState,
  ErrorState,
  IntegrityScore,
  RatingStars,
  Skeleton,
  cn,
  toast,
} from "@proximart/ui";
import { ArrowLeft, BadgeCheck, Clock, MessageCircle, Timer } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { buildBreakdown, type QuoteComparison } from "@proximart/shared";
import { useQuoteComparison, useRequestDetail, useAcceptQuote, useDeclineQuote } from "@/features/activity/queries";
import { formatDate } from "@/lib/dates";
import { formatKobo } from "@/components/detail/price-lines";
import { MockCheckout } from "./mock-checkout";

const STATUS_COPY: Record<string, { label: string; tone: "info" | "success" | "warning" | "neutral" }> = {
  open: { label: "Waiting for quotes", tone: "info" },
  quoted: { label: "Quotes ready", tone: "success" },
  booked: { label: "Booked", tone: "success" },
  closed: { label: "Closed", tone: "neutral" },
  expired: { label: "Expired", tone: "warning" },
};

/**
 * One request, every quote, one decision.
 *
 * The comparison is a table on a desktop and a swipeable deck on a phone: same
 * numbers, same order (cheapest first), because changing the order by device
 * would be a dark pattern.
 */
export function RequestDetail({ id }: { id: string }) {
  const router = useRouter();
  const detail = useRequestDetail(id);
  const quotes = useQuoteComparison(id);
  const accept = useAcceptQuote();
  const decline = useDeclineQuote();

  const [selected, setSelected] = useState<string | null>(null);
  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [bookingId, setBookingId] = useState<string | null>(null);

  const chosen = useMemo(
    () => (quotes.data ?? []).find((quote) => quote.quote_id === selected) ?? null,
    [quotes.data, selected],
  );

  const breakdown = useMemo(() => {
    if (!chosen) return null;
    return buildBreakdown(
      chosen.breakdown.map((line, index) => ({
        key: `line-${index}`,
        label: line.label,
        amount_kobo: line.amount_kobo,
      })),
    );
  }, [chosen]);

  if (detail.isPending) {
    return (
      <div className="flex flex-col gap-3">
        <Skeleton className="h-8 w-56" />
        <Skeleton className="h-32 w-full rounded-lg" />
        <Skeleton className="h-48 w-full rounded-lg" />
      </div>
    );
  }

  if (detail.isError) {
    return (
      <ErrorState
        title="We could not load this request"
        description="Your request is safe. This is a display problem."
        onRetry={() => void detail.refetch()}
        isRetrying={detail.isFetching}
      />
    );
  }

  if (!detail.data) {
    return (
      <EmptyState
        illustration="no-results"
        title="That request is not here"
        body="It may have been closed or removed."
        action={
          <Button onClick={() => router.push("/activity")}>Back to activity</Button>
        }
      />
    );
  }

  const request = detail.data;
  const status = STATUS_COPY[request.status] ?? { label: request.status, tone: "neutral" as const };
  const list = quotes.data ?? [];

  return (
    <div className="flex flex-col gap-4">
      <button
        type="button"
        onClick={() => router.push("/activity")}
        className="inline-flex w-fit items-center gap-1.5 text-body-sm font-medium text-ink-muted hover:text-ink focus-visible:focus-ring"
      >
        <ArrowLeft aria-hidden="true" className="size-4" />
        Activity
      </button>

      <header className="flex flex-col gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <Badge tone={status.tone} size="sm">
            {status.label}
          </Badge>
          <span className="text-caption text-ink-muted">Ref {request.id.slice(0, 10)}</span>
        </div>
        <h1 className="text-h2 font-semibold text-balance text-ink">{request.title}</h1>
        <p className="max-w-prose text-body-sm text-ink-muted">{request.description}</p>
        <div className="flex flex-wrap gap-x-4 gap-y-1 text-caption text-ink-muted">
          <span>{request.area_label}, {request.city_label}</span>
          <span>When: {request.window_label}</span>
          {request.budget_max_kobo > 0 ? (
            <span>
              Budget {formatKobo(request.budget_min_kobo)} – {formatKobo(request.budget_max_kobo)}
            </span>
          ) : null}
        </div>
      </header>

      <ol className="flex flex-col gap-3 rounded-lg border border-line bg-surface p-4">
        {[
          { label: "Request sent", done: true, at: formatDate(request.created_at) },
          { label: `${list.length || request.quote_count} quote(s) received`, done: list.length > 0 },
          { label: "You pick one", done: request.status === "booked" },
          { label: "Booking confirmed", done: request.status === "booked" },
        ].map((step, index) => (
          <li key={step.label} className="flex items-start gap-3">
            <span
              className={cn(
                "mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-full text-caption font-semibold",
                step.done ? "bg-brand text-white" : "bg-surface-muted text-ink-muted",
              )}
            >
              {step.done ? "✓" : index + 1}
            </span>
            <span className="min-w-0">
              <span className={cn("block text-body-sm", step.done ? "font-medium text-ink" : "text-ink-muted")}>
                {step.label}
              </span>
              {step.at ? <span className="block text-caption text-ink-muted">{step.at}</span> : null}
            </span>
          </li>
        ))}
      </ol>

      <section aria-labelledby="quotes-heading" className="flex flex-col gap-3">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <h2 id="quotes-heading" className="text-h2 font-semibold text-ink">
            Quotes
          </h2>
          <p className="text-caption text-ink-muted">Cheapest first, always.</p>
        </div>

        {quotes.isPending ? <Skeleton className="h-40 w-full rounded-lg" /> : null}

        {quotes.isError ? (
          <ErrorState
            title="Quotes could not load"
            description="They are still there. Retry to see them."
            onRetry={() => void quotes.refetch()}
            isRetrying={quotes.isFetching}
          />
        ) : null}

        {quotes.data && list.length === 0 ? (
          <EmptyState
            illustration="no-messages"
            title="No quotes yet"
            body="Professionals usually reply within an hour during the day. We will notify you the moment one arrives."
          />
        ) : null}

        {list.length > 0 ? (
          <>
            {/* Desktop: a real comparison table. */}
            <div className="hidden overflow-x-auto rounded-lg border border-line lg:block">
              <table className="w-full min-w-[46rem] border-collapse text-body-sm">
                <caption className="sr-only">Quotes for {request.title}</caption>
                <thead>
                  <tr className="bg-surface-muted text-left text-caption text-ink-muted">
                    <th scope="col" className="p-3 font-medium">Professional</th>
                    <th scope="col" className="p-3 font-medium">Price</th>
                    <th scope="col" className="p-3 font-medium">Materials</th>
                    <th scope="col" className="p-3 font-medium">Arrives</th>
                    <th scope="col" className="p-3 font-medium">Correction</th>
                    <th scope="col" className="p-3 font-medium">Trust</th>
                    <th scope="col" className="p-3" />
                  </tr>
                </thead>
                <tbody>
                  {list.map((quote) => (
                    <tr key={quote.quote_id} className="border-t border-line align-top">
                      <td className="p-3">
                        <span className="flex items-center gap-2">
                          <Avatar src={quote.avatar_url || null} name={quote.professional_name} size="sm" />
                          <span>
                            <Link href={`/p/${quote.professional_slug}`} className="font-medium text-ink hover:underline">
                              {quote.professional_name}
                            </Link>
                            <span className="block text-caption text-ink-muted">
                              {quote.jobs_completed} jobs · {quote.review_count} reviews
                            </span>
                          </span>
                        </span>
                      </td>
                      <td className="p-3 font-semibold tabular-nums text-ink">
                        {formatKobo(quote.amount_kobo)}
                      </td>
                      <td className="p-3 text-ink-muted">{quote.materials_included ? "Included" : "Extra"}</td>
                      <td className="p-3 text-ink-muted">{quote.arrives_within}</td>
                      <td className="p-3 text-ink-muted">{quote.correction_days} days</td>
                      <td className="p-3">
                        <IntegrityScore score={quote.integrity_score} size="sm" />
                      </td>
                      <td className="p-3 text-right">
                        <Button size="sm" onClick={() => setSelected(quote.quote_id)}>
                          Choose
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Phone: the same cards, one swipe at a time. */}
            <ul className="-mx-4 flex snap-x snap-mandatory gap-3 overflow-x-auto px-4 pb-2 lg:hidden">
              {list.map((quote) => (
                <li key={quote.quote_id} className="w-[85vw] max-w-sm shrink-0 snap-center">
                  <QuoteCard
                    quote={quote}
                    selected={quote.quote_id === selected}
                    onSelect={() => setSelected(quote.quote_id)}
                  />
                </li>
              ))}
            </ul>
          </>
        ) : null}
      </section>

      {chosen && breakdown ? (
        <Card className="flex flex-col gap-3 p-4" aria-live="polite">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-h3 font-semibold text-ink">
              {chosen.professional_name} · {formatKobo(chosen.amount_kobo)}
            </h2>
            <Badge tone="info" size="sm">
              Selected
            </Badge>
          </div>
          <ul className="flex flex-col gap-1 text-body-sm text-ink">
            {chosen.breakdown.map((line) => (
              <li key={line.label} className="flex justify-between gap-3">
                <span className="text-ink-muted">{line.label}</span>
                <span className="tabular-nums">{formatKobo(line.amount_kobo)}</span>
              </li>
            ))}
            <li className="flex justify-between gap-3">
              <span className="text-ink-muted">Service fee (5%)</span>
              <span className="tabular-nums">{formatKobo(breakdown.service_fee_kobo)}</span>
            </li>
            <li className="flex justify-between gap-3 border-t border-line pt-1 font-semibold">
              <span>Total</span>
              <span className="tabular-nums">{formatKobo(breakdown.total_kobo)}</span>
            </li>
          </ul>
          <p className="text-caption text-ink-muted">{chosen.message}</p>
          <div className="flex flex-wrap gap-2">
            <Button onClick={() => setCheckoutOpen(true)}>Accept and pay</Button>
            <Button
              variant="outline"
              onClick={() => {
                toast.info("Ask a question", {
                  description: "Messages go to the professional and stay on the record.",
                });
                router.push("/chat");
              }}
            >
              <MessageCircle aria-hidden="true" className="size-4" />
              Ask
            </Button>
            <Button
              variant="ghost"
              onClick={() =>
                decline.mutate(
                  { quoteId: chosen.quote_id, reason: "Found someone closer" },
                  {
                    onSuccess: () => {
                      toast.success("Declined", { description: "They are told politely, without a reason if you prefer." });
                      setSelected(null);
                    },
                  },
                )
              }
              isLoading={decline.isPending}
            >
              Decline
            </Button>
          </div>
        </Card>
      ) : null}

      {chosen && breakdown ? (
        <MockCheckout
          open={checkoutOpen}
          onOpenChange={setCheckoutOpen}
          title={`${chosen.professional_name} — ${request.title}`}
          subtitle={`${chosen.arrives_within} · ${chosen.correction_days}-day correction window`}
          breakdown={breakdown}
          onPay={async () => {
            const booking = await accept.mutateAsync(chosen.quote_id);
            setBookingId(booking.id);
          }}
          successTitle="Booking confirmed"
        >
        </MockCheckout>
      ) : null}

      {bookingId ? (
        <Link
          href={`/activity/bookings/${bookingId}`}
          className="text-body-sm font-semibold text-orange-600 hover:underline"
        >
          Open the booking →
        </Link>
      ) : null}
    </div>
  );
}

function QuoteCard({
  quote,
  selected,
  onSelect,
}: {
  quote: QuoteComparison;
  selected: boolean;
  onSelect: () => void;
}) {
  return (
    <Card className={cn("flex h-full flex-col gap-2 p-4", selected && "ring-2 ring-brand")}>
      <div className="flex items-center gap-2">
        <Avatar src={quote.avatar_url || null} name={quote.professional_name} size="sm" />
        <div className="min-w-0 flex-1">
          <p className="truncate text-body font-semibold text-ink">{quote.professional_name}</p>
          <RatingStars value={quote.rating} count={quote.review_count} size="sm" />
        </div>
        <IntegrityScore score={quote.integrity_score} size="sm" />
      </div>
      <p className="text-h2 font-semibold tabular-nums text-ink">{formatKobo(quote.amount_kobo)}</p>
      <ul className="flex flex-col gap-1 text-caption text-ink-muted">
        <li className="flex items-center gap-1.5">
          <BadgeCheck aria-hidden="true" className="size-3.5" />
          Materials {quote.materials_included ? "included" : "extra"}
        </li>
        <li className="flex items-center gap-1.5">
          <Clock aria-hidden="true" className="size-3.5" />
          {quote.arrives_within}
        </li>
        <li className="flex items-center gap-1.5">
          <Timer aria-hidden="true" className="size-3.5" />
          {quote.correction_days}-day correction
        </li>
      </ul>
      <p className="line-clamp-3 text-body-sm text-ink-muted">{quote.message}</p>
      <Button className="mt-auto" size="sm" onClick={onSelect} variant={selected ? "secondary" : "primary"}>
        {selected ? "Selected" : "Choose this quote"}
      </Button>
    </Card>
  );
}

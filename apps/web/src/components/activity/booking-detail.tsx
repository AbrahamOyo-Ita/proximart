"use client";

import {
  Avatar,
  Badge,
  Button,
  Card,
  EmptyState,
  ErrorState,
  RatingInput,
  Skeleton,
  Textarea,
  cn,
  toast,
} from "@proximart/ui";
import { ArrowLeft, Check, MessageCircle, Phone, ShieldCheck } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useBookingDetail, useDecideBooking, useSubmitReview } from "@/features/activity/queries";
import { formatKobo } from "@/components/detail/price-lines";

const STAGE_LABELS: Record<string, string> = {
  confirmed: "Confirmed",
  on_the_way: "On the way",
  arrived: "Arrived",
  work_started: "Work started",
  work_completed: "Work completed",
  confirmed_by_customer: "Confirmed by you",
};

const CATEGORY_QUESTIONS = [
  { key: "quality", label: "Quality of work" },
  { key: "communication", label: "Communication" },
  { key: "punctuality", label: "Punctuality" },
  { key: "value", label: "Value for money" },
] as const;

/**
 * A booking's whole life on one page: where it is now, what it costs, what the
 * customer decided, and — only once they have confirmed — the review.
 */
export function BookingDetail({ id }: { id: string }) {
  const router = useRouter();
  const detail = useBookingDetail(id);
  const decide = useDecideBooking(id);
  const submitReview = useSubmitReview();

  const [reviewOpen, setReviewOpen] = useState(false);
  const [body, setBody] = useState("");
  const [scores, setScores] = useState({ quality: 5, communication: 5, punctuality: 5, value: 5 });
  const [useAgain, setUseAgain] = useState(true);

  if (detail.isPending) {
    return (
      <div className="flex flex-col gap-3">
        <Skeleton className="h-8 w-52" />
        <Skeleton className="h-64 w-full rounded-lg" />
      </div>
    );
  }

  if (detail.isError) {
    return (
      <ErrorState
        title="We could not load this booking"
        description="Your booking is safe. This is a display problem."
        onRetry={() => void detail.refetch()}
        isRetrying={detail.isFetching}
      />
    );
  }

  if (!detail.data) {
    return (
      <EmptyState
        illustration="no-bookings"
        title="That booking is not here"
        body="It may belong to another account, or have been removed."
        action={<Button onClick={() => router.push("/activity")}>Back to activity</Button>}
      />
    );
  }

  const booking = detail.data;
  const decision = booking.decision;
  const canReview = decision === "complete" && !booking.reviewed;
  const decided = Boolean(decision);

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

      <header className="flex flex-col gap-1">
        <div className="flex flex-wrap items-center gap-2">
          <Badge tone={booking.status === "completed" ? "success" : "info"} size="sm">
            {booking.status.replace(/_/g, " ")}
          </Badge>
          <span className="text-caption text-ink-muted">{booking.reference}</span>
        </div>
        <h1 className="text-h2 font-semibold text-balance text-ink">{booking.service_name}</h1>
        <p className="text-body-sm text-ink-muted">
          {new Date(booking.scheduled_for).toLocaleString("en-NG", {
            weekday: "long",
            day: "numeric",
            month: "long",
            hour: "2-digit",
            minute: "2-digit",
          })}{" "}
          · {booking.area_label}
        </p>
      </header>

      <Card className="flex flex-wrap items-center gap-3 p-4">
        <Avatar src={booking.professional_avatar_url || null} name={booking.professional_name} size="md" />
        <div className="min-w-0 flex-1">
          <Link
            href={`/p/${booking.professional_slug}`}
            className="text-body font-semibold text-ink hover:underline"
          >
            {booking.professional_name}
          </Link>
          <p className="text-caption text-ink-muted">Your address: {booking.address}</p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" onClick={() => router.push("/chat")}>
            <MessageCircle aria-hidden="true" className="size-4" />
            Chat
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() =>
              toast.info("Calling is masked", {
                description: "Proximart connects the call without either side seeing the other's number.",
              })
            }
          >
            <Phone aria-hidden="true" className="size-4" />
            Call
          </Button>
        </div>
      </Card>

      <section aria-labelledby="timeline-heading" className="flex flex-col gap-2">
        <h2 id="timeline-heading" className="text-h3 font-semibold text-ink">
          What has happened
        </h2>
        <ol className="flex flex-col">
          {(booking.events ?? []).map((event, index) => {
            const last = index === (booking.events ?? []).length - 1;
            return (
              <li key={event.stage} className="flex gap-3">
                <span className="flex flex-col items-center">
                  <span
                    className={cn(
                      "flex size-6 items-center justify-center rounded-full text-caption",
                      event.at ? "bg-brand text-white" : "border border-line bg-surface text-ink-muted",
                    )}
                  >
                    {event.at ? <Check aria-hidden="true" className="size-3.5" /> : index + 1}
                  </span>
                  {!last ? <span className="w-px flex-1 bg-line" aria-hidden="true" /> : null}
                </span>
                <span className="min-w-0 pb-4">
                  <span
                    className={cn(
                      "block text-body-sm",
                      event.at ? "font-medium text-ink" : "text-ink-muted",
                    )}
                  >
                    {STAGE_LABELS[event.stage] ?? event.stage}
                  </span>
                  <span className="block text-caption text-ink-muted">
                    {event.at
                      ? new Date(event.at).toLocaleString("en-NG", {
                          day: "numeric",
                          month: "short",
                          hour: "2-digit",
                          minute: "2-digit",
                        })
                      : "Not yet"}
                  </span>
                  {event.note ? (
                    <span className="mt-1 block max-w-prose text-caption text-ink-muted">{event.note}</span>
                  ) : null}
                </span>
              </li>
            );
          })}
        </ol>
      </section>

      <Card className="flex flex-col gap-2 p-4">
        <div className="flex items-center justify-between">
          <h2 className="text-body font-semibold text-ink">Price</h2>
          <Badge tone={booking.payment_status === "paid" ? "success" : "info"} size="sm">
            {booking.payment_status === "paid" ? "Released to provider" : "Held by Proximart"}
          </Badge>
        </div>
        <ul className="flex flex-col gap-1 text-body-sm">
          {(booking.quote_breakdown ?? []).map((line) => (
            <li key={line.label} className="flex justify-between">
              <span className="text-ink-muted">{line.label}</span>
              <span className="tabular-nums">{formatKobo(line.amount_kobo)}</span>
            </li>
          ))}
          <li className="flex justify-between border-t border-line pt-1 font-semibold">
            <span>Total paid</span>
            <span className="tabular-nums">{formatKobo(booking.amount_kobo)}</span>
          </li>
        </ul>
        <p className="text-caption text-ink-muted">
          Money is released when you confirm the work — not when the provider says it is done.
        </p>
      </Card>

      {!decided ? (
        <section aria-labelledby="decision-heading" className="flex flex-col gap-2">
          <h2 id="decision-heading" className="text-h3 font-semibold text-ink">
            How did it go?
          </h2>
          <div className="grid gap-2 sm:grid-cols-3">
            <Button
              onClick={() =>
                decide.mutate("complete", {
                  onSuccess: () => {
                    toast.success("Work confirmed", {
                      description: "The provider is paid, and you can leave a review now.",
                    });
                    setReviewOpen(true);
                  },
                })
              }
              isLoading={decide.isPending && decide.variables === "complete"}
            >
              Complete — pay them
            </Button>
            <Button
              variant="outline"
              onClick={() =>
                decide.mutate("correction", {
                  onSuccess: () =>
                    toast.info("Asked for a correction", {
                      description: "They can come back and fix it. Money stays with Proximart.",
                    }),
                })
              }
            >
              Something needs fixing
            </Button>
            <Button
              variant="ghost"
              onClick={() => {
                decide.mutate("problem", {
                  onSuccess: () => toast.info("Case opened", { description: "Someone will read this today." }),
                });
                router.push(`/activity/disputes/new?kind=booking&id=${booking.id}`);
              }}
            >
              Report a problem
            </Button>
          </div>
          <p className="flex items-start gap-1.5 text-caption text-ink-muted">
            <ShieldCheck aria-hidden="true" className="mt-0.5 size-3.5 shrink-0 text-brand" />
            Confirming releases the money. If anything is wrong, choose a correction or a case — nothing is
            released while a case is open.
          </p>
        </section>
      ) : null}

      {decision === "correction" ? (
        <Card className="border-warning/40 bg-warning-soft p-4">
          <p className="text-body font-semibold text-ink">A correction was requested</p>
          <p className="text-body-sm text-ink-muted">
            The provider has been asked to come back. If they do not within the correction window, this
            becomes a case automatically.
          </p>
        </Card>
      ) : null}

      {decision === "complete" ? (
        <Card className="flex flex-col gap-2 p-4">
          <p className="text-body font-semibold text-ink">You confirmed this work</p>
          <p className="text-caption text-ink-muted">
            The provider has been paid{booking.reviewed ? ". Your review is published." : "."}
          </p>
          {booking.reviewed ? (
            <Badge tone="success" size="sm">
              Reviewed
            </Badge>
          ) : canReview ? (
            <Button variant="secondary" onClick={() => setReviewOpen(true)}>
              Leave a review (+40 points)
            </Button>
          ) : null}
        </Card>
      ) : null}

      {reviewOpen && canReview ? (
        <form
          className="flex flex-col gap-3 rounded-lg border border-line bg-surface p-4"
          onSubmit={(event) => {
            event.preventDefault();
            if (body.trim().length < 20) {
              toast.error("Tell people a little more", { description: "Twenty characters is the minimum." });
              return;
            }
            const average =
              (scores.quality + scores.communication + scores.punctuality + scores.value) / 4;
            submitReview.mutate(
              {
                subject_type: "professional",
                subject_id: booking.professional_id,
                booking_id: booking.id,
                rating: Math.round(average),
                categories: scores,
                body: body.trim(),
                photos: [],
                would_use_again: useAgain,
              },
              {
                onSuccess: () => {
                  toast.success("Review published", { description: "40 Proxi Points added." });
                  setReviewOpen(false);
                  void detail.refetch();
                },
                onError: () =>
                  toast.error("Could not publish the review", { description: "Your words are still here." }),
              },
            );
          }}
        >
          <h2 className="text-h3 font-semibold text-ink">Review {booking.professional_name}</h2>
          <div className="grid gap-2 sm:grid-cols-2">
            {CATEGORY_QUESTIONS.map((question) => (
              <div key={question.key} className="flex items-center justify-between gap-2">
                <span className="text-body-sm text-ink">{question.label}</span>
                <RatingInput
                  label={question.label}
                  value={scores[question.key]}
                  onChange={(value) => setScores((current) => ({ ...current, [question.key]: value }))}
                />
              </div>
            ))}
          </div>
          <Textarea
            label="What should the next person know?"
            value={body}
            onChange={(event) => setBody(event.target.value)}
            rows={4}
            maxLength={800}
            hint={`${body.trim().length}/800 · at least 20 characters`}
            required
          />
          <label className="flex items-center gap-2 text-body-sm text-ink">
            <input
              type="checkbox"
              checked={useAgain}
              onChange={(event) => setUseAgain(event.target.checked)}
              className="size-4 accent-brand"
            />
            I would use them again
          </label>
          <div className="flex gap-2">
            <Button type="submit" isLoading={submitReview.isPending}>
              Publish review
            </Button>
            <Button type="button" variant="ghost" onClick={() => setReviewOpen(false)}>
              Not now
            </Button>
          </div>
        </form>
      ) : null}

      <div className="flex flex-wrap gap-2 border-t border-line pt-4">
        <Link href="/chat" className="text-body-sm font-semibold text-orange-600 hover:underline">
          Message {booking.professional_name.split(" ")[0]}
        </Link>
        <Link
          href={`/activity/disputes/new?kind=booking&id=${booking.id}`}
          className="text-body-sm font-medium text-ink-muted hover:underline"
        >
          Report a problem
        </Link>
      </div>
    </div>
  );
}

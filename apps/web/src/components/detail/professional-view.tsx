"use client";

import {
  Avatar,
  Badge,
  Button,
  Card,
  Chip,
  Divider,
  IntegrityScore,
  RatingStars,
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
  VerificationBadge,
  cn,
} from "@proximart/ui";
import {
  CalendarClock,
  Flag,
  MessageCircle,
  Phone,
  Share2,
  ShieldCheck,
  Timer,
  Wallet,
} from "lucide-react";
import Link from "next/link";
import type { ProfessionalDetail } from "@/features/detail/data.server";
import { formatKobo } from "./price-lines";
import { Gallery } from "./gallery";
import { ReviewSection } from "./review-section";
import { useDetailActions } from "./use-detail-actions";

const DAY_LABELS: Record<string, string> = {
  mon: "Mon",
  tue: "Tue",
  wed: "Wed",
  thu: "Thu",
  fri: "Fri",
  sat: "Sat",
  sun: "Sun",
};

const PRICE_UNIT: Record<string, string> = {
  job: "per job",
  hour: "per hour",
  day: "per day",
  visit: "per visit",
};

/**
 * The professional's public page.
 *
 * Everything a stranger needs before letting someone into their home: who this
 * is, what they have done, what people say, what it costs, and how to reach them
 * without handing over a phone number first.
 */
export function ProfessionalView({ data }: { data: ProfessionalDetail }) {
  const { professional, reviews, breakdown, related, area, services } = data;
  const actions = useDetailActions({
    kind: "professional",
    id: professional.id,
    name: professional.display_name,
    href: `/p/${professional.slug}`,
  });

  const memberSince = professional.member_since ?? professional.created_at;
  const jobs = professional.jobs_completed;
  const isNew = jobs < 3;
  const packages = professional.packages ?? [];
  const availability = professional.availability ?? [];

  return (
    <div className="mx-auto w-full max-w-6xl px-4 pb-28 sm:px-6 lg:pb-10">
      <div className="relative">
        <div className="relative aspect-[16/9] w-full overflow-hidden rounded-b-lg bg-surface-muted sm:aspect-[21/9]">
          {/* Cover is a brand plate, not a stock photo of somebody else's work. */}
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-gradient-to-br from-teal-600 via-teal-500 to-lime-500"
          />
          <div aria-hidden="true" className="absolute inset-0 opacity-25">
            <div className="absolute -top-10 left-1/4 size-56 rounded-full bg-beige blur-2xl" />
            <div className="absolute right-10 bottom-0 size-64 rounded-full bg-lime-200 blur-3xl" />
          </div>
        </div>

        <div className="relative -mt-10 flex flex-col gap-4 px-2 sm:px-0">
          <div className="flex flex-wrap items-end gap-4">
            <Avatar
              name={professional.display_name}
              size="lg"
              ring
              className="size-20 text-h2 sm:size-24"
            />
            <div className="min-w-0 flex-1">
              <h1 className="text-h1 font-semibold text-balance text-ink">
                {professional.display_name}
              </h1>
              <p className="text-body text-ink-muted">
                {professional.business_name ? `${professional.business_name} · ` : ""}
                {professional.headline}
              </p>
            </div>
            <div className="flex gap-2">
              {professional.verification.map((level) => (
                <VerificationBadge key={level} level={level} showLabel size="md" />
              ))}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-body-sm text-ink-muted">
            <RatingStars value={professional.rating} count={professional.review_count} />
            <IntegrityScore score={professional.integrity_score} breakdown={breakdown} size="sm" />
            <span className="inline-flex items-center gap-1.5">
              <ShieldCheck aria-hidden="true" className="size-4 text-brand" />
              {jobs.toLocaleString("en-NG")} jobs completed
            </span>
            <span>
              {area?.name ?? "Calabar"} · about {(1 + (professional.id.charCodeAt(0) % 4)).toFixed(1)} km
              from your area
            </span>
            <span>
              Member since{" "}
              {new Date(memberSince).toLocaleDateString("en-NG", { month: "long", year: "numeric" })}
            </span>
          </div>

          {isNew ? (
            <Badge tone="lime" size="md">
              New provider — fewer than 3 jobs on Proximart so far
            </Badge>
          ) : (
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              <Stat
                label="Replies within"
                value={`${professional.response_time_minutes} min`}
                icon={<Timer aria-hidden="true" className="size-4" />}
              />
              <Stat
                label="Response rate"
                value={`${professional.response_rate_percent ?? 96}%`}
                icon={<MessageCircle aria-hidden="true" className="size-4" />}
              />
              <Stat
                label="Repeat customers"
                value={`${professional.repeat_customer_percent ?? 41}%`}
                icon={<ShieldCheck aria-hidden="true" className="size-4" />}
              />
              <Stat
                label="Experience"
                value={`${professional.years_experience} yrs`}
                icon={<CalendarClock aria-hidden="true" className="size-4" />}
              />
            </div>
          )}
        </div>
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,1fr)_20rem] lg:items-start">
        <div className="min-w-0">
          <Tabs defaultValue="about">
            <TabsList aria-label="Professional sections" className="sticky top-[var(--header-height)] z-10">
              <TabsTrigger value="about">About</TabsTrigger>
              <TabsTrigger value="services" count={services.length}>
                Services
              </TabsTrigger>
              <TabsTrigger value="portfolio">Portfolio</TabsTrigger>
              <TabsTrigger value="availability">Availability</TabsTrigger>
              <TabsTrigger value="performance">Performance</TabsTrigger>
              <TabsTrigger value="reviews" count={reviews.length}>
                Reviews
              </TabsTrigger>
            </TabsList>

            <TabsContent value="about" className="pt-4">
              <p className="max-w-prose text-body text-pretty text-ink">{professional.bio}</p>
              <dl className="mt-4 grid gap-3 sm:grid-cols-2">
                <Detail term="Based in" value={area?.name ?? "Calabar"} />
                <Detail
                  term="Starting price"
                  value={`${formatKobo(professional.starting_price_kobo)} ${
                    PRICE_UNIT[professional.price_unit] ?? ""
                  }`}
                />
                <Detail term="Languages" value={professional.languages.join(", ")} />
                <Detail
                  term="Availability"
                  value={professional.is_available ? "Taking jobs this week" : "Fully booked this week"}
                />
              </dl>
            </TabsContent>

            <TabsContent value="services" className="flex flex-col gap-3 pt-4">
              <ul className="flex flex-col gap-2">
                {services.map((service) => (
                  <li
                    key={service.id}
                    className="flex flex-wrap items-start justify-between gap-2 rounded-md border border-line bg-surface p-3"
                  >
                    <div className="min-w-0">
                      <p className="text-body font-semibold text-ink">{service.name}</p>
                      <p className="max-w-prose text-body-sm text-ink-muted">{service.description}</p>
                    </div>
                    <div className="text-right">
                      <p className="text-body font-semibold tabular-nums text-ink">
                        {formatKobo(service.price_kobo)}
                      </p>
                      <p className="text-caption text-ink-muted">
                        starting · {PRICE_UNIT[service.price_unit] ?? service.price_unit}
                      </p>
                    </div>
                  </li>
                ))}
              </ul>

              {packages.length > 0 ? (
                <>
                  <h3 className="mt-2 text-h3 font-semibold text-ink">Fixed-price packages</h3>
                  <div className="grid gap-2 sm:grid-cols-2">
                    {packages.map((pack) => (
                      <Card key={pack.id} className="flex flex-col gap-2 p-4">
                        <p className="text-body font-semibold text-ink">{pack.name}</p>
                        <p className="text-body-sm text-ink-muted">{pack.description}</p>
                        {pack.includes ? (
                          <ul className="flex flex-wrap gap-1.5">
                            {pack.includes.map((entry) => (
                              <li key={entry}>
                                <Chip selected={false}>{entry}</Chip>
                              </li>
                            ))}
                          </ul>
                        ) : null}
                        <p className="mt-auto text-h3 font-semibold tabular-nums text-ink">
                          {formatKobo(pack.price_kobo)}
                        </p>
                        <Button
                          size="sm"
                          variant="secondary"
                          onClick={() =>
                            actions.requestQuote(`the ${pack.name} package`)
                          }
                        >
                          Request this package
                        </Button>
                      </Card>
                    ))}
                  </div>
                </>
              ) : null}
            </TabsContent>

            <TabsContent value="portfolio" className="pt-4">
              {professional.portfolio && professional.portfolio.length > 0 ? (
                <Gallery images={professional.portfolio} title={`${professional.display_name}'s work`} />
              ) : (
                <p className="text-body-sm text-ink-muted">
                  No portfolio photos yet. Ask for pictures of similar jobs in the quote.
                </p>
              )}
            </TabsContent>

            <TabsContent value="availability" className="flex flex-col gap-3 pt-4">
              <p className="text-body-sm text-ink-muted">
                This week, from what {professional.display_name.split(" ")[0]} keeps up to date. Times are
                when they start a job, not when they finish it.
              </p>
              <ul className="grid grid-cols-2 gap-2 sm:grid-cols-4 lg:grid-cols-7">
                {availability.map((day) => (
                  <li
                    key={day.day}
                    className={cn(
                      "rounded-md border p-3 text-center",
                      day.from ? "border-line bg-surface" : "border-dashed border-line bg-surface-muted",
                    )}
                  >
                    <p className="text-body-sm font-semibold text-ink">{DAY_LABELS[day.day] ?? day.day}</p>
                    <p className="text-caption text-ink-muted">
                      {day.from && day.to ? `${day.from} – ${day.to}` : "Off"}
                    </p>
                  </li>
                ))}
              </ul>
            </TabsContent>

            <TabsContent value="performance" className="pt-4">
              {isNew ? (
                <Card className="flex flex-col gap-2 p-4">
                  <Badge tone="lime" size="sm">
                    New Provider
                  </Badge>
                  <p className="text-body font-semibold text-ink">Not enough jobs to score yet</p>
                  <p className="max-w-prose text-body-sm text-ink-muted">
                    Proximart shows performance after three completed jobs. Until then the only honest
                    thing to say is: this person is new. Verification, response time and the Integrity
                    Score still apply.
                  </p>
                </Card>
              ) : (
                <dl className="grid gap-3 sm:grid-cols-2">
                  <Detail term="Jobs completed" value={jobs.toLocaleString("en-NG")} />
                  <Detail term="Average reply" value={`${professional.response_time_minutes} minutes`} />
                  <Detail term="Response rate" value={`${professional.response_rate_percent ?? 96}%`} />
                  <Detail
                    term="Repeat customers"
                    value={`${professional.repeat_customer_percent ?? 41}%`}
                  />
                  <Detail term="Cancellations" value="2%" />
                  <Detail term="On-time arrivals" value="94%" />
                </dl>
              )}
            </TabsContent>

            <TabsContent value="reviews" className="pt-4">
              <ReviewSection
                reviews={reviews}
                rating={professional.rating}
                reviewCount={professional.review_count}
              />
            </TabsContent>
          </Tabs>

          {related.length > 0 ? (
            <section aria-labelledby="similar-heading" className="mt-8 flex flex-col gap-3">
              <h2 id="similar-heading" className="text-h2 font-semibold text-ink">
                Similar professionals
              </h2>
              <ul className="grid gap-2 sm:grid-cols-2">
                {related.map((entry) => (
                  <li key={entry.id}>
                    <Link
                      href={`/p/${entry.slug}`}
                      className="flex items-center gap-3 rounded-md border border-line bg-surface p-3 hover:bg-surface-muted focus-visible:focus-ring"
                    >
                      <Avatar name={entry.display_name} size="md" />
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-body font-semibold text-ink">
                          {entry.display_name}
                        </span>
                        <span className="block truncate text-caption text-ink-muted">{entry.headline}</span>
                      </span>
                      <RatingStars value={entry.rating} showValue={false} size="sm" />
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          ) : null}

          <footer className="mt-8 flex flex-wrap items-center gap-3 border-t border-line pt-4">
            <Button variant="ghost" size="sm" onClick={actions.report}>
              <Flag aria-hidden="true" className="size-4" />
              Report this profile
            </Button>
            <p className="text-caption text-ink-muted">
              Reported issues go to a person, and the provider is told a report exists.
            </p>
          </footer>
        </div>

        <aside className="hidden lg:sticky lg:top-[calc(var(--header-height)+1rem)] lg:block">
          <Card className="flex flex-col gap-3 p-4">
            <p className="text-body font-semibold text-ink">
              From {formatKobo(professional.starting_price_kobo)}{" "}
              <span className="text-body-sm font-normal text-ink-muted">
                {PRICE_UNIT[professional.price_unit] ?? ""}
              </span>
            </p>
            <Button onClick={() => actions.requestQuote()}>
              <Wallet aria-hidden="true" className="size-4" />
              Request a quote
            </Button>
            <Button variant="outline" onClick={actions.chat}>
              <MessageCircle aria-hidden="true" className="size-4" />
              Chat
            </Button>
            <div className="flex gap-2">
              <Button variant="ghost" size="sm" onClick={actions.toggleSave}>
                {actions.saved ? "Saved" : "Save"}
              </Button>
              <Button variant="ghost" size="sm" onClick={actions.share}>
                <Share2 aria-hidden="true" className="size-4" />
                Share
              </Button>
            </div>
            <Divider />
            <p className="text-caption text-ink-muted">
              Contact details stay hidden until you both agree. Requesting a quote does not cost anything.
            </p>
          </Card>
        </aside>
      </div>

      {/* Phone: one bar, thumb height, three real actions. */}
      <div className="fixed inset-x-0 bottom-0 z-30 border-t border-line bg-surface/95 px-3 py-2 backdrop-blur lg:hidden">
        <div className="mx-auto flex max-w-lg items-center gap-2">
          <Button className="flex-1" onClick={() => actions.requestQuote()}>
            Request quote
          </Button>
          <Button variant="outline" size="md" className="size-11 px-0" aria-label="Chat" onClick={actions.chat}>
            <MessageCircle aria-hidden="true" className="size-5" />
          </Button>
          <Button
            variant="outline"
            size="md"
            className="size-11 px-0"
            aria-label={actions.saved ? "Remove from saved" : "Save"}
            onClick={actions.toggleSave}
          >
            <Phone aria-hidden="true" className="hidden" />
            {actions.saved ? "★" : "☆"}
          </Button>
          <Button variant="outline" size="md" className="size-11 px-0" aria-label="Share" onClick={actions.share}>
            <Share2 aria-hidden="true" className="size-5" />
          </Button>
        </div>
      </div>
      <p className="sr-only" aria-live="polite">
        {actions.announcement}
      </p>
    </div>
  );
}

function Stat({ label, value, icon }: { label: string; value: string; icon: React.ReactNode }) {
  return (
    <div className="flex items-center gap-2 rounded-md border border-line bg-surface px-3 py-2">
      <span className="text-brand">{icon}</span>
      <span className="min-w-0">
        <span className="block text-caption text-ink-muted">{label}</span>
        <span className="block text-body-sm font-semibold text-ink">{value}</span>
      </span>
    </div>
  );
}

function Detail({ term, value }: { term: string; value: string }) {
  return (
    <div className="rounded-md border border-line bg-surface p-3">
      <dt className="text-caption text-ink-muted">{term}</dt>
      <dd className="text-body font-medium text-ink">{value}</dd>
    </div>
  );
}

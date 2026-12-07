"use client";

import {
  Badge,
  Button,
  IntegrityScore,
  ProfessionalCard,
  VerificationBadge,
  cn,
  initialsFrom,
} from "@proximart/ui";
import { PROFESSIONAL_CATEGORY_LABELS } from "@proximart/shared";
import {
  ArrowLeft,
  BadgeCheck,
  Check,
  Clock3,
  Flag,
  Heart,
  Lock,
  MapPin,
  MessageCircle,
  Share2,
  Star,
  Wallet,
} from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import type { ProfessionalDetail } from "@/features/detail/data.server";
import { buildDemoHref } from "@/lib/routes";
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

const SECTIONS = [
  { id: "about", label: "About" },
  { id: "services", label: "Services" },
  { id: "work", label: "Work" },
  { id: "availability", label: "Availability" },
  { id: "reviews", label: "Reviews" },
] as const;

/**
 * The professional's public page.
 *
 * Everything a stranger needs before letting someone into their home, in the
 * order they ask for it: who this is and what we checked, how they have done,
 * what they charge, what their work looks like, when they are free and what
 * people say. One booking card follows you down the page; on a phone it is a
 * bar at the bottom. Every number shown comes from the record — nothing is
 * estimated for decoration.
 */
export function ProfessionalView({ data }: { data: ProfessionalDetail }) {
  const { professional, reviews, breakdown, related, area, services } = data;
  const actions = useDetailActions({
    kind: "professional",
    id: professional.id,
    name: professional.display_name,
    href: `/p/${professional.slug}`,
  });

  const firstName = professional.display_name.split(" ")[0] ?? professional.display_name;
  const memberSince = professional.member_since ?? professional.created_at;
  const jobs = professional.jobs_completed;
  const isNew = jobs < 3;
  const packages = professional.packages ?? [];
  const availability = professional.availability ?? [];
  const unit = PRICE_UNIT[professional.price_unit] ?? "";
  const category = PROFESSIONAL_CATEGORY_LABELS[professional.category];

  return (
    <div className="bg-surface">
      <div className="mx-auto w-full max-w-6xl px-4 pt-4 pb-28 sm:px-6 sm:pt-6 lg:pb-20">
        <Link
          href="/?tab=services#services"
          className="inline-flex h-11 items-center gap-1.5 rounded-full pr-3 text-body-sm font-medium text-ink-muted transition-colors hover:text-ink focus-visible:focus-ring focus-visible:outline-none"
        >
          <ArrowLeft aria-hidden="true" className="size-4" strokeWidth={1.75} />
          All professionals
        </Link>

        <div className="mt-2 grid gap-10 lg:grid-cols-[minmax(0,1fr)_22rem] lg:gap-12">
          <div className="min-w-0">
            {/* Identity */}
            <header className="flex flex-col gap-6 sm:flex-row sm:items-start">
              <Portrait
                src={professional.avatar_url}
                name={professional.display_name}
                available={professional.is_available}
              />
              <div className="flex min-w-0 flex-1 flex-col gap-3">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded-full bg-surface-muted px-3 py-1 text-caption font-medium text-ink">
                    {category}
                  </span>
                  {isNew ? (
                    <Badge tone="lime" size="sm">
                      New provider
                    </Badge>
                  ) : null}
                </div>
                <h1 className="text-[clamp(2rem,1.5rem+1.8vw,2.75rem)] leading-[1.05] font-medium tracking-[-0.035em] text-balance text-ink">
                  {professional.display_name}
                </h1>
                <p className="max-w-[56ch] text-body-lg text-pretty text-ink-muted">
                  {professional.business_name ? (
                    <span className="font-medium text-ink">{professional.business_name} · </span>
                  ) : null}
                  {professional.headline}
                </p>
                <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-body-sm text-ink-muted">
                  <span className="inline-flex items-center gap-1.5">
                    <MapPin aria-hidden="true" className="size-4" strokeWidth={1.75} />
                    {area?.name ?? "Calabar"}
                  </span>
                  <span>
                    On Proximart since{" "}
                    {new Date(memberSince).toLocaleDateString("en-NG", { month: "long", year: "numeric" })}
                  </span>
                  <span>{professional.languages.join(", ")}</span>
                </div>
                {professional.verification.length > 0 ? (
                  <ul aria-label="What Proximart checked" className="flex flex-wrap gap-2 pt-1">
                    {professional.verification.map((level) => (
                      <li key={level}>
                        <VerificationBadge level={level} showLabel size="md" />
                      </li>
                    ))}
                  </ul>
                ) : null}
              </div>
            </header>

            {/* Track record */}
            <dl className="mt-8 grid grid-cols-2 overflow-hidden rounded-2xl ring-1 ring-line sm:grid-cols-4">
              <Stat term="Rating">
                <span className="inline-flex items-center gap-1.5">
                  <Star aria-hidden="true" className="size-5 fill-ink text-ink" strokeWidth={0} />
                  {professional.rating.toFixed(1)}
                </span>
                <span className="text-caption font-normal text-ink-muted">
                  {professional.review_count} reviews
                </span>
              </Stat>
              <Stat term="Jobs done">
                {jobs.toLocaleString("en-NG")}
                <span className="text-caption font-normal text-ink-muted">on Proximart</span>
              </Stat>
              <Stat term="Integrity Score">
                <IntegrityScore score={professional.integrity_score} breakdown={breakdown} size="sm" />
              </Stat>
              <Stat term="Replies within">
                {professional.response_time_minutes} min
                <span className="text-caption font-normal text-ink-muted">on average</span>
              </Stat>
            </dl>

            {isNew ? (
              <p className="mt-4 rounded-2xl bg-lime-50 px-4 py-3 text-body-sm text-pretty text-ink">
                <strong className="font-semibold">New on Proximart.</strong> Fewer than three jobs so far,
                so there is not enough to score performance yet. Verification and the Integrity Score
                still apply.
              </p>
            ) : null}

            {/* Section nav */}
            <nav
              aria-label="On this page"
              className="sticky top-[var(--header-height)] z-20 -mx-4 mt-10 border-b border-line bg-surface/90 px-4 backdrop-blur-xl sm:-mx-6 sm:px-6"
            >
              <ul className="no-scrollbar flex gap-6 overflow-x-auto">
                {SECTIONS.map((section) => (
                  <li key={section.id}>
                    <a
                      href={`#${section.id}`}
                      className="inline-flex h-12 items-center text-body-sm font-medium whitespace-nowrap text-ink-muted transition-colors hover:text-ink focus-visible:focus-ring focus-visible:outline-none"
                    >
                      {section.label}
                      {section.id === "reviews" ? (
                        <span className="ml-1.5 text-caption text-ink-muted tabular">{reviews.length}</span>
                      ) : null}
                    </a>
                  </li>
                ))}
              </ul>
            </nav>

            <Section id="about" title={`About ${firstName}`}>
              <p className="max-w-prose text-body text-pretty text-ink">{professional.bio}</p>
              <dl className="mt-6 grid gap-x-8 sm:grid-cols-2">
                <Detail term="Based in" value={area?.name ?? "Calabar"} />
                <Detail term="Experience" value={`${professional.years_experience} years`} />
                <Detail term="Starting price" value={`${formatKobo(professional.starting_price_kobo)} ${unit}`} />
                <Detail
                  term="This week"
                  value={professional.is_available ? "Taking jobs" : "Fully booked"}
                />
                {professional.response_rate_percent !== undefined ? (
                  <Detail term="Response rate" value={`${professional.response_rate_percent}%`} />
                ) : null}
                {professional.repeat_customer_percent !== undefined ? (
                  <Detail term="Repeat customers" value={`${professional.repeat_customer_percent}%`} />
                ) : null}
              </dl>
            </Section>

            <Section id="services" title="Services and prices">
              <ul className="divide-y divide-line border-y border-line">
                {services.map((service) => (
                  <li key={service.id} className="flex flex-wrap items-start justify-between gap-x-6 gap-y-1 py-4">
                    <div className="min-w-0 flex-1">
                      <p className="text-body font-semibold text-ink">{service.name}</p>
                      <p className="max-w-prose text-body-sm text-pretty text-ink-muted">{service.description}</p>
                    </div>
                    <p className="text-right">
                      <span className="block text-body font-semibold text-ink tabular">
                        {formatKobo(service.price_kobo)}
                      </span>
                      <span className="text-caption text-ink-muted">
                        from · {PRICE_UNIT[service.price_unit] ?? service.price_unit}
                      </span>
                    </p>
                  </li>
                ))}
              </ul>

              {packages.length > 0 ? (
                <>
                  <h3 className="mt-8 text-title text-ink">Fixed-price packages</h3>
                  <div className="mt-3 grid gap-4 sm:grid-cols-2">
                    {packages.map((pack, packIndex) => (
                      <article
                        key={pack.id}
                        className={cn(
                          "flex flex-col gap-4 rounded-2xl p-5 ring-1",
                          packIndex === 0 ? "bg-surface ring-line" : "bg-surface-muted ring-transparent",
                        )}
                      >
                        <div className="flex flex-col gap-1">
                          <p className="text-body font-semibold text-ink">{pack.name}</p>
                          <p className="text-body-sm text-pretty text-ink-muted">{pack.description}</p>
                        </div>
                        <p className="text-h3 text-ink tabular">{formatKobo(pack.price_kobo)}</p>
                        {pack.includes ? (
                          <ul className="flex flex-col gap-1.5">
                            {pack.includes.map((entry) => (
                              <li key={entry} className="flex items-center gap-2 text-body-sm text-ink">
                                <Check aria-hidden="true" className="size-4 text-brand" strokeWidth={2} />
                                {entry}
                              </li>
                            ))}
                          </ul>
                        ) : null}
                        <Button
                          size="sm"
                          variant={packIndex === 0 ? "primary" : "outline"}
                          className="mt-auto"
                          onClick={() => actions.requestQuote(`the ${pack.name} package`)}
                        >
                          Request this package
                        </Button>
                      </article>
                    ))}
                  </div>
                </>
              ) : null}
            </Section>

            <Section id="work" title="Recent work">
              {professional.portfolio && professional.portfolio.length > 0 ? (
                <Gallery images={professional.portfolio} title={`${professional.display_name}'s work`} />
              ) : (
                <p className="text-body-sm text-ink-muted">
                  No pictures of past work yet. Ask for pictures of similar jobs in your quote request.
                </p>
              )}
            </Section>

            <Section
              id="availability"
              title="This week"
              description={`From what ${firstName} keeps up to date. Times are when a job can start.`}
            >
              <ul className="grid grid-cols-4 gap-2 sm:grid-cols-7">
                {availability.map((day) => (
                  <li
                    key={day.day}
                    className={cn(
                      "flex flex-col items-center gap-1 rounded-2xl px-2 py-3 text-center",
                      day.from ? "bg-surface ring-1 ring-line" : "bg-surface-muted",
                    )}
                  >
                    <span className="text-caption font-medium text-ink-muted">{DAY_LABELS[day.day] ?? day.day}</span>
                    <span className={cn("text-body-sm font-semibold", day.from ? "text-ink" : "text-ink-muted")}>
                      {day.from ?? "Off"}
                    </span>
                    {day.to ? <span className="text-caption text-ink-muted">to {day.to}</span> : null}
                  </li>
                ))}
              </ul>
            </Section>

            <Section id="reviews" title="What people say">
              <ReviewSection
                reviews={reviews}
                rating={professional.rating}
                reviewCount={professional.review_count}
                heading="Reviews"
              />
            </Section>

            {related.length > 0 ? (
              <section aria-labelledby="similar-heading" className="mt-14 border-t border-line pt-10">
                <h2 id="similar-heading" className="text-h2 font-medium text-ink">
                  Similar professionals
                </h2>
                <ul className="mt-5 grid gap-4 sm:grid-cols-2">
                  {related.slice(0, 4).map((entry) => (
                    <li key={entry.id} className="min-w-0">
                      <ProfessionalCard professional={entry} href={buildDemoHref("professionals", entry.slug)} />
                    </li>
                  ))}
                </ul>
              </section>
            ) : null}

            <footer className="mt-12 flex flex-wrap items-center gap-3 border-t border-line pt-5">
              <Button variant="ghost" size="sm" onClick={actions.report}>
                <Flag aria-hidden="true" className="size-4" />
                Report this profile
              </Button>
              <p className="text-caption text-ink-muted">
                Reports go to a person, and the provider is told a report exists.
              </p>
            </footer>
          </div>

          {/* Booking card */}
          <aside className="hidden lg:block">
            <div className="sticky top-[calc(var(--header-height)+1.5rem)] flex flex-col gap-5 rounded-3xl bg-surface p-6 shadow-lg ring-1 ring-line">
              <div className="flex flex-col gap-1">
                <p className="text-caption text-ink-muted">Starting from</p>
                <p className="text-ink">
                  <span className="text-h2 font-medium tabular">{formatKobo(professional.starting_price_kobo)}</span>{" "}
                  <span className="text-body-sm text-ink-muted">{unit}</span>
                </p>
              </div>

              <ul className="flex flex-col gap-3 border-y border-line py-4 text-body-sm text-ink">
                <Assurance icon={Clock3}>Usually replies within {professional.response_time_minutes} minutes</Assurance>
                <Assurance icon={Wallet}>A quote is free and commits you to nothing</Assurance>
                <Assurance icon={Lock}>Paid through Proximart, held until the job is done</Assurance>
              </ul>

              <div className="flex flex-col gap-2">
                <button
                  type="button"
                  onClick={() => actions.requestQuote()}
                  className="inline-flex h-12 items-center justify-center gap-2 rounded-full bg-ink px-5 text-body font-medium text-surface transition-colors hover:bg-brand focus-visible:focus-ring focus-visible:outline-none"
                >
                  Request a quote
                </button>
                <Button variant="outline" onClick={actions.chat}>
                  <MessageCircle aria-hidden="true" className="size-4" />
                  Message {firstName}
                </Button>
              </div>

              <div className="flex items-center justify-center gap-2">
                <Button variant="ghost" size="sm" onClick={actions.toggleSave} aria-pressed={actions.saved}>
                  <Heart aria-hidden="true" className={cn("size-4", actions.saved && "fill-danger text-danger")} />
                  {actions.saved ? "Saved" : "Save"}
                </Button>
                <Button variant="ghost" size="sm" onClick={actions.share}>
                  <Share2 aria-hidden="true" className="size-4" />
                  Share
                </Button>
              </div>

              <p className="flex items-start gap-2 text-caption text-pretty text-ink-muted">
                <BadgeCheck aria-hidden="true" className="mt-px size-4 shrink-0 text-brand" strokeWidth={1.75} />
                Phone numbers stay hidden until you both agree to share them.
              </p>
            </div>
          </aside>
        </div>
      </div>

      {/* Phone: one bar, thumb height, real actions only. */}
      <div className="fixed inset-x-0 bottom-0 z-30 border-t border-line bg-surface/95 px-3 py-2.5 backdrop-blur-xl pm-safe-bottom lg:hidden">
        <div className="mx-auto flex max-w-lg items-center gap-2">
          <div className="min-w-0 flex-1">
            <p className="truncate text-caption text-ink-muted">From</p>
            <p className="truncate text-body font-semibold text-ink tabular">
              {formatKobo(professional.starting_price_kobo)}
            </p>
          </div>
          <IconAction label="Message" onClick={actions.chat}>
            <MessageCircle aria-hidden="true" className="size-5" strokeWidth={1.75} />
          </IconAction>
          <IconAction
            label={actions.saved ? "Remove from saved" : "Save"}
            onClick={actions.toggleSave}
            pressed={actions.saved}
          >
            <Heart
              aria-hidden="true"
              className={cn("size-5", actions.saved && "fill-danger text-danger")}
              strokeWidth={1.75}
            />
          </IconAction>
          <button
            type="button"
            onClick={() => actions.requestQuote()}
            className="inline-flex h-12 items-center rounded-full bg-ink px-5 text-body-sm font-medium text-surface focus-visible:focus-ring focus-visible:outline-none"
          >
            Request quote
          </button>
        </div>
      </div>
      <p className="sr-only" aria-live="polite">
        {actions.announcement}
      </p>
    </div>
  );
}

function Portrait({ src, name, available }: { src: string; name: string; available: boolean }) {
  const [failed, setFailed] = useState(false);
  return (
    <div className="relative w-fit shrink-0">
      <div className="size-32 overflow-hidden rounded-3xl bg-teal-50 ring-1 ring-line sm:size-40">
        {src && !failed ? (
          // eslint-disable-next-line @next/next/no-img-element -- local SVG, see AGENTS.md § Images
          <img src={src} alt="" onError={() => setFailed(true)} className="size-full object-cover" />
        ) : (
          <span aria-hidden="true" className="flex size-full items-center justify-center text-h1 font-semibold text-brand">
            {initialsFrom(name)}
          </span>
        )}
      </div>
      <span className="absolute -bottom-2 left-1/2 inline-flex -translate-x-1/2 items-center gap-1.5 rounded-full bg-surface px-2.5 py-1 text-caption font-medium whitespace-nowrap text-ink shadow-md ring-1 ring-line">
        <span
          aria-hidden="true"
          className={cn("size-1.5 rounded-full", available ? "bg-lime-500" : "bg-line-strong")}
        />
        {available ? "Available" : "Booked this week"}
      </span>
    </div>
  );
}

function Stat({ term, children }: { term: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-1.5 border-line p-4 [&:nth-child(n+3)]:border-t sm:p-5 sm:[&:nth-child(n+2)]:border-l sm:[&:nth-child(n+3)]:border-t-0 [&:nth-child(2n)]:border-l">
      <dt className="text-caption text-ink-muted">{term}</dt>
      <dd className="flex flex-col gap-0.5 text-title font-semibold text-ink tabular">{children}</dd>
    </div>
  );
}

function Section({
  id,
  title,
  description,
  children,
}: {
  id: string;
  title: string;
  description?: string;
  children: React.ReactNode;
}) {
  return (
    <section id={id} aria-labelledby={`${id}-heading`} className="scroll-mt-[calc(var(--header-height)+4rem)] pt-10">
      <div className="mb-5 flex flex-col gap-1">
        <h2 id={`${id}-heading`} className="text-h3 font-medium text-ink">
          {title}
        </h2>
        {description ? <p className="text-body-sm text-ink-muted">{description}</p> : null}
      </div>
      {children}
    </section>
  );
}

function Detail({ term, value }: { term: string; value: string }) {
  return (
    <div className="flex items-baseline justify-between gap-4 border-b border-line py-3">
      <dt className="text-body-sm text-ink-muted">{term}</dt>
      <dd className="text-body-sm font-medium text-ink">{value}</dd>
    </div>
  );
}

function Assurance({ icon: Icon, children }: { icon: typeof Clock3; children: React.ReactNode }) {
  return (
    <li className="flex items-start gap-3">
      <Icon aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-brand" strokeWidth={1.75} />
      <span className="text-pretty">{children}</span>
    </li>
  );
}

function IconAction({
  label,
  onClick,
  pressed,
  children,
}: {
  label: string;
  onClick: () => void;
  pressed?: boolean;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      aria-pressed={pressed}
      onClick={onClick}
      className="flex size-12 shrink-0 items-center justify-center rounded-full text-ink ring-1 ring-line-strong/40 transition-colors hover:ring-ink focus-visible:focus-ring focus-visible:outline-none"
    >
      {children}
    </button>
  );
}

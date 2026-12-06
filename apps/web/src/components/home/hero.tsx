import { ArrowRight, BadgeCheck, ShieldCheck, Star } from "lucide-react";
import Link from "next/link";

/**
 * Hero. One idea: everything you need is already in your neighbourhood, and
 * Proximart is how you check it is safe. The display face (Bricolage 700) is
 * used here and only here; the lime and orange words are the two accent colours
 * doing exactly the jobs they are allowed to do.
 *
 * Server component: no hooks, no client JS. The glow behind the image is a
 * single radial gradient, token-driven.
 */
export function Hero() {
  return (
    <section className="pm-container relative pt-6 pb-4 md:pt-12 md:pb-10">
      <div className="grid items-center gap-8 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,0.95fr)] lg:gap-12">
        <div className="flex flex-col gap-5">
          <p className="inline-flex w-fit items-center gap-2 rounded-full border border-line bg-surface px-3 py-1.5 text-caption font-medium text-ink-muted">
            <span className="size-1.5 rounded-full bg-lime-500" aria-hidden="true" />
            Calabar · Uyo · Cross River &amp; Akwa Ibom
          </p>

          <h1 className="font-display text-display text-balance text-ink">
            Your city, <span className="text-brand">verified</span>.{" "}
            <span className="text-accent">Delivered</span> to your door.
          </h1>

          <p className="max-w-xl text-body-lg text-pretty text-ink-muted">
            Book an electrician who actually shows up. Buy perfume from a store you can see. Rent a
            camera, book a hall, pay light bill — everything in one account, with an Integrity Score
            behind every seller and a Resolution Centre if anything goes wrong.
          </p>

          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
            <Link
              href="/explore?tab=professionals"
              className="inline-flex h-14 items-center justify-center gap-2 rounded-md bg-brand px-6 text-body-lg font-medium text-white shadow-sm hover:bg-teal-500 focus-visible:focus-ring-inverse focus-visible:outline-none active:bg-brand-pressed"
            >
              Book a professional
              <ArrowRight aria-hidden="true" className="size-5" strokeWidth={1.75} />
            </Link>
            <Link
              href="/explore?tab=stores"
              className="inline-flex h-14 items-center justify-center gap-2 rounded-md border border-line-strong bg-surface px-6 text-body-lg font-medium text-ink hover:bg-surface-muted focus-visible:focus-ring focus-visible:outline-none"
            >
              Shop local stores
            </Link>
          </div>

          <dl className="mt-2 flex flex-wrap items-center gap-x-6 gap-y-3">
            <div className="flex items-center gap-2">
              <BadgeCheck aria-hidden="true" className="size-5 text-brand" strokeWidth={1.75} />
              <div className="flex flex-col">
                <dt className="text-body-sm font-medium text-ink">Verified badges</dt>
                <dd className="text-caption text-ink-muted">Phone, ID, business, field</dd>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <ShieldCheck aria-hidden="true" className="size-5 text-brand" strokeWidth={1.75} />
              <div className="flex flex-col">
                <dt className="text-body-sm font-medium text-ink">Resolution Centre</dt>
                <dd className="text-caption text-ink-muted">Disputes handled in-app</dd>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <Star
                aria-hidden="true"
                className="size-5 fill-lime-500 text-lime-600"
                strokeWidth={1.75}
              />
              <div className="flex flex-col">
                <dt className="text-body-sm font-medium text-ink">Reviews you can trust</dt>
                <dd className="text-caption text-ink-muted">Only after a real transaction</dd>
              </div>
            </div>
          </dl>
        </div>

        <div className="relative">
          <div
            aria-hidden="true"
            className="pm-hero-glow absolute -inset-6 rounded-xl md:-inset-10"
          />
          <div className="relative overflow-hidden rounded-xl border border-line bg-beige shadow-md">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/images/hero-market.svg"
              alt="Illustration of a Calabar street market with a vendor, a professional with tools and a delivery rider"
              width={880}
              height={720}
              className="h-auto w-full"
              fetchPriority="high"
            />
          </div>
          <div className="absolute right-3 bottom-3 hidden rounded-lg border border-line bg-surface p-3 shadow-md sm:block">
            <p className="text-caption text-ink-muted">Bookings completed this month</p>
            <p className="text-title font-semibold text-ink tabular">1,284</p>
            <p className="text-caption text-success-ink">92% arrived on time</p>
          </div>
        </div>
      </div>
    </section>
  );
}

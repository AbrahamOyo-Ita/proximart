"use client";

import { useReducedMotion } from "@proximart/ui";
import { AnimatePresence, motion } from "motion/react";
import { ChevronRight, MapPin, Search, ShieldCheck } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { Reveal } from "../section-header";

/* A dotted silhouette of the Cross River / Akwa Ibom coast, built once. */
const DOTS: { x: number; y: number }[] = (() => {
  const blobs = [
    { cx: 120, cy: 70, rx: 95, ry: 52 },
    { cx: 230, cy: 92, rx: 80, ry: 46 },
    { cx: 300, cy: 60, rx: 60, ry: 40 },
    { cx: 70, cy: 118, rx: 50, ry: 26 },
  ];
  const dots: { x: number; y: number }[] = [];
  for (let y = 8; y < 150; y += 9) {
    for (let x = 8; x < 380; x += 9) {
      const inside = blobs.some((b) => ((x - b.cx) / b.rx) ** 2 + ((y - b.cy) / b.ry) ** 2 <= 1);
      // A ragged coastline: drop a few dots near the bottom edge.
      if (inside && !(y > 120 && (x * 7 + y * 3) % 5 === 0)) dots.push({ x, y });
    }
  }
  return dots;
})();

const SEARCH_WORDS = ["Plumber", "Ring light", "Short let", "Tailor", "iPhone 12"] as const;

/**
 * Why Proximart: one large claim, the reasoning under it, and three cards
 * that show the mechanism rather than describe it.
 */
export function WhySection() {
  return (
    <section id="about" aria-labelledby="why-heading" className="scroll-mt-24 bg-surface">
      <div className="pm-container pm-section grid gap-10 lg:grid-cols-[minmax(0,0.95fr)_minmax(0,1.15fr)] lg:gap-16">
        <Reveal className="flex flex-col justify-between gap-8">
          <div className="flex flex-col gap-4">
            <p className="text-body-sm font-medium text-orange-700">– Why people choose us</p>
            <h2
              id="why-heading"
              className="max-w-[16ch] text-[clamp(2rem,1.4rem+2vw,2.875rem)] leading-[1.08] font-medium tracking-[-0.035em] text-balance text-ink"
            >
              Discover the value behind booking someone you can trust
            </h2>
          </div>

          <div className="flex flex-col items-start gap-6">
            <p className="max-w-[44ch] text-body text-pretty text-ink-muted">
              We do the checking before anyone knocks on your gate: identity, address and references
              first, then a score that moves with how people actually behave — and your money held
              until the job is done.
            </p>
            <Link
              href="/#services"
              className="group inline-flex h-12 items-center gap-1.5 rounded-full bg-ink pr-4 pl-6 text-body-sm font-medium text-surface shadow-md transition-colors hover:bg-brand focus-visible:focus-ring focus-visible:outline-none"
            >
              Find the best near you
              <ChevronRight
                aria-hidden="true"
                className="size-4 transition-transform group-hover:translate-x-0.5 motion-reduce:transform-none"
                strokeWidth={2}
              />
            </Link>
          </div>
        </Reveal>

        <div className="grid gap-4 sm:grid-cols-2">
          <Reveal index={0}>
            <article className="flex h-full min-h-[236px] flex-col gap-6 rounded-3xl bg-surface-muted p-6">
              <SearchTicker />
              <div className="mt-auto flex flex-col gap-1.5">
                <h3 className="text-title text-ink">Smart matching</h3>
                <p className="text-body-sm text-pretty text-ink-muted">
                  Ranked by rating and Integrity Score — never by who paid to be on top.
                </p>
              </div>
            </article>
          </Reveal>

          <Reveal index={1}>
            <article className="flex h-full min-h-[236px] flex-col gap-6 rounded-3xl bg-surface-muted p-6">
              <span className="flex size-12 items-center justify-center rounded-xl bg-ink text-surface shadow-md">
                <ShieldCheck aria-hidden="true" className="size-5" strokeWidth={1.75} />
              </span>
              <div className="mt-auto flex flex-col gap-1.5">
                <h3 className="text-title text-ink">Verified, then scored</h3>
                <p className="text-body-sm text-pretty text-ink-muted">
                  Every badge says exactly what we checked. The score falls when people let you down.
                </p>
              </div>
            </article>
          </Reveal>

          <Reveal index={2} className="sm:col-span-2">
            <article className="relative isolate flex min-h-[260px] flex-col overflow-hidden rounded-3xl bg-surface-muted p-6">
              <RouteArt />
              <div className="mt-auto flex max-w-[24ch] flex-col gap-1.5 sm:max-w-[30ch]">
                <h3 className="text-title text-ink">Paid when it is done</h3>
                <p className="text-body-sm text-pretty text-ink-muted">
                  Money paid through Proximart is held until you confirm the job. If it goes wrong, a
                  person reads the evidence.
                </p>
              </div>
            </article>
          </Reveal>
        </div>
      </div>
    </section>
  );
}

function SearchTicker() {
  const reduceMotion = useReducedMotion();
  const [index, setIndex] = useState(0);
  useEffect(() => {
    if (reduceMotion) return;
    const timer = window.setInterval(() => setIndex((current) => (current + 1) % SEARCH_WORDS.length), 2200);
    return () => window.clearInterval(timer);
  }, [reduceMotion]);

  return (
    <div
      aria-hidden="true"
      className="flex h-10 w-fit max-w-full items-center gap-2 rounded-full bg-surface px-3.5 text-caption text-ink-muted shadow-sm"
    >
      <Search className="size-3.5 shrink-0" strokeWidth={2} />
      <span>Search with “</span>
      <span className="relative inline-flex h-4 min-w-14 overflow-hidden">
        <AnimatePresence mode="popLayout" initial={false}>
          <motion.span
            key={SEARCH_WORDS[index]}
            initial={{ y: 14, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: -14, opacity: 0 }}
            transition={{ duration: 0.3 }}
            className="font-medium whitespace-nowrap text-ink"
          >
            {SEARCH_WORDS[index]}
          </motion.span>
        </AnimatePresence>
      </span>
      <span>”</span>
    </div>
  );
}

/** Dotted coast, a price tag, a dashed route and two stacked listings. */
function RouteArt() {
  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10">
      <svg viewBox="0 0 380 160" className="absolute top-4 left-2 h-[150px] w-auto max-w-[70%]">
        {DOTS.map((dot) => (
          <circle key={`${dot.x}-${dot.y}`} cx={dot.x} cy={dot.y} r="2.1" fill="var(--color-line-strong)" opacity="0.28" />
        ))}
        <path
          d="M118 70 C 170 20, 250 20, 300 58"
          fill="none"
          stroke="var(--color-ink)"
          strokeWidth="1.5"
          strokeDasharray="4 5"
          opacity="0.55"
        />
        <circle cx="118" cy="70" r="5" fill="var(--color-accent)" />
        <circle cx="118" cy="70" r="11" fill="var(--color-accent)" opacity="0.18" />
        <circle cx="300" cy="58" r="5" fill="var(--color-ink)" />
      </svg>

      <span className="absolute top-[38px] left-[92px] inline-flex items-center gap-1 rounded-full bg-accent px-2.5 py-1 text-caption font-semibold text-ink shadow-md">
        ₦25,000 held
      </span>

      <div className="absolute top-6 right-5 hidden sm:block">
        <div className="relative w-44">
          <MiniListing
            art="/images/photos/space-short_let.jpg"
            title="Ewet Housing short let"
            place="Uyo"
            className="absolute -top-3 -left-8 w-40 -rotate-6 opacity-90"
          />
          <MiniListing
            art="/images/photos/rental-camera.jpg"
            title="Sony A7 III kit"
            place="Marian, Calabar"
            className="relative rotate-2"
          />
        </div>
      </div>
    </div>
  );
}

function MiniListing({
  art,
  title,
  place,
  className,
}: {
  art: string;
  title: string;
  place: string;
  className?: string;
}) {
  return (
    <div className={`rounded-xl bg-surface p-1.5 shadow-lg ring-1 ring-line ${className ?? ""}`}>
      {/* eslint-disable-next-line @next/next/no-img-element -- local SVG, see AGENTS.md § Images */}
      <img src={art} alt="" className="aspect-[4/3] w-full rounded-lg object-cover" />
      <p className="truncate px-1 pt-1.5 text-caption font-semibold text-ink">{title}</p>
      <p className="flex items-center gap-0.5 truncate px-1 pb-0.5 text-caption text-ink-muted">
        <MapPin className="size-2.5" strokeWidth={2} />
        {place}
      </p>
    </div>
  );
}

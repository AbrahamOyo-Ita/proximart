"use client";

import { ArrowUpRight } from "lucide-react";
import Link from "next/link";
import { signUpHref } from "@/lib/routes";
import { Reveal } from "../section-header";

const PATHS: {
  role: "professional" | "vendor" | "host" | "seller";
  title: string;
  line: string;
  payout: string;
}[] = [
  {
    role: "professional",
    title: "Work a trade",
    line: "Electricians, plumbers, carpenters, cleaners, photographers.",
    payout: "Keep 92% per job",
  },
  {
    role: "vendor",
    title: "Open a store",
    line: "Perfumes, fashion, shoes, electronics — delivery or pickup.",
    payout: "Keep 92% per order",
  },
  {
    role: "host",
    title: "Host a space",
    line: "Short lets, event halls, studios, co-working desks.",
    payout: "Payout after check-in",
  },
  {
    role: "seller",
    title: "Sell or rent out gear",
    line: "Phones you no longer use, cameras you rarely shoot with.",
    payout: "No listing fee",
  },
];

/**
 * The one dark moment on the page: four ways to earn, each ending at a sign-up
 * with the role already set. White on brand teal measures 10.36:1; the muted
 * lines are white at 72% (6.4:1).
 */
export function EarnBand() {
  return (
    <Reveal className="pm-container pb-12 md:pb-20">
      <section
        aria-labelledby="earn-heading"
        className="relative isolate overflow-hidden rounded-2xl bg-brand px-5 py-10 text-white md:px-12 md:py-16"
      >
        <div aria-hidden="true" className="pm-grid-lines-inverse absolute inset-0 -z-10" />

        <div className="grid gap-8 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:gap-16">
          <div className="flex flex-col gap-4">
            <p className="pm-eyebrow text-lime-200">
              <span aria-hidden="true" className="size-1.5 rounded-full bg-lime" />
              Earn on Proximart
            </p>
            <h2 id="earn-heading" className="text-h1 text-balance text-white">
              Your trade, your store, your space — paid in naira.
            </h2>
            <p className="max-w-[44ch] text-body text-pretty text-white/72">
              Four ways to get paid, one account. Signing up sets the role you picked, so you land
              on the right dashboard instead of a blank home screen.
            </p>
          </div>

          <ul className="grid gap-px overflow-hidden rounded-xl border border-white/15 bg-white/15 sm:grid-cols-2">
            {PATHS.map((path) => (
              <li key={path.role} className="flex min-w-0 bg-brand">
                <Link
                  href={signUpHref(path.role)}
                  className="group flex w-full flex-col gap-2 p-5 transition-colors duration-[var(--duration-base)] hover:bg-teal-700 focus-visible:z-10 focus-visible:focus-ring-inverse focus-visible:outline-none"
                >
                  <span className="flex items-start justify-between gap-2">
                    <span className="text-title font-semibold text-white">{path.title}</span>
                    <ArrowUpRight
                      aria-hidden="true"
                      className="mt-1 size-4 shrink-0 text-lime-200 transition-transform duration-[var(--duration-fast)] group-hover:translate-x-0.5 group-hover:-translate-y-0.5 motion-reduce:transform-none"
                      strokeWidth={1.75}
                    />
                  </span>
                  <span className="text-body-sm text-pretty text-white/72">{path.line}</span>
                  <span className="mt-auto pt-2 text-body-sm font-medium text-lime-200">
                    {path.payout}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </section>
    </Reveal>
  );
}

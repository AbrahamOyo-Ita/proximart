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

/** The beige band: four ways to earn, each ending at a sign-up with a role set. */
export function EarnBand() {
  return (
    <Reveal className="pm-container py-6 md:py-9">
      <section
        aria-labelledby="earn-heading"
        className="overflow-hidden rounded-xl bg-beige px-4 py-6 md:px-8 md:py-8"
      >
        <div className="flex flex-col gap-1">
          <h2 id="earn-heading" className="text-h2 font-semibold text-balance text-ink">
            Earn on Proximart
          </h2>
          <p className="max-w-[62ch] text-body-sm text-pretty text-ink">
            Four ways to get paid, one account. Signing up sets the role you picked, so you land on
            the right dashboard instead of a blank home screen.
          </p>
        </div>

        <ul className="mt-4 grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
          {PATHS.map((path) => (
            <li key={path.role} className="min-w-0">
              <Link
                href={signUpHref(path.role)}
                className="group flex h-full flex-col gap-1 rounded-lg border border-[color-mix(in_oklab,var(--brand-orange)_18%,transparent)] bg-surface/85 p-3 transition-[background-color,border-color,transform] duration-[var(--duration-base)] hover:-translate-y-0.5 hover:border-line-strong hover:bg-surface focus-visible:focus-ring focus-visible:outline-none motion-reduce:transform-none"
              >
                <span className="flex items-start justify-between gap-2">
                  <span className="text-body-sm font-semibold text-ink">{path.title}</span>
                  <ArrowUpRight
                    aria-hidden="true"
                    className="mt-0.5 size-4 shrink-0 text-brand transition-transform duration-[var(--duration-fast)] group-hover:-translate-y-0.5 group-hover:translate-x-0.5 motion-reduce:transform-none"
                    strokeWidth={1.75}
                  />
                </span>
                <span className="text-caption text-pretty text-ink-muted">{path.line}</span>
                <span className="mt-auto pt-1 text-caption font-medium text-brand">
                  {path.payout}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </Reveal>
  );
}

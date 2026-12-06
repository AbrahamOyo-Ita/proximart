import type { Metadata } from "next";
import { Hero } from "@/components/home/hero";
import { CategoryGrid } from "@/components/home/category-grid";
import { TrustBand } from "@/components/home/trust-band";
import { DealsRail } from "@/components/home/deals-rail";
import { FeaturedProfessionals } from "@/components/home/featured-professionals";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Proximart — Calabar & Uyo, verified and delivered",
};

export default function HomePage() {
  return (
    <>
      <Hero />
      <CategoryGrid />
      <FeaturedProfessionals />
      <TrustBand />
      <DealsRail />

      <section className="pm-container pb-10">
        <div className="flex flex-col items-start gap-4 rounded-xl bg-brand px-6 py-8 text-white md:flex-row md:items-center md:justify-between md:px-10">
          <div className="flex max-w-xl flex-col gap-2">
            <h2 className="text-h3 font-semibold text-balance">
              Sell, fix, host or deliver — get paid through Proximart.
            </h2>
            <p className="text-body-sm text-white/85">
              Professionals, vendors and hosts keep 92% per job. Verification is free; the Integrity
              Score is earned.
            </p>
          </div>
          <Link
            href="/sign-up"
            className="inline-flex h-12 shrink-0 items-center rounded-md bg-lime-500 px-5 text-body font-semibold text-ink hover:bg-lime-400 focus-visible:focus-ring-inverse focus-visible:outline-none"
          >
            Create a seller account
          </Link>
        </div>
      </section>
    </>
  );
}

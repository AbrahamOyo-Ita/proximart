import type { Metadata } from "next";
import { LandingHero } from "@/components/hero/landing-hero";
import { StatsBand } from "@/components/home/sections/stats-band";
import { WhySection } from "@/components/home/sections/why-section";
import { HomeBrowse } from "@/components/home/home-browse";
import { parseFilters, parseTab } from "@/lib/home-params";

export const metadata: Metadata = {
  title: "Proximart — verified services, marketplace and bills in Calabar & Uyo",
  description:
    "Find verified electricians and plumbers, buy and sell used items, rent gear, book spaces and pay bills in Calabar and Uyo. Every price in naira, every provider checked.",
};

/**
 * The home page.
 *
 * A server shell that knows the URL: the tab and filters are parsed here, so the
 * first paint is the state the address bar describes — no spinner, no layout
 * shift, no hydration mismatch. Everything interactive below is a client island.
 */
export default async function HomePage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const query = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (typeof value === "string") query.set(key, value);
    else if (Array.isArray(value) && value[0]) query.set(key, value[0]);
  }

  return (
    <>
      <LandingHero />
      <StatsBand />
      <WhySection />
      <HomeBrowse tab={parseTab(query.get("tab"))} filters={parseFilters(query)} />
    </>
  );
}

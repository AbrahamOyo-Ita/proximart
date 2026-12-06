import { existsSync } from "node:fs";
import path from "node:path";
import type { Metadata } from "next";
import { HeroCarousel } from "@/components/hero/hero-carousel";
import { HERO_SLIDES } from "@/components/hero/hero-slides";
import { HeroSearchField } from "@/components/search/search-field";
import { HomeBrowse } from "@/components/home/home-browse";
import { CitySwitcher } from "@/components/layout/city-switcher";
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
 *
 * The hero photographs are checked on disk. While they are missing the carousel
 * renders its designed placeholder instead of a broken `<img>`, and this one
 * check is all that has to change when the shoot lands.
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

  const heroImages = Object.fromEntries(
    HERO_SLIDES.map((slide) => [
      slide.id,
      existsSync(path.join(process.cwd(), "public", slide.image.src)),
    ]),
  );

  return (
    <>
      <HeroCarousel heroImages={heroImages} />

      {/* Phones get the search directly under the hero, with the city switcher
          beside it — the header drops the location control below `lg`. */}
      <div className="pm-container flex items-center gap-2 pt-3 lg:hidden">
        <CitySwitcher compact />
        <div className="min-w-0 flex-1">
          <HeroSearchField />
        </div>
      </div>

      <HomeBrowse tab={parseTab(query.get("tab"))} filters={parseFilters(query)} />
    </>
  );
}

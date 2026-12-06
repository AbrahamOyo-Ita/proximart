import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Breadcrumbs, ProfessionalCard, ProductCard, RentalCard, SpaceCard, PlaceCard } from "@proximart/ui";
import Link from "next/link";
import type { CitySlug } from "@proximart/shared";
import { getCityHub, getCityOverview } from "@/features/detail/data.server";
import { buildDemoHref, categoryHref } from "@/lib/routes";

type Params = { params: Promise<{ city: string }> };

const CITIES: Record<string, CitySlug> = { calabar: "calabar", uyo: "uyo" };

export function generateStaticParams() {
  return [{ city: "calabar" }, { city: "uyo" }];
}

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { city } = await params;
  const hub = await getCityHub(CITIES[city] ?? "calabar").catch(() => null);
  if (!hub) return { title: "City not found — Proximart" };
  const title = `Services and shops in ${hub.city.name}`;
  const description = `Find electricians, plumbers, tailors, shops, rentals and short lets in ${hub.city.name}. Verified people, real prices in naira, and reviews from people who paid.`;
  return {
    title: `${title} — Proximart`,
    description,
    alternates: { canonical: `/${hub.city.slug}` },
    openGraph: { title, description, url: `/${hub.city.slug}` },
  };
}

/**
 * A city landing page: what Proximart has here, by neighbourhood and by trade.
 * Server-rendered and indexable — this is the page Google should return for
 * "electrician in Calabar".
 */
export default async function CityPage({ params }: Params) {
  const { city } = await params;
  const slug = CITIES[city];
  if (!slug) notFound();
  const hub = await getCityHub(slug);
  if (!hub) notFound();
  const overview = await getCityOverview(slug);

  const trades = [
    { key: "electricians", label: "Electricians" },
    { key: "plumbers", label: "Plumbers" },
    { key: "carpenters", label: "Carpenters" },
    { key: "cleaners", label: "Cleaners" },
    { key: "tailors", label: "Tailors" },
    { key: "photographers", label: "Photographers" },
  ];

  return (
    <div className="mx-auto w-full max-w-7xl px-4 py-6 sm:px-6">
      <Breadcrumbs items={[{ label: "Home", href: "/" }, { label: hub.city.name }]} className="mb-4" />

      <header className="flex flex-col gap-2">
        <h1 className="text-h1 font-semibold text-balance text-ink">
          Services and shops in {hub.city.name}
        </h1>
        <p className="max-w-prose text-body text-pretty text-ink-muted">
          {hub.city.name} has {overview.professionals.length > 0 ? "verified professionals" : "professionals"},
          shops with delivery, rentals by the day and spaces you can book — all priced in naira, all with
          a track record you can read before you pay.
        </p>
      </header>

      <section aria-labelledby="areas-heading" className="mt-6 flex flex-col gap-2">
        <h2 id="areas-heading" className="text-h2 font-semibold text-ink">
          Neighbourhoods
        </h2>
        <ul className="flex flex-wrap gap-1.5">
          {hub.areas.map((area) => (
            <li key={area.id}>
              <Link
                href={`/search?type=professionals&q=${encodeURIComponent(area.name)}`}
                className="inline-flex min-h-11 items-center rounded-full border border-line bg-surface px-3.5 text-body-sm text-ink hover:bg-surface-muted focus-visible:focus-ring"
              >
                {area.name}
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="trades-heading" className="mt-6 flex flex-col gap-2">
        <h2 id="trades-heading" className="text-h2 font-semibold text-ink">
          Trades in {hub.city.name}
        </h2>
        <ul className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {trades.map((trade) => (
            <li key={trade.key}>
              <Link
                href={categoryHref(hub.city.slug, "professionals", trade.key)}
                className="flex min-h-12 items-center justify-between rounded-md border border-line bg-surface px-3 text-body font-medium text-ink hover:bg-surface-muted focus-visible:focus-ring"
              >
                {trade.label} in {hub.city.name}
                <span aria-hidden="true">→</span>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="featured-pros" className="mt-8 flex flex-col gap-3">
        <h2 id="featured-pros" className="text-h2 font-semibold text-ink">
          Top rated professionals
        </h2>
        <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {overview.professionals.map((professional) => (
            <li key={professional.id} className="min-w-0">
              <ProfessionalCard
                professional={professional}
                href={buildDemoHref("professionals", professional.slug)}
              />
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="featured-products" className="mt-8 flex flex-col gap-3">
        <h2 id="featured-products" className="text-h2 font-semibold text-ink">
          From shops in {hub.city.name}
        </h2>
        <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {overview.products.map((product) => (
            <li key={product.id} className="min-w-0">
              <ProductCard product={product} href={buildDemoHref("products", product.slug)} />
            </li>
          ))}
        </ul>
      </section>

      <div className="mt-8 grid gap-8 lg:grid-cols-3">
        <section aria-labelledby="featured-rentals" className="flex flex-col gap-3">
          <h2 id="featured-rentals" className="text-h2 font-semibold text-ink">
            Rentals
          </h2>
          <ul className="flex flex-col gap-3">
            {overview.rentals.slice(0, 2).map((rental) => (
              <li key={rental.id} className="min-w-0">
                <RentalCard rental={rental} href={buildDemoHref("rentals", rental.slug)} />
              </li>
            ))}
          </ul>
        </section>
        <section aria-labelledby="featured-spaces" className="flex flex-col gap-3">
          <h2 id="featured-spaces" className="text-h2 font-semibold text-ink">
            Spaces
          </h2>
          <ul className="flex flex-col gap-3">
            {overview.spaces.slice(0, 2).map((space) => (
              <li key={space.id} className="min-w-0">
                <SpaceCard space={space} href={buildDemoHref("spaces", space.slug)} />
              </li>
            ))}
          </ul>
        </section>
        <section aria-labelledby="featured-places" className="flex flex-col gap-3">
          <h2 id="featured-places" className="text-h2 font-semibold text-ink">
            Places
          </h2>
          <ul className="flex flex-col gap-3">
            {overview.places.slice(0, 2).map((place) => (
              <li key={place.id} className="min-w-0">
                <PlaceCard place={place} href={buildDemoHref("places", place.slug)} />
              </li>
            ))}
          </ul>
        </section>
      </div>

      <section aria-labelledby="city-faq" className="mt-10 flex flex-col gap-3">
        <h2 id="city-faq" className="text-h2 font-semibold text-ink">
          Questions people ask about {hub.city.name}
        </h2>
        <dl className="flex flex-col gap-3">
          {[
            {
              q: `How do I know a professional in ${hub.city.name} is real?`,
              a: "Every profile shows which checks they passed — phone, identity, business registration and category — plus an Integrity Score built from completed jobs. Reviews only come from people who paid through Proximart.",
            },
            {
              q: "Do I have to pay before the work is done?",
              a: "No. You agree a quote, then pay into Proximart. The professional is paid when you confirm the work. If something is wrong, the Resolution Centre steps in before any money moves.",
            },
            {
              q: "What does Proximart charge?",
              a: "A 5% service fee on the job, with a ₦100 minimum and a ₦2,500 cap. Deposits on rentals are never charged a fee.",
            },
            {
              q: "Can I buy without an account?",
              a: "You can browse, search and compare prices without one. Saving, chatting, quoting and paying need an account, so there is a record if something goes wrong.",
            },
          ].map((item) => (
            <div key={item.q} className="rounded-md border border-line bg-surface p-4">
              <dt className="text-body font-semibold text-ink">{item.q}</dt>
              <dd className="mt-1 max-w-prose text-body-sm text-ink-muted">{item.a}</dd>
            </div>
          ))}
        </dl>
      </section>
    </div>
  );
}

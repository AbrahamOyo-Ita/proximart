import type { Metadata } from "next";
import { notFound } from "next/navigation";
import {
  Breadcrumbs,
  PlaceCard,
  ProductCard,
  ProfessionalCard,
  RentalCard,
  SpaceCard,
} from "@proximart/ui";
import Link from "next/link";
import type { CitySlug } from "@proximart/shared";
import {
  getCategoryHub,
  hubTypeLabel,
  isHubType,
  type HubType,
} from "@/features/detail/data.server";
import { buildDemoHref, categoryHref, cityHref } from "@/lib/routes";

type Params = { params: Promise<{ city: string; type: string; category: string }> };

const CITIES: Record<string, CitySlug> = { calabar: "calabar", uyo: "uyo" };

/** Other categories in the same vertical, for internal linking. */
const SIBLINGS: Record<HubType, { slug: string; label: string }[]> = {
  professionals: [
    { slug: "electricians", label: "Electricians" },
    { slug: "plumbers", label: "Plumbers" },
    { slug: "carpenters", label: "Carpenters" },
    { slug: "cleaners", label: "Cleaners" },
    { slug: "tailors", label: "Tailors" },
    { slug: "photographers", label: "Photographers" },
  ],
  products: [
    { slug: "electronics", label: "Electronics" },
    { slug: "fashion", label: "Fashion" },
    { slug: "beauty", label: "Beauty" },
    { slug: "groceries", label: "Groceries" },
  ],
  used: [
    { slug: "electronics", label: "Used electronics" },
    { slug: "fashion", label: "Used fashion" },
    { slug: "home", label: "Used home" },
  ],
  rentals: [
    { slug: "camera", label: "Cameras" },
    { slug: "tools", label: "Tools" },
    { slug: "party", label: "Party" },
  ],
  spaces: [
    { slug: "event_hall", label: "Event halls" },
    { slug: "short_let", label: "Short lets" },
    { slug: "studio", label: "Studios" },
  ],
  places: [
    { slug: "restaurant", label: "Restaurants" },
    { slug: "pharmacy", label: "Pharmacies" },
    { slug: "salon", label: "Salons" },
  ],
};

/** "Electrician" is a trade; "Electricians in Calabar" is what people search. */
function plural(label: string, type: string): string {
  if (/s$/.test(label)) return label;
  if (type === "professionals" || type === "places") return `${label}s`;
  return label;
}

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { city, type, category } = await params;
  if (!CITIES[city] || !isHubType(type)) return { title: "Not found — Proximart" };
  const hub = await getCategoryHub(CITIES[city], type, category).catch(() => null);
  if (!hub) return { title: "Not found — Proximart" };
  const title = `${plural(hub.label, hub.type)} in ${hub.city.name}`;
  const description = `${plural(hub.label, hub.type)} in ${hub.city.name} on Proximart: verified, reviewed, priced in naira. Compare ${hub.label.toLowerCase()} and request a quote without sharing your phone number.`;
  return {
    title: `${title} — Proximart`,
    description,
    alternates: { canonical: `/${hub.city.slug}/${type}/${category}` },
    openGraph: { title, description, url: `/${hub.city.slug}/${type}/${category}` },
  };
}

export default async function CategoryPage({ params }: Params) {
  const { city, type, category } = await params;
  const citySlug = CITIES[city];
  if (!citySlug || !isHubType(type)) notFound();
  const hub = await getCategoryHub(citySlug, type, category);
  if (!hub) notFound();

  const items =
    hub.type === "professionals"
      ? hub.professionals
      : hub.type === "products"
        ? hub.products
        : hub.type === "used"
          ? hub.used
          : hub.type === "rentals"
            ? hub.rentals
            : hub.type === "spaces"
              ? hub.spaces
              : hub.places;

  return (
    <div className="mx-auto w-full max-w-7xl px-4 py-6 sm:px-6">
      <Breadcrumbs
        className="mb-4"
        items={[
          { label: "Home", href: "/" },
          { label: hub.city.name, href: cityHref(hub.city.slug) },
          { label: hubTypeLabel(hub.type), href: `/search?type=${hub.type}` },
          { label: hub.label },
        ]}
      />

      <header className="flex flex-col gap-2">
        <h1 className="text-h1 font-semibold text-balance text-ink">
          {plural(hub.label, hub.type)} in {hub.city.name}
        </h1>
        <p className="max-w-prose text-body text-pretty text-ink-muted">
          {items.length} {items.length === 1 ? "listing" : "listings"} in and around {hub.city.name}. Each
          one shows what it costs, who vouches for it, and what people said after paying.
        </p>
        <div className="flex flex-wrap gap-1.5">
          {SIBLINGS[hub.type]
            .filter((sibling) => sibling.slug !== category)
            .slice(0, 5)
            .map((sibling) => (
              <Link
                key={sibling.slug}
                href={categoryHref(hub.city.slug, hub.type, sibling.slug)}
                className="inline-flex min-h-11 items-center rounded-full border border-line bg-surface px-3.5 text-body-sm text-ink hover:bg-surface-muted focus-visible:focus-ring"
              >
                {sibling.label}
              </Link>
            ))}
        </div>
      </header>

      {items.length === 0 ? (
        <div className="mt-8 rounded-lg border border-dashed border-line bg-surface p-8 text-center">
          <p className="text-h3 font-semibold text-ink">Nobody here yet</p>
          <p className="mx-auto mt-1 max-w-md text-body-sm text-ink-muted">
            We have not listed {hub.label.toLowerCase()} in {hub.city.name}. Send a request instead and let
            people come to you — it costs nothing to ask.
          </p>
          <Link
            href="/activity/requests/new"
            className="mt-4 inline-flex h-11 items-center rounded-md bg-brand px-5 text-body font-medium text-white hover:bg-teal-500 focus-visible:focus-ring-inverse"
          >
            Post a request
          </Link>
        </div>
      ) : (
        <ul className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {hub.type === "professionals"
            ? hub.professionals.map((professional) => (
                <li key={professional.id} className="min-w-0">
                  <ProfessionalCard
                    professional={professional}
                    href={buildDemoHref("professionals", professional.slug)}
                  />
                </li>
              ))
            : null}
          {hub.type === "products"
            ? hub.products.map((product) => (
                <li key={product.id} className="min-w-0">
                  <ProductCard product={product} href={buildDemoHref("products", product.slug)} />
                </li>
              ))
            : null}
          {hub.type === "used"
            ? hub.used.map((item) => (
                <li key={item.id} className="min-w-0">
                  <ProductCard product={item} href={buildDemoHref("used", item.slug)} />
                </li>
              ))
            : null}
          {hub.type === "rentals"
            ? hub.rentals.map((rental) => (
                <li key={rental.id} className="min-w-0">
                  <RentalCard rental={rental} href={buildDemoHref("rentals", rental.slug)} />
                </li>
              ))
            : null}
          {hub.type === "spaces"
            ? hub.spaces.map((space) => (
                <li key={space.id} className="min-w-0">
                  <SpaceCard space={space} href={buildDemoHref("spaces", space.slug)} />
                </li>
              ))
            : null}
          {hub.type === "places"
            ? hub.places.map((place) => (
                <li key={place.id} className="min-w-0">
                  <PlaceCard place={place} href={buildDemoHref("places", place.slug)} />
                </li>
              ))
            : null}
        </ul>
      )}

      <section aria-labelledby="category-faq" className="mt-10 flex flex-col gap-3">
        <h2 id="category-faq" className="text-h2 font-semibold text-ink">
          Before you book {hub.label.toLowerCase()} in {hub.city.name}
        </h2>
        <dl className="grid gap-3 sm:grid-cols-2">
          <div className="rounded-md border border-line bg-surface p-4">
            <dt className="text-body font-semibold text-ink">What does a quote cover?</dt>
            <dd className="mt-1 text-body-sm text-ink-muted">
              Labour and materials, itemised in the chat before you accept. The 5% Proximart fee is added
              at checkout and shown as its own line.
            </dd>
          </div>
          <div className="rounded-md border border-line bg-surface p-4">
            <dt className="text-body font-semibold text-ink">Can I see who is nearby?</dt>
            <dd className="mt-1 text-body-sm text-ink-muted">
              The map shows neighbourhoods, never a home address. You get the exact address once a job is
              agreed.
            </dd>
          </div>
          <div className="rounded-md border border-line bg-surface p-4">
            <dt className="text-body font-semibold text-ink">What if the work is wrong?</dt>
            <dd className="mt-1 text-body-sm text-ink-muted">
              Do not confirm completion. Open a case; money stays with Proximart until both sides are heard.
            </dd>
          </div>
          <div className="rounded-md border border-line bg-surface p-4">
            <dt className="text-body font-semibold text-ink">How soon can someone come?</dt>
            <dd className="mt-1 text-body-sm text-ink-muted">
              Same day for urgent jobs, if a professional is free. Each profile shows how fast they reply.
            </dd>
          </div>
        </dl>
      </section>
    </div>
  );
}

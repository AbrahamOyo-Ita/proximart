import type { Metadata } from "next";
import { Breadcrumbs } from "@proximart/ui";
import { DiscoverySearch } from "@/components/search/discovery-search";
import { parseSearchParams, SEARCH_TYPES } from "@/lib/search-params";

export const metadata: Metadata = {
  title: "Search — Proximart",
  robots: { index: false },
};

export default async function SearchPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const raw = await searchParams;
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(raw)) {
    if (typeof value === "string") params.set(key, value);
    else if (Array.isArray(value) && value[0]) params.set(key, value[0]);
  }
  const { type, view, filters } = parseSearchParams(params);
  const label = SEARCH_TYPES.find((entry) => entry.id === type)?.label ?? "Everything";

  return (
    <div className="mx-auto w-full max-w-7xl px-4 py-6 sm:px-6">
      <Breadcrumbs
        className="mb-4"
        items={[{ label: "Home", href: "/" }, { label: "Search" }, { label }]}
      />
      <header className="mb-6 flex flex-col gap-2">
        <h1 className="text-h1 font-semibold text-balance text-ink">
          {filters.query ? `Results for “${filters.query}”` : "Search Proximart"}
        </h1>
        <p className="max-w-prose text-body text-pretty text-ink-muted">
          Professionals, shops, rentals, spaces and places — one search, with prices in naira and
          people you can check before you pay.
        </p>
      </header>
      <DiscoverySearch type={type} view={view} filters={filters} />
    </div>
  );
}

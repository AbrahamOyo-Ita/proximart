import type { Metadata } from "next";
import { SearchResults } from "@/components/search/search-results";

export const metadata: Metadata = {
  title: "Search — Proximart",
  robots: { index: false },
};

export default async function SearchPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const raw = typeof params.q === "string" ? params.q : Array.isArray(params.q) ? params.q[0] : "";
  return <SearchResults q={(raw ?? "").trim().slice(0, 80)} />;
}

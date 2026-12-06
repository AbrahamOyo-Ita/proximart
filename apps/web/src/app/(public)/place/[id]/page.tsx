import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PLACE_CATEGORY_LABELS } from "@proximart/shared";
import { PlaceView } from "@/components/detail/place-view";
import { getPlaceDetail } from "@/features/detail/data.server";

type Params = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { id } = await params;
  const data = await getPlaceDetail(id).catch(() => null);
  if (!data) return { title: "Place not found — Proximart" };
  const { place } = data;
  const title = `${place.name} — ${PLACE_CATEGORY_LABELS[place.category]} in Calabar`;
  const description = `${place.description.slice(0, 150)} ${place.address}.`;
  return {
    title: `${title} | Proximart`,
    description,
    alternates: { canonical: `/place/${place.slug}` },
    openGraph: { title, description, url: `/place/${place.slug}` },
  };
}

export default async function PlacePage({ params }: Params) {
  const { id } = await params;
  const data = await getPlaceDetail(id);
  if (!data) notFound();

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "LocalBusiness",
    name: data.place.name,
    address: { "@type": "PostalAddress", streetAddress: data.place.address, addressLocality: "Calabar" },
    telephone: data.place.phone ?? undefined,
    aggregateRating: {
      "@type": "AggregateRating",
      ratingValue: data.place.rating,
      reviewCount: data.place.review_count,
    },
  };

  return (
    <>
      <script type="application/ld+json" suppressHydrationWarning>
        {JSON.stringify(jsonLd)}
      </script>
      <PlaceView data={data} />
    </>
  );
}

import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PROFESSIONAL_CATEGORY_LABELS, formatIntegrityScore } from "@proximart/shared";
import { ProfessionalView } from "@/components/detail/professional-view";
import { getProfessionalDetail } from "@/features/detail/data.server";

type Params = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { slug } = await params;
  const data = await getProfessionalDetail(slug).catch(() => null);
  if (!data) return { title: "Professional not found — Proximart" };
  const { professional, area } = data;
  const category = PROFESSIONAL_CATEGORY_LABELS[professional.category];
  const place = area?.name ?? "Calabar";
  const title = `${professional.display_name} — ${category} in ${place}`;
  const description = `${professional.headline}. Rated ${professional.rating.toFixed(1)} from ${professional.review_count} reviews, Integrity Score ${formatIntegrityScore(professional.integrity_score)}. From ₦${Math.round(professional.starting_price_kobo / 100).toLocaleString("en-NG")}.`;
  return {
    title: `${title} — Proximart`,
    description,
    alternates: { canonical: `/p/${professional.slug}` },
    openGraph: { title, description, type: "profile", url: `/p/${professional.slug}` },
    twitter: { card: "summary_large_image", title, description },
  };
}

export default async function ProfessionalPage({ params }: Params) {
  const { slug } = await params;
  const data = await getProfessionalDetail(slug);
  if (!data) notFound();

  const { professional } = data;
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "LocalBusiness",
    name: professional.business_name ?? professional.display_name,
    description: professional.bio,
    areaServed: data.area?.name ?? "Calabar",
    aggregateRating: {
      "@type": "AggregateRating",
      ratingValue: professional.rating,
      reviewCount: professional.review_count,
    },
    priceRange: `₦${Math.round(professional.starting_price_kobo / 100).toLocaleString("en-NG")}+`,
  };

  return (
    <>
      <script type="application/ld+json" suppressHydrationWarning>
        {JSON.stringify(jsonLd)}
      </script>
      <ProfessionalView data={data} />
    </>
  );
}

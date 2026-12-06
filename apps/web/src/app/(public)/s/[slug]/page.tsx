import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { STORE_CATEGORY_LABELS } from "@proximart/shared";
import { StoreView } from "@/components/detail/store-view";
import { getStoreDetail } from "@/features/detail/data.server";

type Params = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { slug } = await params;
  const data = await getStoreDetail(slug).catch(() => null);
  if (!data) return { title: "Store not found — Proximart" };
  const { store } = data;
  const title = `${store.name} — ${STORE_CATEGORY_LABELS[store.category]} in Calabar`;
  const description = `${store.tagline}. ${store.product_count} products, rated ${store.rating.toFixed(1)} from ${store.review_count} reviews.`;
  return {
    title: `${title} | Proximart`,
    description,
    alternates: { canonical: `/s/${store.slug}` },
    openGraph: { title, description, url: `/s/${store.slug}` },
  };
}

export default async function StorePage({ params }: Params) {
  const { slug } = await params;
  const data = await getStoreDetail(slug);
  if (!data) notFound();
  return <StoreView data={data} />;
}

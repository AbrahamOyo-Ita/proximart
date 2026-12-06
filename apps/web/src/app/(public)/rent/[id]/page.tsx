import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { RENTAL_CATEGORY_LABELS } from "@proximart/shared";
import { RentalView } from "@/components/detail/rental-view";
import { formatKobo } from "@/components/detail/price-lines";
import { getRentalDetail } from "@/features/detail/data.server";

type Params = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { id } = await params;
  const data = await getRentalDetail(id).catch(() => null);
  if (!data) return { title: "Rental not found — Proximart" };
  const { rental } = data;
  const title = `${rental.name} for rent — ${RENTAL_CATEGORY_LABELS[rental.category]}`;
  const description = `${formatKobo(rental.price_per_day_kobo)} per day, ${formatKobo(rental.deposit_kobo)} refundable deposit. From ${rental.owner_name} in Calabar.`;
  return {
    title: `${title} | Proximart`,
    description,
    alternates: { canonical: `/rent/${rental.slug}` },
    openGraph: { title, description, url: `/rent/${rental.slug}` },
  };
}

export default async function RentalPage({ params }: Params) {
  const { id } = await params;
  const data = await getRentalDetail(id);
  if (!data) notFound();
  return <RentalView data={data} />;
}

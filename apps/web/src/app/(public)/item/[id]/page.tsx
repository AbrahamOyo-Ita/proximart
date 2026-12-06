import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ItemView } from "@/components/detail/item-view";
import { getItemDetail } from "@/features/detail/data.server";
import { formatKobo } from "@/components/detail/price-lines";

type Params = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { id } = await params;
  const data = await getItemDetail(id).catch(() => null);
  if (!data) return { title: "Item not found — Proximart" };
  const name = data.kind === "used" ? data.used!.title : data.product!.name;
  const price = data.kind === "used" ? data.used!.price_kobo : data.product!.price_kobo;
  const description = `${name} — ${formatKobo(price)} in Calabar. ${
    data.kind === "used" ? "Condition and known faults listed by the seller." : "Delivery or pickup, with buyer protection."
  }`;
  return {
    title: `${name} — ${formatKobo(price)} | Proximart`,
    description,
    alternates: { canonical: `/item/${id}` },
    openGraph: { title: name, description, url: `/item/${id}`, type: "website" },
  };
}

export default async function ItemPage({ params }: Params) {
  const { id } = await params;
  const data = await getItemDetail(id);
  if (!data) notFound();
  return <ItemView data={data} />;
}

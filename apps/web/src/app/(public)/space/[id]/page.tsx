import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { SPACE_TYPE_LABELS } from "@proximart/shared";
import { SpaceView } from "@/components/detail/space-view";
import { formatKobo } from "@/components/detail/price-lines";
import { getSpaceDetail } from "@/features/detail/data.server";

type Params = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { id } = await params;
  const data = await getSpaceDetail(id).catch(() => null);
  if (!data) return { title: "Space not found — Proximart" };
  const { space } = data;
  const title = `${space.name} — ${SPACE_TYPE_LABELS[space.type]} in Calabar`;
  const description = `${space.capacity} guests, ${formatKobo(space.price_kobo)} per ${space.price_unit}. ${space.description.slice(0, 120)}`;
  return {
    title: `${title} | Proximart`,
    description,
    alternates: { canonical: `/space/${space.slug}` },
    openGraph: { title, description, url: `/space/${space.slug}` },
  };
}

export default async function SpacePage({ params }: Params) {
  const { id } = await params;
  const data = await getSpaceDetail(id);
  if (!data) notFound();
  return <SpaceView data={data} />;
}

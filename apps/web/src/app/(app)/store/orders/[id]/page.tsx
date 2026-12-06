import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { StoreOrderDetail } from "@/components/workspace/store-detail";

export const metadata: Metadata = { title: "Order — Proximart", robots: { index: false } };

export default async function StoreOrderPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!id) notFound();
  return <StoreOrderDetail id={id} />;
}

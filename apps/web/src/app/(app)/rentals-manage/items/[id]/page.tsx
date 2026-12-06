import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { RentalItemEditor } from "@/components/workspace/rental-panels";

export const metadata: Metadata = { title: "Rental item — Proximart", robots: { index: false } };

export default async function RentalItemPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!id) notFound();
  return <RentalItemEditor id={id} />;
}

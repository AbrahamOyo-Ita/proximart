import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { BookingRunner } from "@/components/workspace/pro-detail";

export const metadata: Metadata = { title: "Job — Proximart", robots: { index: false } };

export default async function ProBookingPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!id) notFound();
  return <BookingRunner id={id} />;
}

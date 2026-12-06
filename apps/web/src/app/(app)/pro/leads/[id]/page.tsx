import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { QuoteBuilder } from "@/components/workspace/pro-detail";

export const metadata: Metadata = { title: "Send a quote — Proximart", robots: { index: false } };

export default async function QuoteBuilderPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!id) notFound();
  return <QuoteBuilder leadId={id} />;
}

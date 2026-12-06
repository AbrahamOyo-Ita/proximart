import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ProductEditor } from "@/components/workspace/store-detail";

export const metadata: Metadata = { title: "Product — Proximart", robots: { index: false } };

export default async function ProductEditorPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!id) notFound();
  return <ProductEditor id={id} />;
}

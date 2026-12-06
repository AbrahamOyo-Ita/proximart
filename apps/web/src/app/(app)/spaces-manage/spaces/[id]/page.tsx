import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { SpaceEditor } from "@/components/workspace/space-panels";

export const metadata: Metadata = { title: "Space — Proximart", robots: { index: false } };

export default async function SpaceEditorPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!id) notFound();
  return <SpaceEditor id={id} />;
}

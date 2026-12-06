import type { Metadata } from "next";
import { WorkspacePage } from "@/components/workspace/workspace-page";

export const metadata: Metadata = { title: "Professional workspace — Proximart", robots: { index: false } };

export default async function ProPage({ searchParams }: { searchParams: Promise<{ tab?: string }> }) {
  const { tab } = await searchParams;
  return <WorkspacePage role="professional" tab={tab ?? "overview"} />;
}

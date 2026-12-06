import type { Metadata } from "next";
import { WorkspacePage } from "@/components/workspace/workspace-page";

export const metadata: Metadata = { title: "Store workspace — Proximart", robots: { index: false } };

export default async function StorePage({ searchParams }: { searchParams: Promise<{ tab?: string }> }) {
  const { tab } = await searchParams;
  return <WorkspacePage role="vendor" tab={tab ?? "overview"} />;
}

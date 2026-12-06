import type { Metadata } from "next";
import { WorkspacePage } from "@/components/workspace/workspace-page";

export const metadata: Metadata = { title: "Business workspace — Proximart", robots: { index: false } };

export default async function BusinessManagePage({ searchParams }: { searchParams: Promise<{ tab?: string }> }) {
  const { tab } = await searchParams;
  return <WorkspacePage role="business_owner" tab={tab ?? "overview"} />;
}

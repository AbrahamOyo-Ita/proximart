import type { Metadata } from "next";
import { WorkspacePage } from "@/components/workspace/workspace-page";

export const metadata: Metadata = { title: "Spaces workspace — Proximart", robots: { index: false } };

export default async function SpacesManagePage({ searchParams }: { searchParams: Promise<{ tab?: string }> }) {
  const { tab } = await searchParams;
  return <WorkspacePage role="space_owner" tab={tab ?? "overview"} />;
}

import type { Metadata } from "next";
import { WorkspacePage } from "@/components/workspace/workspace-page";

export const metadata: Metadata = { title: "Rentals workspace — Proximart", robots: { index: false } };

export default async function RentalsManagePage({ searchParams }: { searchParams: Promise<{ tab?: string }> }) {
  const { tab } = await searchParams;
  return <WorkspacePage role="rental_owner" tab={tab ?? "overview"} />;
}

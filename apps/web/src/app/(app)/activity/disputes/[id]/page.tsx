import type { Metadata } from "next";
import { DisputeDetail } from "@/components/activity/dispute-flow";

export const metadata: Metadata = { title: "Case — Proximart", robots: { index: false } };

export default async function DisputePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return (
    <div className="mx-auto w-full max-w-3xl px-4 py-5 sm:px-6">
      <DisputeDetail id={id} />
    </div>
  );
}

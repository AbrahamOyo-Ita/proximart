import type { Metadata } from "next";
import { RequestDetail } from "@/components/activity/request-detail";

export const metadata: Metadata = { title: "Request — Proximart", robots: { index: false } };

export default async function RequestDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return (
    <div className="mx-auto w-full max-w-4xl px-4 py-5 sm:px-6">
      <RequestDetail id={id} />
    </div>
  );
}

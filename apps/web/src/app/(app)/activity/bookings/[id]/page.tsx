import type { Metadata } from "next";
import { BookingDetail } from "@/components/activity/booking-detail";

export const metadata: Metadata = { title: "Booking — Proximart", robots: { index: false } };

export default async function BookingDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return (
    <div className="mx-auto w-full max-w-3xl px-4 py-5 sm:px-6">
      <BookingDetail id={id} />
    </div>
  );
}

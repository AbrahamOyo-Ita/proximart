import { ImageResponse } from "next/og";
import { getRentalDetail } from "@/features/detail/data.server";
import { formatKobo } from "@/components/detail/price-lines";

export const size = { width: 1200, height: 630 };
export const contentType = "image/png";
export const alt = "A rental on Proximart";

export default async function Image({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const data = await getRentalDetail(id).catch(() => null);
  const rental = data?.rental;

  return new ImageResponse(
    (
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          width: "100%",
          height: "100%",
          padding: 56,
          background: "linear-gradient(140deg,#fbe9d1 0%, #eef6f2 60%, #c6ed92 130%)",
          fontFamily: "sans-serif",
          color: "#101a14",
        }}
      >
        <div style={{ display: "flex", fontSize: 30, fontWeight: 700, color: "#0e4937" }}>Proximart Rentals</div>
        <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
          <div style={{ fontSize: 68, fontWeight: 700, lineHeight: 1.05, letterSpacing: -1.5 }}>
            {rental?.name ?? "Rent something local"}
          </div>
          <div style={{ fontSize: 30, color: "#5e6862" }}>
            {rental ? `${formatKobo(rental.price_per_day_kobo)} per day · ${formatKobo(rental.deposit_kobo)} deposit` : ""}
          </div>
          <div style={{ display: "flex", gap: 12 }}>
            <div style={{ background: "#0e4937", color: "white", borderRadius: 999, padding: "12px 24px", fontSize: 22 }}>
              Owner verified
            </div>
            <div style={{ background: "rgba(14,73,55,0.12)", borderRadius: 999, padding: "12px 24px", fontSize: 22 }}>
              Deposit held by Proximart
            </div>
          </div>
        </div>
        <div style={{ fontSize: 22, color: "#5e6862" }}>proximart.ng · Calabar</div>
      </div>
    ),
    size,
  );
}

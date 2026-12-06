import { ImageResponse } from "next/og";
import { getSpaceDetail } from "@/features/detail/data.server";
import { formatKobo } from "@/components/detail/price-lines";

export const size = { width: 1200, height: 630 };
export const contentType = "image/png";
export const alt = "A space on Proximart";

export default async function Image({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const data = await getSpaceDetail(id).catch(() => null);
  const space = data?.space;

  return new ImageResponse(
    (
      <div style={{ display: "flex", width: "100%", height: "100%", background: "#0e4937", fontFamily: "sans-serif", color: "white" }}>
        <div style={{ display: "flex", flexDirection: "column", justifyContent: "space-between", width: "58%", padding: 56 }}>
          <div style={{ fontSize: 28, opacity: 0.85 }}>Proximart Spaces · Calabar</div>
          <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
            <div style={{ fontSize: 62, fontWeight: 700, lineHeight: 1.05, letterSpacing: -1.5 }}>
              {space?.name ?? "A space to book"}
            </div>
            <div style={{ display: "flex", gap: 10, fontSize: 22 }}>
              <span style={{ background: "rgba(255,255,255,0.16)", borderRadius: 999, padding: "10px 20px" }}>
                {space ? `${space.capacity} guests` : ""}
              </span>
              <span style={{ background: "rgba(255,255,255,0.16)", borderRadius: 999, padding: "10px 20px" }}>
                {space ? `${formatKobo(space.price_kobo)} / ${space.price_unit}` : ""}
              </span>
            </div>
          </div>
          <div style={{ fontSize: 22, opacity: 0.85 }}>
            {space?.instant_book ? "Instant book" : "Host approves"} · exact address after booking
          </div>
        </div>
        <div style={{ display: "flex", width: "42%", background: "#2a7a62", alignItems: "center", justifyContent: "center" }}>
          { }
          {space?.images[0] ? <img src={space.images[0].url} alt="" width={430} height={430} style={{ objectFit: "cover", borderRadius: 24 }} /> : null}
        </div>
      </div>
    ),
    size,
  );
}

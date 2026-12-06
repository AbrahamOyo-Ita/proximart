import { ImageResponse } from "next/og";
import { getPlaceDetail } from "@/features/detail/data.server";

export const size = { width: 1200, height: 630 };
export const contentType = "image/png";
export const alt = "A place on Proximart";

export default async function Image({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const data = await getPlaceDetail(id).catch(() => null);
  const place = data?.place;

  return new ImageResponse(
    (
      <div style={{ display: "flex", width: "100%", height: "100%", background: "#fbe9d1", fontFamily: "sans-serif" }}>
        <div style={{ display: "flex", flexDirection: "column", justifyContent: "space-between", width: "60%", padding: 56 }}>
          <div style={{ fontSize: 28, fontWeight: 700, color: "#0e4937" }}>Proximart Places</div>
          <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
            <div style={{ fontSize: 66, fontWeight: 700, lineHeight: 1.05, color: "#101a14", letterSpacing: -1.5 }}>
              {place?.name ?? "Somewhere local"}
            </div>
            <div style={{ fontSize: 26, color: "#5e6862" }}>{place?.address ?? "Calabar"}</div>
            <div style={{ display: "flex", gap: 10, fontSize: 22, color: "#0e4937" }}>
              <span style={{ background: "rgba(14,73,55,0.1)", borderRadius: 999, padding: "10px 20px" }}>
                ★ {place?.rating.toFixed(1) ?? "4.5"}
              </span>
              <span style={{ background: "rgba(14,73,55,0.1)", borderRadius: 999, padding: "10px 20px" }}>
                {place?.is_open_now ? "Open now" : "Closed now"}
              </span>
            </div>
          </div>
          <div style={{ fontSize: 22, color: "#5e6862" }}>proximart.ng</div>
        </div>
        <div style={{ display: "flex", width: "40%", alignItems: "center", justifyContent: "center" }}>
          { }
          {place ? <img src={place.image_url} alt="" width={400} height={400} style={{ objectFit: "cover", borderRadius: 24 }} /> : null}
        </div>
      </div>
    ),
    size,
  );
}

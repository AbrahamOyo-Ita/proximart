import { ImageResponse } from "next/og";
import { getItemDetail } from "@/features/detail/data.server";
import { formatKobo } from "@/components/detail/price-lines";

export const size = { width: 1200, height: 630 };
export const contentType = "image/png";
export const alt = "An item on Proximart";

export default async function Image({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const data = await getItemDetail(id).catch(() => null);
  const name = data ? (data.kind === "used" ? data.used!.title : data.product!.name) : "Proximart";
  const price = data ? (data.kind === "used" ? data.used!.price_kobo : data.product!.price_kobo) : 0;
  const image = data ? (data.kind === "used" ? data.used!.images[0] : data.product!.images[0]) : null;

  return new ImageResponse(
    (
      <div style={{ display: "flex", width: "100%", height: "100%", background: "#f7f8f6", fontFamily: "sans-serif" }}>
        <div style={{ display: "flex", flexDirection: "column", width: "55%", padding: 56, justifyContent: "space-between" }}>
          <div style={{ fontSize: 30, fontWeight: 700, color: "#0e4937" }}>Proximart</div>
          <div style={{ fontSize: 60, fontWeight: 700, lineHeight: 1.05, color: "#101a14", letterSpacing: -1.5 }}>
            {name}
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
            <div style={{ fontSize: 46, fontWeight: 700, color: "#101a14" }}>{formatKobo(price)}</div>
            <div style={{ fontSize: 24, color: "#5e6862" }}>Calabar · delivery or pickup</div>
          </div>
        </div>
        <div style={{ display: "flex", width: "45%", alignItems: "center", justifyContent: "center", background: "#eef6f2" }}>
          {image ? (
             
            <img src={image.url} alt="" width={480} height={480} style={{ objectFit: "cover", borderRadius: 24 }} />
          ) : null}
        </div>
      </div>
    ),
    size,
  );
}

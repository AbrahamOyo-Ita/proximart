import { ImageResponse } from "next/og";
import { formatIntegrityScore } from "@proximart/shared";
import { getStoreDetail } from "@/features/detail/data.server";

export const size = { width: 1200, height: 630 };
export const contentType = "image/png";
export const alt = "A store on Proximart";

export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const data = await getStoreDetail(slug).catch(() => null);
  const store = data?.store;

  return new ImageResponse(
    (
      <div style={{ display: "flex", width: "100%", height: "100%", background: "#eef6f2", fontFamily: "sans-serif", padding: 56, justifyContent: "space-between", flexDirection: "column" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 18 }}>
          {store ? (
             
            <img src={store.logo_url} alt="" width={96} height={96} style={{ borderRadius: 24, objectFit: "cover" }} />
          ) : null}
          <div style={{ display: "flex", flexDirection: "column" }}>
            <div style={{ fontSize: 30, fontWeight: 700, color: "#0e4937" }}>{store?.name ?? "Proximart store"}</div>
            <div style={{ fontSize: 22, color: "#5e6862" }}>{store?.tagline ?? ""}</div>
          </div>
        </div>
        <div style={{ display: "flex", gap: 12 }}>
          <span style={{ background: "#0e4937", color: "white", borderRadius: 999, padding: "12px 24px", fontSize: 24 }}>
            ★ {store?.rating.toFixed(1) ?? "4.6"}
          </span>
          <span style={{ background: "rgba(14,73,55,0.12)", borderRadius: 999, padding: "12px 24px", fontSize: 24, color: "#0e4937" }}>
            {store ? `${store.product_count} products` : ""}
          </span>
          <span style={{ background: "rgba(14,73,55,0.12)", borderRadius: 999, padding: "12px 24px", fontSize: 24, color: "#0e4937" }}>
            {store ? `Integrity ${formatIntegrityScore(store.integrity_score)}` : ""}
          </span>
        </div>
        <div style={{ fontSize: 22, color: "#5e6862" }}>proximart.ng · Calabar</div>
      </div>
    ),
    size,
  );
}

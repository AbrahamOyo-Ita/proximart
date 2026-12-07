import { ImageResponse } from "next/og";
import { PROFESSIONAL_CATEGORY_LABELS, formatIntegrityScore } from "@proximart/shared";
import { getProfessionalDetail } from "@/features/detail/data.server";

export const size = { width: 1200, height: 630 };
export const contentType = "image/png";
export const alt = "A professional on Proximart";

/**
 * The share card. It answers the three questions someone asks before tapping a
 * link from WhatsApp: who is this, are they any good, and what does it cost.
 */
export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const data = await getProfessionalDetail(slug).catch(() => null);
  const professional = data?.professional;
  const name = professional?.display_name ?? "Proximart";
  const category = professional ? PROFESSIONAL_CATEGORY_LABELS[professional.category] : "Verified local services";
  const area = data?.area?.name ?? "Calabar";

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          background: "linear-gradient(135deg, #0e4937 0%, #2a7a62 55%, #72bf00 140%)",
          color: "white",
          padding: 64,
          fontFamily: "sans-serif",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 16, fontSize: 28, opacity: 0.9 }}>
          <span style={{ fontWeight: 700, letterSpacing: -0.5 }}>Proximart</span>
          <span style={{ opacity: 0.6 }}>·</span>
          <span>{area}, Nigeria</span>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
          <div style={{ fontSize: 74, fontWeight: 700, lineHeight: 1.05, letterSpacing: -2 }}>{name}</div>
          <div style={{ fontSize: 34, opacity: 0.9 }}>{category}</div>
          {professional ? (
            <div style={{ display: "flex", gap: 14, marginTop: 8 }}>
              <div
                style={{
                  display: "flex",
                  background: "rgba(255,255,255,0.16)",
                  borderRadius: 999,
                  padding: "12px 24px",
                  fontSize: 26,
                }}
              >
                ★ {professional.rating.toFixed(1)} · {professional.review_count} reviews
              </div>
              <div
                style={{
                  display: "flex",
                  background: "rgba(255,255,255,0.16)",
                  borderRadius: 999,
                  padding: "12px 24px",
                  fontSize: 26,
                }}
              >
                Integrity {formatIntegrityScore(professional.integrity_score)}
              </div>
            </div>
          ) : null}
        </div>

        <div style={{ display: "flex", alignItems: "flex-end", justifyContent: "space-between" }}>
          {professional ? (
            <div style={{ fontSize: 30 }}>
              From ₦{Math.round(professional.starting_price_kobo / 100).toLocaleString("en-NG")}
            </div>
          ) : (
            <div />
          )}
          <div style={{ fontSize: 24, opacity: 0.85 }}>proximart.ng</div>
        </div>
      </div>
    ),
    size,
  );
}

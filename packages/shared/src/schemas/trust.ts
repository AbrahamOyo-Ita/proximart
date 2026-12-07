import { z } from "zod";
import { percentSchema, scoreSchema } from "./common";

/**
 * Integrity Score — 0 to 100. Public, explained, and never a black box.
 * The breakdown is what the Integrity sheet renders, so it must add up:
 * sum(weight × points / 100) === score.
 */
export const integrityBandSchema = z.enum(["building", "fair", "strong", "excellent"]);
export type IntegrityBand = z.infer<typeof integrityBandSchema>;

export const integrityComponentSchema = z.object({
  key: z.enum([
    "verification",
    "completed_jobs",
    "review_quality",
    "resolution_rate",
    "responsiveness",
    "tenure",
  ]),
  label: z.string(),
  description: z.string(),
  /** Share of the total score this component can contribute, 0-100. */
  weight: percentSchema,
  /** 0-100 performance inside this component. */
  points: percentSchema,
});

export type IntegrityComponent = z.infer<typeof integrityComponentSchema>;

export const integrityBreakdownSchema = z.object({
  score: scoreSchema,
  band: integrityBandSchema,
  components: z.array(integrityComponentSchema),
  updated_at: z.string(),
  /** Plain-language sentence shown at the top of the sheet. */
  summary: z.string(),
});

export type IntegrityBreakdown = z.infer<typeof integrityBreakdownSchema>;

export const INTEGRITY_BANDS: Record<
  IntegrityBand,
  { label: string; range: string; blurb: string; tone: "danger" | "warning" | "success" | "brand" }
> = {
  building: {
    label: "Building",
    range: "0–49",
    blurb: "New or inconsistent track record. Trade with care and use Proximart Pay.",
    tone: "danger",
  },
  fair: {
    label: "Fair",
    range: "50–69",
    blurb: "Some history on Proximart, with room to improve.",
    tone: "warning",
  },
  strong: {
    label: "Strong",
    range: "70–84",
    blurb: "Reliable history: jobs completed, reviews holding up, disputes resolved.",
    tone: "success",
  },
  excellent: {
    label: "Excellent",
    range: "85–100",
    blurb: "Top tier on Proximart: verified, consistently reviewed, few disputes.",
    tone: "brand",
  },
};

/** "74/100", or "New provider" when there is no score yet. Never prints a made-up number. */
export function formatIntegrityScore(score: number | null | undefined): string {
  return score === null || score === undefined ? "New provider" : `${score}/100`;
}

export function bandForScore(score: number): IntegrityBand {
  if (score >= 85) return "excellent";
  if (score >= 70) return "strong";
  if (score >= 50) return "fair";
  return "building";
}

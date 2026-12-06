import { DEMO_NOW } from "./random";
import { bandForScore, type IntegrityBreakdown, type IntegrityComponent } from "@proximart/shared";

/**
 * Integrity breakdown, derived deterministically from the stored score. The
 * backend will store the real component points; until then this keeps the sheet
 * honest — the weighted components always sum back to the score shown in the
 * ring, so the explanation cannot contradict the number.
 */
const WEIGHTS: {
  key: IntegrityComponent["key"];
  label: string;
  description: string;
  weight: number;
}[] = [
  {
    key: "verification",
    label: "Verification",
    description: "How many checks (phone, ID, business, category, field) have been completed.",
    weight: 20,
  },
  {
    key: "completed_jobs",
    label: "Completed jobs",
    description: "Jobs finished on Proximart, weighted towards recent months.",
    weight: 25,
  },
  {
    key: "review_quality",
    label: "Review quality",
    description: "Average rating and consistency, counting only verified transactions.",
    weight: 25,
  },
  {
    key: "resolution_rate",
    label: "Resolution rate",
    description: "Share of disputes resolved without escalation, and how quickly.",
    weight: 15,
  },
  {
    key: "responsiveness",
    label: "Responsiveness",
    description: "How fast messages and quote requests are answered.",
    weight: 10,
  },
  {
    key: "tenure",
    label: "Time on Proximart",
    description: "How long the account has been active and trading.",
    weight: 5,
  },
];

/** Stable small offset per component, so the same subject always looks the same. */
function offsetFor(seed: string, key: string): number {
  let hash = 0;
  const input = `${seed}:${key}`;
  for (let index = 0; index < input.length; index += 1) {
    hash = (hash * 31 + input.charCodeAt(index)) % 100_000;
  }
  return (hash % 25) - 12;
}

export function buildIntegrityBreakdown(
  subjectId: string,
  score: number,
  updatedAt = DEMO_NOW,
): IntegrityBreakdown {
  const clamped = Math.max(0, Math.min(100, Math.round(score)));
  const balancing = WEIGHTS[1]!;
  let points = WEIGHTS.map((component) => ({
    ...component,
    points: Math.max(0, Math.min(100, clamped + offsetFor(subjectId, component.key))),
  }));

  const weighted = (list: typeof points) =>
    Math.round(
      list.reduce((total, component) => total + component.weight * component.points, 0) / 100,
    );

  // Push the difference into "Completed jobs" until the weighted total matches.
  let total = weighted(points);
  let guard = 0;
  while (total !== clamped && guard < 40) {
    const step = total < clamped ? 1 : -1;
    const jobs = points.find((component) => component.key === balancing.key);
    if (!jobs) break;
    const next = jobs.points + step;
    if (next < 0 || next > 100) break;
    points = points.map((component) =>
      component.key === balancing.key ? { ...component, points: next } : component,
    );
    total = weighted(points);
    guard += 1;
  }

  const band = bandForScore(clamped);

  return {
    score: total === clamped ? clamped : total,
    band,
    components: points,
    updated_at: updatedAt,
    summary:
      band === "excellent"
        ? "A long, clean track record on Proximart: verified, well reviewed, and few disputes."
        : band === "strong"
          ? "A reliable history with real completed work and reviews from paid transactions."
          : band === "fair"
            ? "Some history on Proximart. Check recent reviews and agree the price in chat first."
            : "New or thin history. Use Proximart Pay so your money is protected by the Resolution Centre.",
  };
}

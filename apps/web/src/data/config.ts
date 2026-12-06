import { env } from "@/lib/env";

/**
 * Mock network characteristics. Latency and failures are here, not sprinkled in
 * the repos, so the whole data layer behaves like a real API — including the
 * unhappy paths that the UI must handle.
 */
export const dataConfig = {
  source: env.dataSource,
  /** Simulated round-trip: 300–900ms, exactly as specified. */
  latencyMs: { min: 300, max: 900 },
  /** 3% of calls fail. Set NEXT_PUBLIC_MOCK_FAILURE_RATE=0 to switch off. */
  failureRate: env.mockFailureRate,
  showDemoBadge: env.showDemoBadge,
  /** Fixed clock so seeded dates never drift between server and client. */
  now: "2026-11-15T09:00:00.000Z",
} as const;

export type DataConfig = typeof dataConfig;

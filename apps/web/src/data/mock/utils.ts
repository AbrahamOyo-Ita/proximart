import { RepoError, type CursorPage } from "@proximart/shared";
import { dataConfig } from "../config";

/**
 * Every mock call goes through here, which is what makes the mock honest: real
 * latency, real failure paths, real retries. The UI cannot "work only when the
 * network is perfect" because this network never is.
 */

export function latencyMs(): number {
  const { min, max } = dataConfig.latencyMs;
  return Math.round(min + Math.random() * (max - min));
}

export function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

const FAILURES = [
  () => new RepoError("network", "Network request failed. Check your connection.", true),
  () => new RepoError("timeout", "The request took too long. Try again.", true),
  () => new RepoError("server", "Proximart is having a moment. Please retry.", true),
];

/**
 * Random failure is disabled during SSR and tests: a 3% dice roll on the server
 * would turn into hydration mismatches, and tests must be deterministic.
 */
function shouldFail(): boolean {
  if (dataConfig.failureRate <= 0) return false;
  if (typeof window === "undefined") return false;
  if (process.env.NODE_ENV === "test") return false;
  return Math.random() < dataConfig.failureRate;
}

export async function simulate<T>(work: () => T, options: { latency?: number } = {}): Promise<T> {
  await sleep(options.latency ?? latencyMs());
  if (shouldFail()) {
    const makeError = FAILURES[Math.floor(Math.random() * FAILURES.length)] ?? FAILURES[0]!;
    throw makeError();
  }
  return work();
}

export function notFound(what: string): RepoError {
  return new RepoError("not_found", `${what} not found`, false);
}

/** Opaque cursor: "o:<offset>". Easier to debug than base64 and still opaque. */
export function encodeCursor(offset: number): string {
  return `o:${offset}`;
}

export function decodeCursor(cursor: string | null | undefined): number {
  if (!cursor) return 0;
  const [, raw] = cursor.split(":");
  const parsed = Number(raw);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : 0;
}

export function paginate<T>(
  items: T[],
  cursor: string | null | undefined,
  limit: number,
): CursorPage<T> {
  const offset = decodeCursor(cursor);
  const slice = items.slice(offset, offset + limit);
  const next = offset + limit < items.length ? encodeCursor(offset + limit) : null;
  return { items: slice, next_cursor: next, total: items.length };
}

export function matchesQuery(
  haystack: (string | null | undefined)[],
  query: string | undefined,
): boolean {
  const needle = query?.trim().toLowerCase();
  if (!needle) return true;
  return haystack.some((value) => value?.toLowerCase().includes(needle));
}

/** Human-friendly "Starting from" ordering used by several repos. */
export function byRatingDesc<T extends { rating: number }>(a: T, b: T): number {
  return b.rating - a.rating;
}

/**
 * Deterministic pseudo-randomness. Same seed → same dataset on the server, in
 * the browser and in tests, which is what keeps hydration stable and snapshots
 * meaningful. Never use Math.random() in seed data.
 */

/**
 * The demo world's "now". Every seeded date is derived from this one constant so
 * the mock dataset is identical on the server, in the browser and in tests —
 * and so the demo stays coherent: deals are live, bookings are upcoming.
 * Change this single value to move the whole demo timeline.
 */
export const DEMO_NOW = "2026-12-06T09:00:00.000Z";

export function mulberry32(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function createRng(seed: number) {
  const rng = mulberry32(seed);

  return {
    next: rng,
    /** Integer in [min, max] inclusive. */
    int(min: number, max: number): number {
      return Math.floor(rng() * (max - min + 1)) + min;
    },
    /** Float rounded to 1dp, useful for ratings. */
    rating(min = 3.6, max = 5): number {
      return Math.round((rng() * (max - min) + min) * 10) / 10;
    },
    float(min: number, max: number): number {
      return rng() * (max - min) + min;
    },
    pick<T>(items: readonly T[]): T {
      const item = items[Math.floor(rng() * items.length)];
      if (item === undefined) {
        throw new RangeError("pick() received an empty array");
      }
      return item;
    },
    /** Picks n distinct items (or all of them when n exceeds the pool). */
    pickMany<T>(items: readonly T[], n: number): T[] {
      const pool = [...items];
      const out: T[] = [];
      const count = Math.min(n, pool.length);
      for (let index = 0; index < count; index += 1) {
        const [taken] = pool.splice(Math.floor(rng() * pool.length), 1);
        if (taken !== undefined) out.push(taken);
      }
      return out;
    },
    chance(probability: number): boolean {
      return rng() < probability;
    },
    /** Picks from a weighted list: [[value, weight], …]. */
    weighted<T>(entries: readonly (readonly [T, number])[]): T {
      const total = entries.reduce((sum, [, weight]) => sum + weight, 0);
      let target = rng() * total;
      for (const [value, weight] of entries) {
        target -= weight;
        if (target <= 0) return value;
      }
      const last = entries[entries.length - 1];
      if (!last) throw new RangeError("weighted() received an empty array");
      return last[0];
    },
  };
}

export type Rng = ReturnType<typeof createRng>;

const HEX = "0123456789abcdef";

/** Deterministic v4-shaped UUIDs, so Zod's z.uuid() accepts every seeded id. */
export function createIdFactory(seed: number) {
  const rng = mulberry32(seed);
  return function nextId(): string {
    const bytes = Array.from({ length: 16 }, () => Math.floor(rng() * 256));
    bytes[6] = (bytes[6]! & 0x0f) | 0x40;
    bytes[8] = (bytes[8]! & 0x3f) | 0x80;
    const hex = bytes.map((byte) => HEX[byte >> 4]! + HEX[byte & 0x0f]!).join("");
    return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
  };
}

/** Days offset from the fixed seed clock, as an ISO string. */
export function daysFrom(baseIso: string, days: number, hours = 0): string {
  const date = new Date(baseIso);
  date.setUTCDate(date.getUTCDate() + days);
  date.setUTCHours(date.getUTCHours() + hours);
  return date.toISOString();
}

export function slugify(input: string): string {
  return input
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^a-z0-9\s-]/g, "")
    .trim()
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-");
}

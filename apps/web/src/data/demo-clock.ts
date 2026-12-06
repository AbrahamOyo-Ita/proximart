import { formatDay } from "@/lib/dates";
import { DEMO_NOW } from "./mock/random";

/**
 * The demo world runs on a fixed clock so the server and the browser render the
 * same string. Anything that would tick (countdowns, "closes in 20 min") is
 * derived from DEMO_NOW rather than `new Date()`, which keeps hydration exact
 * and the demo coherent with its seeded data.
 */
export const DEMO_DATE = new Date(DEMO_NOW);

/** "2d 4h left", "6h left", "Ends today", "Ended". */
export function dealCountdown(endsAtIso: string, now: Date = DEMO_DATE): string {
  const ends = new Date(endsAtIso);
  if (Number.isNaN(ends.getTime())) return "Limited time";
  const diff = ends.getTime() - now.getTime();
  if (diff <= 0) return "Ended";
  const hours = Math.floor(diff / 3_600_000);
  if (hours < 1) return "Ends in under an hour";
  if (hours < 24) return `${hours}h left`;
  const days = Math.floor(hours / 24);
  if (days === 1) return "1 day left";
  return `${days} days left`;
}

/**
 * A deterministic "next free weekend" for a space. Real availability will come
 * from the booking calendar; until then the same space always shows the same
 * window, so screenshots and tests stay stable.
 */
export function nextFreeWeekend(seed: string, now: Date = DEMO_DATE): string {
  let hash = 0;
  for (let index = 0; index < seed.length; index += 1) {
    hash = (hash * 31 + seed.charCodeAt(index)) % 9973;
  }
  // 0 = this coming weekend, 1 = the one after.
  const offsetDays = 6 - now.getDay() + (hash % 2) * 7;
  const saturday = new Date(now);
  saturday.setDate(now.getDate() + offsetDays);
  const sunday = new Date(saturday);
  sunday.setDate(saturday.getDate() + 1);
  // "Sat 12 Dec" → "Sat 12"
  const shortDay = (iso: string) => formatDay(iso).split(" ").slice(0, 2).join(" ");
  return `Free ${shortDay(saturday.toISOString())} – ${shortDay(sunday.toISOString())}`;
}

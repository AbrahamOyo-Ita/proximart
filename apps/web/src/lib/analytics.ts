/**
 * Typed analytics shim.
 *
 * There is no analytics vendor wired up yet — this module buffers events and,
 * in development, logs them. When the backend lands, `track` becomes a single
 * POST to /api/events and every call site keeps working unchanged. It is
 * deliberately not a fake "it works" implementation: nothing is sent anywhere
 * today, and every event name is enumerated so the eventual schema is reviewed.
 */
export type AnalyticsEvent =
  | { name: "page_view"; path: string }
  | { name: "city_changed"; city: string; area?: string }
  | { name: "search_opened" }
  | { name: "search_submitted"; surface: string; term_length: number }
  | { name: "hero_index_opened"; entry: string }
  | { name: "listing_viewed"; kind: string; id: string }
  | { name: "add_to_cart"; product_id: string; quantity: number }
  | { name: "begin_checkout"; item_count: number; total_kobo: number }
  | { name: "booking_started"; professional_id: string }
  | { name: "bill_selected"; provider: string; category: string }
  | { name: "role_preview_changed"; role: string }
  | { name: "error_shown"; surface: string; code?: string };

type QueuedEvent = AnalyticsEvent & { ts: string };

const queue: QueuedEvent[] = [];
const MAX_QUEUE = 50;

export function track(event: AnalyticsEvent): void {
  const record: QueuedEvent = { ...event, ts: new Date().toISOString() };
  queue.push(record);
  if (queue.length > MAX_QUEUE) queue.shift();

  if (process.env.NODE_ENV === "development") {
    // eslint-disable-next-line no-console
    console.info("[analytics]", record.name, record);
  }
}

/** Exposed for tests and for the eventual transport. Returns a copy. */
export function drainEvents(): QueuedEvent[] {
  return queue.splice(0, queue.length);
}

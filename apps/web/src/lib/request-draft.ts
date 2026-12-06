import type { RequestDraft } from "@proximart/shared";
import { idb } from "./idb";

/**
 * The request wizard's draft, on the device.
 *
 * One key: a person writes one request at a time. Photos are already compressed
 * before they get here, so six of them fit comfortably in IndexedDB — which is
 * also why this is not localStorage.
 */
const KEY = "request:draft";

export async function getDraft(): Promise<RequestDraft | null> {
  const stored = await idb.get<RequestDraft>(KEY);
  if (!stored || typeof stored !== "object" || !("stage" in stored)) return null;
  return stored;
}

export async function saveDraft(draft: RequestDraft): Promise<void> {
  await idb.set(KEY, draft);
}

export async function clearDraft(): Promise<void> {
  await idb.delete(KEY);
}

// Paystack webhook. Verifies x-paystack-signature (HMAC SHA-512 of the raw body with the
// secret key), stores the event once, re-verifies charges with Paystack and applies them.
// Duplicates return 200 without work. Unsigned requests are stored without their body.
import { env, hmacSha512Hex, json, sameSecret, serviceClient, sha256Hex, verifyAndApply } from "../_shared/money.ts";

Deno.serve(async (req) => {
  if (req.method !== "POST") return json({ error: "method not allowed" }, 405);
  const raw = await req.text();
  const expected = await hmacSha512Hex(env("PAYSTACK_SECRET_KEY"), raw);
  const valid = sameSecret(req.headers.get("x-paystack-signature") ?? "", expected);
  let event: { event?: string; data?: { id?: number | string; reference?: string } } | null = null;
  try { event = JSON.parse(raw); } catch { event = null; }
  const db = serviceClient();
  const hash = await sha256Hex(raw);
  const eventId = `${event?.event ?? "unknown"}:${event?.data?.id ?? hash}`;

  const { data: isNew, error } = await db.rpc("record_webhook_event", {
    p_provider: "paystack", p_event_id: eventId, p_event_type: event?.event ?? "unknown",
    p_signature_valid: valid, p_payload_hash: hash, p_payload: valid ? event : null,
  });
  if (error) return json({ error: "could not store event" }, 500); // Paystack retries
  if (!valid) return json({ error: "invalid signature" }, 401);
  if (!isNew) return json({ received: true, duplicate: true });

  let failure: string | null = null;
  if ((event?.event === "charge.success" || event?.event === "charge.failed") && event.data?.reference) {
    const result = await verifyAndApply(db, event.data.reference, eventId);
    if (!result.ok) failure = result.message.slice(0, 200);
  }
  // Transfers and refunds are confirmed by the money worker's polling, which reads the
  // final state from Paystack directly.
  await db.rpc("mark_webhook_processed", { p_provider: "paystack", p_event_id: eventId, p_failure_code: failure });
  return json({ received: true });
});

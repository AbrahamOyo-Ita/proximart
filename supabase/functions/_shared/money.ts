// Shared helpers for the money Edge Functions. Secrets come from the function environment
// (`supabase secrets set`), never from the repository.
import { createClient, type SupabaseClient } from "npm:@supabase/supabase-js@2";

export function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });
}

export function sameSecret(a: string, b: string): boolean {
  const x = new TextEncoder().encode(a);
  const y = new TextEncoder().encode(b);
  let diff = x.length ^ y.length;
  for (let i = 0; i < Math.max(x.length, y.length); i++) diff |= (x[i] ?? 0) ^ (y[i] ?? 0);
  return diff === 0;
}

export function env(name: string): string {
  const value = Deno.env.get(name);
  if (!value) throw new Error(`missing environment variable ${name}`);
  return value;
}

export function serviceClient(): SupabaseClient {
  return createClient(env("SUPABASE_URL"), env("SUPABASE_SERVICE_ROLE_KEY"), {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

export type PaystackResult<T> = { ok: true; data: T } | { ok: false; message: string };

export async function paystack<T>(path: string, init: { method?: string; body?: unknown } = {}): Promise<PaystackResult<T>> {
  const response = await fetch(`https://api.paystack.co${path}`, {
    method: init.method ?? "GET",
    headers: { Authorization: `Bearer ${env("PAYSTACK_SECRET_KEY")}`, "Content-Type": "application/json" },
    body: init.body === undefined ? undefined : JSON.stringify(init.body),
    signal: AbortSignal.timeout(15000),
  });
  const payload = (await response.json().catch(() => null)) as { status?: boolean; message?: string; data?: T } | null;
  if (!response.ok || !payload?.status || payload.data === undefined) {
    return { ok: false, message: payload?.message ?? `Paystack HTTP ${response.status}` };
  }
  return { ok: true, data: payload.data };
}

export async function hmacSha512Hex(secret: string, body: string): Promise<string> {
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(secret), { name: "HMAC", hash: "SHA-512" },
    false, ["sign"]);
  const signature = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(body));
  return [...new Uint8Array(signature)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

export async function sha256Hex(body: string): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(body));
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

type VerifiedCharge = {
  id: number; status: string; reference: string; amount: number; currency: string; channel: string | null;
  authorization?: { signature?: string | null; last4?: string | null } | null;
};

// Re-verifies a charge with Paystack and applies the verified result. Never trusts the
// webhook body or the browser for status or amount.
export async function verifyAndApply(db: SupabaseClient, reference: string, eventId: string | null):
  Promise<{ ok: true; status: string } | { ok: false; message: string }> {
  const verified = await paystack<VerifiedCharge>(`/transaction/verify/${encodeURIComponent(reference)}`);
  if (!verified.ok) return { ok: false, message: verified.message };
  const charge = verified.data;
  const status = charge.status === "success" ? "successful"
    : charge.status === "failed" ? "failed" : charge.status === "abandoned" ? "abandoned" : null;
  if (!status) return { ok: true, status: `still ${charge.status}` };
  const { data, error } = await db.rpc("apply_payment_result", {
    p_reference: charge.reference, p_status: status, p_amount_kobo: charge.amount, p_currency: charge.currency,
    p_provider_reference: String(charge.id), p_channel: charge.channel,
    p_card_signature: charge.authorization?.signature ?? null, p_card_last4: charge.authorization?.last4 ?? null,
    p_provider_event_id: eventId,
  });
  if (error) return { ok: false, message: error.message };
  return { ok: true, status: String(data) };
}

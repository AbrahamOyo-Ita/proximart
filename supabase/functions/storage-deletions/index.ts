// Removes files queued on the `storage_deletions` pgmq queue (see migration
// 20261207100853_b5_storage_worker.sql). Called by pg_cron through pg_net with the
// x-worker-secret header; it is not a user-facing endpoint, so JWT checks are off and
// the shared secret is required instead.
import { createClient } from "npm:@supabase/supabase-js@2";

type Claimed = { msg_id: number; bucket: string; path: string };

const MAX_ROUNDS = 5;
const BATCH = 50;

function sameSecret(a: string, b: string): boolean {
  const x = new TextEncoder().encode(a);
  const y = new TextEncoder().encode(b);
  let diff = x.length ^ y.length;
  for (let i = 0; i < Math.max(x.length, y.length); i++) diff |= (x[i] ?? 0) ^ (y[i] ?? 0);
  return diff === 0;
}

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });
}

Deno.serve(async (req) => {
  if (req.method !== "POST") return json({ error: "method not allowed" }, 405);
  const secret = Deno.env.get("STORAGE_WORKER_SECRET");
  if (!secret || !sameSecret(req.headers.get("x-worker-secret") ?? "", secret)) {
    return json({ error: "unauthorised" }, 401);
  }
  const url = Deno.env.get("SUPABASE_URL");
  const key = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (!url || !key) return json({ error: "function environment incomplete" }, 500);
  const db = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });

  let deleted = 0;
  let failed = 0;
  for (let round = 0; round < MAX_ROUNDS; round++) {
    const { data, error } = await db.rpc("claim_storage_deletions", { p_batch: BATCH });
    if (error) return json({ error: "claim failed", detail: error.message, deleted, failed }, 500);
    const batch = (data ?? []) as Claimed[];
    if (batch.length === 0) break;

    const byBucket = new Map<string, Claimed[]>();
    for (const item of batch) byBucket.set(item.bucket, [...(byBucket.get(item.bucket) ?? []), item]);

    for (const [bucket, items] of byBucket) {
      // remove() succeeds for paths that are already gone, so a retry is safe.
      const { error: removeError } = await db.storage.from(bucket).remove(items.map((i) => i.path));
      if (removeError) {
        failed += items.length; // left on the queue; visible again after 5 minutes
        continue;
      }
      for (const item of items) {
        const { error: ackError } = await db.rpc("ack_storage_deletion", { p_msg_id: item.msg_id });
        if (ackError) failed += 1;
        else deleted += 1;
      }
    }
  }
  return json({ deleted, failed });
});

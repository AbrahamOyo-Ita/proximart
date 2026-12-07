// Refunds and payouts. Called by pg_cron through pg_net with x-worker-secret.
// Refunds: approved -> Paystack refund -> succeeded/failed, polling while Paystack processes.
// Payouts: due settlements -> Paystack transfer (reference = settlement reference, so a
// retry can never pay twice) -> paid/failed, polling pending transfers.
import { env, json, paystack, sameSecret, serviceClient } from "../_shared/money.ts";

type ClaimedRefund = { refund_id: string; payment_reference: string; provider_reference: string | null; amount_kobo: number };
type ClaimedSettlement = { settlement_id: string; reference: string; payee_id: string; amount_kobo: number; recipient_code: string };

Deno.serve(async (req) => {
  if (req.method !== "POST") return json({ error: "method not allowed" }, 405);
  if (!sameSecret(req.headers.get("x-worker-secret") ?? "", env("MONEY_WORKER_SECRET"))) {
    return json({ error: "unauthorised" }, 401);
  }
  const db = serviceClient();
  const summary = { refunds_started: 0, refunds_done: 0, payouts_started: 0, payouts_done: 0, errors: [] as string[] };

  // 1. Start approved refunds.
  const { data: refunds, error: refundError } = await db.rpc("claim_refunds", { p_limit: 20 });
  if (refundError) summary.errors.push(`claim_refunds: ${refundError.message}`);
  for (const refund of (refunds ?? []) as ClaimedRefund[]) {
    const result = await paystack<{ id: number; status: string }>("/refund", {
      method: "POST", body: { transaction: refund.payment_reference, amount: refund.amount_kobo },
    });
    summary.refunds_started += 1;
    if (!result.ok) {
      await db.rpc("apply_refund_result", { p_refund_id: refund.refund_id, p_status: "failed",
        p_provider_reference: null, p_reason: result.message });
      continue;
    }
    if (result.data.status === "processed") {
      await db.rpc("apply_refund_result", { p_refund_id: refund.refund_id, p_status: "succeeded",
        p_provider_reference: String(result.data.id) });
      summary.refunds_done += 1;
    } else {
      await db.rpc("note_refund_provider_reference", { p_refund_id: refund.refund_id,
        p_provider_reference: String(result.data.id) });
    }
  }

  // 2. Poll refunds Paystack is still processing.
  const { data: pendingRefunds } = await db.from("refunds").select("id, provider_reference")
    .eq("status", "processing").not("provider_reference", "is", null).limit(50);
  for (const refund of pendingRefunds ?? []) {
    const result = await paystack<{ status: string }>(`/refund/${refund.provider_reference}`);
    if (!result.ok) continue;
    if (result.data.status === "processed" || result.data.status === "failed") {
      await db.rpc("apply_refund_result", { p_refund_id: refund.id,
        p_status: result.data.status === "processed" ? "succeeded" : "failed",
        p_provider_reference: refund.provider_reference, p_reason: `Paystack ${result.data.status}` });
      summary.refunds_done += 1;
    }
  }

  // 3. Start payouts for due settlements.
  const { data: settlements, error: settlementError } = await db.rpc("claim_due_settlements", { p_limit: 50 });
  if (settlementError) summary.errors.push(`claim_due_settlements: ${settlementError.message}`);
  for (const s of (settlements ?? []) as ClaimedSettlement[]) {
    const result = await paystack<{ status: string; transfer_code: string }>("/transfer", {
      method: "POST",
      body: { source: "balance", amount: s.amount_kobo, recipient: s.recipient_code, reference: s.reference,
        reason: `Proximart payout ${s.reference}` },
    });
    summary.payouts_started += 1;
    if (!result.ok) {
      await db.rpc("apply_settlement_result", { p_settlement_id: s.settlement_id, p_status: "failed",
        p_provider_reference: null, p_reason: result.message });
    } else if (result.data.status === "success") {
      await db.rpc("apply_settlement_result", { p_settlement_id: s.settlement_id, p_status: "paid",
        p_provider_reference: result.data.transfer_code });
      summary.payouts_done += 1;
    }
    // pending / otp: left processing and polled below.
  }

  // 4. Poll transfers still processing.
  const { data: pendingPayouts } = await db.from("settlements").select("id, reference")
    .eq("status", "processing").limit(50);
  for (const s of pendingPayouts ?? []) {
    const result = await paystack<{ status: string; transfer_code: string }>(`/transfer/verify/${encodeURIComponent(s.reference)}`);
    if (!result.ok) continue;
    if (result.data.status === "success" || result.data.status === "failed" || result.data.status === "reversed") {
      await db.rpc("apply_settlement_result", { p_settlement_id: s.id,
        p_status: result.data.status === "success" ? "paid" : "failed",
        p_provider_reference: result.data.transfer_code, p_reason: `Paystack ${result.data.status}` });
      summary.payouts_done += 1;
    }
  }
  return json(summary);
});

// POST { kind, transaction_id, idempotency_key } with the user's access token.
// Prices the item in the database, starts a Paystack checkout and returns its URL.
// Success is shown to the user only after the webhook has verified the charge.
import { env, json, paystack, serviceClient, verifyAndApply } from "../_shared/money.ts";

const KINDS = new Set(["booking", "order", "rental", "space_booking"]);

Deno.serve(async (req) => {
  if (req.method !== "POST") return json({ error: "method not allowed" }, 405);
  const token = (req.headers.get("Authorization") ?? "").replace(/^Bearer\s+/i, "");
  if (!token) return json({ error: "sign in required" }, 401);
  const db = serviceClient();
  const { data: userData, error: userError } = await db.auth.getUser(token);
  if (userError || !userData.user) return json({ error: "sign in required" }, 401);
  const user = userData.user;

  const body = (await req.json().catch(() => null)) as
    { kind?: string; transaction_id?: string; idempotency_key?: string; action?: string; reference?: string } | null;

  // The client may ask for a status check after checkout closes; the server re-verifies.
  if (body?.action === "verify" && typeof body.reference === "string") {
    const { data: owned } = await db.from("payments").select("id").eq("reference", body.reference)
      .eq("payer_id", user.id).maybeSingle();
    if (!owned) return json({ error: "payment not found" }, 404);
    const result = await verifyAndApply(db, body.reference, null);
    return result.ok ? json({ status: result.status }) : json({ error: result.message }, 502);
  }

  if (!body || !KINDS.has(body.kind ?? "") || typeof body.transaction_id !== "string"
    || typeof body.idempotency_key !== "string") {
    return json({ error: "kind, transaction_id and idempotency_key are required" }, 400);
  }
  if (!user.email) return json({ error: "Add an email address to your account to pay by card or transfer." }, 422);

  const { data: intent, error } = await db.rpc("create_payment_intent", {
    p_payer_id: user.id, p_kind: body.kind, p_transaction_id: body.transaction_id,
    p_idempotency_key: body.idempotency_key,
  });
  if (error) return json({ error: error.message, code: error.code }, error.code === "P0002" ? 404 : 409);
  const payment = intent as { payment_id: string; reference: string; amount_kobo: number; status: string };
  if (payment.status !== "created" && payment.status !== "pending") {
    return json({ reference: payment.reference, status: payment.status });
  }

  const init = await paystack<{ authorization_url: string; access_code: string; reference: string }>(
    "/transaction/initialize", {
      method: "POST",
      body: {
        email: user.email, amount: payment.amount_kobo, currency: "NGN", reference: payment.reference,
        callback_url: Deno.env.get("PAYMENT_CALLBACK_URL") ?? undefined,
        metadata: { payment_id: payment.payment_id, kind: body.kind },
      },
    });
  // A repeat initialise for the same reference is refused by Paystack; the earlier
  // checkout is still valid, so report the pending state instead of failing the payment.
  if (!init.ok && payment.status === "pending") return json({ reference: payment.reference, status: "pending" });
  await db.rpc("mark_payment_initialised", {
    p_payment_id: payment.payment_id, p_ok: init.ok, p_reason: init.ok ? null : init.message,
  });
  if (!init.ok) return json({ error: "Checkout could not start. Nothing was charged.", detail: init.message }, 502);
  return json({
    reference: payment.reference, amount_kobo: payment.amount_kobo, status: "pending",
    authorization_url: init.data.authorization_url, access_code: init.data.access_code,
    public_key: env("PAYSTACK_PUBLIC_KEY"),
  });
});

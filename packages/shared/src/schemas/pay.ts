import { z } from "zod";
import { isoDateSchema, koboSchema, uuidSchema } from "./common";

export const billCategorySchema = z.enum(["airtime", "data", "electricity", "tv"]);
export type BillCategory = z.infer<typeof billCategorySchema>;

export const billNetworkSchema = z.enum([
  "mtn",
  "airtel",
  "glo",
  "9mobile",
  "phcn",
  "dstv",
  "gotv",
  "startimes",
]);
export type BillNetwork = z.infer<typeof billNetworkSchema>;

export const billProductSchema = z.object({
  id: uuidSchema,
  provider: billNetworkSchema,
  provider_name: z.string(),
  category: billCategorySchema,
  name: z.string(),
  description: z.string(),
  /** Null for products where the customer chooses the amount (airtime, electricity). */
  amount_kobo: koboSchema.nullable(),
  data_size: z.string().nullable(),
  validity_days: z.int().positive().nullable(),
  discount_percent: z.number().min(0).max(20),
  is_demo: z.literal(true),
});

export type BillProduct = z.infer<typeof billProductSchema>;

/**
 * What a customer actually sees: "Processing" while the switch answers,
 * "Pending confirmation" when the provider timed out but money moved, and
 * "Refunded" when it will not complete.
 */
export const payStatusSchema = z.enum([
  "processing",
  "pending_confirmation",
  "successful",
  "failed",
  "refunded",
]);
export type PayStatus = z.infer<typeof payStatusSchema>;

export const billPurchaseStatusSchema = payStatusSchema;

export const billPurchaseSchema = z.object({
  id: uuidSchema,
  user_id: uuidSchema,
  bill_product_id: uuidSchema,
  provider_name: z.string(),
  product_name: z.string(),
  category: billCategorySchema,
  amount_kobo: koboSchema,
  /** Phone number, meter number or smartcard number. */
  target: z.string(),
  status: billPurchaseStatusSchema,
  reference: z.string(),
  created_at: isoDateSchema,
  is_demo: z.literal(true),
});

export type BillPurchase = z.infer<typeof billPurchaseSchema>;

/** The receipt, which is also what gets shared as an image. */
export const payReceiptSchema = z.object({
  id: uuidSchema,
  reference: z.string(),
  category: z.enum(["airtime", "data", "electricity", "tv", "education"]),
  provider_name: z.string(),
  product_name: z.string(),
  target: z.string(),
  target_label: z.string(),
  amount_kobo: koboSchema,
  fee_kobo: koboSchema,
  total_kobo: koboSchema,
  status: payStatusSchema,
  /** Electricity tokens are the product; they belong on the receipt. */
  token: z.string().nullable(),
  units: z.string().nullable(),
  customer_name: z.string().nullable(),
  message: z.string().nullable(),
  created_at: isoDateSchema,
  completed_at: isoDateSchema.nullable(),
  is_demo: z.literal(true),
});
export type PayReceipt = z.infer<typeof payReceiptSchema>;

/** A data bundle grouped by how long it lasts. */
export const dataValidityGroupSchema = z.enum(["daily", "weekly", "monthly"]);
export type DataValidityGroup = z.infer<typeof dataValidityGroupSchema>;

export const dataPlanSchema = z.object({
  id: z.string(),
  network: billNetworkSchema,
  name: z.string(),
  data_size: z.string(),
  validity_days: z.int().positive(),
  group: dataValidityGroupSchema,
  price_kobo: koboSchema,
  best_value: z.boolean().optional(),
  is_demo: z.literal(true),
});
export type DataPlan = z.infer<typeof dataPlanSchema>;

export const meterVerificationSchema = z.object({
  customer_name: z.string(),
  address: z.string(),
  meter_type: z.enum(["prepaid", "postpaid"]),
  tariff: z.string().optional(),
  last_reading: z.string().optional(),
});
export type MeterVerification = z.infer<typeof meterVerificationSchema>;

export const cableVerificationSchema = z.object({
  customer_name: z.string(),
  provider_name: z.string(),
  current_bouquet: z.string().nullable(),
  due_date: isoDateSchema.nullable(),
});
export type CableVerification = z.infer<typeof cableVerificationSchema>;

export const beneficiarySchema = z.object({
  id: uuidSchema,
  label: z.string(),
  target: z.string(),
  provider: billNetworkSchema,
  category: billCategorySchema,
  last_used_at: isoDateSchema,
  is_demo: z.literal(true),
});
export type Beneficiary = z.infer<typeof beneficiarySchema>;

export const scheduleSchema = z.object({
  id: uuidSchema,
  kind: z.enum(["top_up", "electricity_reminder"]),
  label: z.string(),
  target: z.string(),
  amount_kobo: koboSchema.nullable(),
  cadence: z.enum(["weekly", "monthly"]),
  next_run_at: isoDateSchema,
  active: z.boolean(),
  is_demo: z.literal(true),
});
export type Schedule = z.infer<typeof scheduleSchema>;

/** Disco and cable providers are just network ids with display names. */
export const BILL_NETWORK_LABELS = {
  mtn: "MTN",
  airtel: "Airtel",
  glo: "Glo",
  "9mobile": "9mobile",
  phcn: "PHED",
  dstv: "DStv",
  gotv: "GOtv",
  startimes: "StarTimes",
} as const;

/** E.164-free prefix map for Nigerian networks, longest prefix first. */
export const NETWORK_PREFIXES: { prefix: string; network: keyof typeof BILL_NETWORK_LABELS }[] = [
  { prefix: "0703", network: "mtn" },
  { prefix: "0704", network: "mtn" },
  { prefix: "0706", network: "mtn" },
  { prefix: "0803", network: "mtn" },
  { prefix: "0806", network: "mtn" },
  { prefix: "0810", network: "mtn" },
  { prefix: "0813", network: "mtn" },
  { prefix: "0814", network: "mtn" },
  { prefix: "0816", network: "mtn" },
  { prefix: "0903", network: "mtn" },
  { prefix: "0906", network: "mtn" },
  { prefix: "0913", network: "mtn" },
  { prefix: "0916", network: "mtn" },
  { prefix: "0701", network: "airtel" },
  { prefix: "0708", network: "airtel" },
  { prefix: "0802", network: "airtel" },
  { prefix: "0808", network: "airtel" },
  { prefix: "0812", network: "airtel" },
  { prefix: "0901", network: "airtel" },
  { prefix: "0902", network: "airtel" },
  { prefix: "0904", network: "airtel" },
  { prefix: "0907", network: "airtel" },
  { prefix: "0911", network: "airtel" },
  { prefix: "0912", network: "airtel" },
  { prefix: "0705", network: "glo" },
  { prefix: "0805", network: "glo" },
  { prefix: "0807", network: "glo" },
  { prefix: "0811", network: "glo" },
  { prefix: "0815", network: "glo" },
  { prefix: "0905", network: "glo" },
  { prefix: "0915", network: "glo" },
  { prefix: "0809", network: "9mobile" },
  { prefix: "0817", network: "9mobile" },
  { prefix: "0818", network: "9mobile" },
  { prefix: "0908", network: "9mobile" },
  { prefix: "0909", network: "9mobile" },
] as const;

/** "0803…" → "mtn". Null when the prefix is unknown, never a guess. */
export function detectNetwork(phone: string): keyof typeof BILL_NETWORK_LABELS | null {
  const digits = phone.replace(/\D/g, "");
  const national = digits.startsWith("234") ? `0${digits.slice(3)}` : digits;
  const found = NETWORK_PREFIXES.find((entry) => national.startsWith(entry.prefix));
  return found?.network ?? null;
}

export const payFormSchema = z.object({
  bill_product_id: uuidSchema,
  target: z.string().min(4, "Enter a valid number"),
  amount_kobo: koboSchema.refine((v) => v >= 10_000, "Minimum is ₦100"),
  pin: z.string().regex(/^\d{4}$/, "Enter your 4-digit PIN"),
});
export type PayForm = z.infer<typeof payFormSchema>;

export const AIRTIME_PRESETS_KOBO = [10_000, 20_000, 50_000, 100_000, 200_000, 500_000] as const;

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

export const billPurchaseStatusSchema = z.enum(["pending", "successful", "failed", "refunded"]);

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

export const payFormSchema = z.object({
  bill_product_id: uuidSchema,
  target: z.string().min(4, "Enter a valid number"),
  amount_kobo: koboSchema.refine((v) => v >= 10_000, "Minimum is ₦100"),
  pin: z.string().regex(/^\d{4}$/, "Enter your 4-digit PIN"),
});
export type PayForm = z.infer<typeof payFormSchema>;

export const AIRTIME_PRESETS_KOBO = [10_000, 20_000, 50_000, 100_000, 200_000, 500_000] as const;

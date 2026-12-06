import { z } from "zod";
import { isoDateSchema, koboSchema, slugSchema, uuidSchema } from "./common";

export const cartItemSchema = z.object({
  id: uuidSchema,
  item_kind: z.enum(["product", "used", "rental", "space"]),
  item_id: uuidSchema,
  slug: slugSchema,
  name: z.string(),
  image_url: z.string(),
  /** Proof of price at the moment it entered the cart. */
  unit_price_kobo: koboSchema,
  quantity: z.int().positive(),
  store_id: uuidSchema.nullable(),
  store_name: z.string().nullable(),
  max_quantity: z.int().positive(),
  /** Rentals and spaces are priced per day/night, so the cart shows a range. */
  price_unit: z.enum(["item", "day", "night", "hour"]),
  starts_on: isoDateSchema.nullable(),
  ends_on: isoDateSchema.nullable(),
});

export type CartItem = z.infer<typeof cartItemSchema>;

export const orderStatusSchema = z.enum([
  "pending_payment",
  "paid",
  "packing",
  "out_for_delivery",
  "delivered",
  "cancelled",
  "refunded",
]);
export type OrderStatus = z.infer<typeof orderStatusSchema>;

export const orderItemSchema = z.object({
  id: uuidSchema,
  item_id: uuidSchema,
  name: z.string(),
  image_url: z.string(),
  quantity: z.int().positive(),
  unit_price_kobo: koboSchema,
  line_total_kobo: koboSchema,
});

export const orderSchema = z.object({
  id: uuidSchema,
  reference: z.string(),
  customer_id: uuidSchema,
  store_id: uuidSchema,
  store_name: z.string(),
  items: z.array(orderItemSchema),
  subtotal_kobo: koboSchema,
  delivery_fee_kobo: koboSchema,
  total_kobo: koboSchema,
  status: orderStatusSchema,
  delivery_address: z.string(),
  placed_at: isoDateSchema,
  eta: isoDateSchema.nullable(),
  is_demo: z.literal(true),
});

export type Order = z.infer<typeof orderSchema>;
export type OrderItem = z.infer<typeof orderItemSchema>;

export const bookingStatusSchema = z.enum([
  "pending",
  "confirmed",
  "in_progress",
  "completed",
  "cancelled",
  "disputed",
]);
export type BookingStatus = z.infer<typeof bookingStatusSchema>;

export const bookingSchema = z.object({
  id: uuidSchema,
  reference: z.string(),
  customer_id: uuidSchema,
  professional_id: uuidSchema,
  professional_name: z.string(),
  professional_slug: slugSchema,
  professional_avatar_url: z.string(),
  service_name: z.string(),
  scheduled_for: isoDateSchema,
  duration_minutes: z.int().positive(),
  address: z.string(),
  amount_kobo: koboSchema,
  status: bookingStatusSchema,
  created_at: isoDateSchema,
  is_demo: z.literal(true),
});

export type Booking = z.infer<typeof bookingSchema>;

export const serviceRequestStatusSchema = z.enum([
  "open",
  "quoted",
  "booked",
  "completed",
  "cancelled",
  "expired",
]);
export type ServiceRequestStatus = z.infer<typeof serviceRequestStatusSchema>;

export const serviceRequestSchema = z.object({
  id: uuidSchema,
  customer_id: uuidSchema,
  professional_id: uuidSchema.nullable(),
  category: z.string(),
  title: z.string(),
  description: z.string(),
  area_id: uuidSchema,
  budget_min_kobo: koboSchema,
  budget_max_kobo: koboSchema,
  preferred_date: isoDateSchema.nullable(),
  status: serviceRequestStatusSchema,
  quote_count: z.int().nonnegative(),
  created_at: isoDateSchema,
  is_demo: z.literal(true),
});

export type ServiceRequest = z.infer<typeof serviceRequestSchema>;

export const quoteStatusSchema = z.enum(["sent", "accepted", "declined", "expired"]);
export const quoteSchema = z.object({
  id: uuidSchema,
  request_id: uuidSchema,
  professional_id: uuidSchema,
  professional_name: z.string(),
  amount_kobo: koboSchema,
  message: z.string(),
  valid_until: isoDateSchema,
  status: quoteStatusSchema,
  created_at: isoDateSchema,
  is_demo: z.literal(true),
});

export type Quote = z.infer<typeof quoteSchema>;

export const orderDraftSchema = z.object({
  store_id: uuidSchema,
  delivery_address: z.string().min(8, "Add a full delivery address"),
  delivery_notes: z.string().max(280).optional(),
  payment_method: z.enum(["card", "transfer", "wallet", "cash_on_delivery"]),
});
export type OrderDraft = z.infer<typeof orderDraftSchema>;

export const bookingDraftSchema = z.object({
  professional_id: uuidSchema,
  service_id: uuidSchema,
  scheduled_for: z.string().min(1, "Pick a date"),
  address: z.string().min(8, "Add the address the professional should come to"),
  notes: z.string().max(400).optional(),
});
export type BookingDraft = z.infer<typeof bookingDraftSchema>;

export const emptyCartState = {
  items: [] as CartItem[],
  subtotal_kobo: 0,
  delivery_fee_kobo: 0,
  total_kobo: 0,
  item_count: 0,
} as const;

import { z } from "zod";
import { imageSchema, isoDateSchema, ratingSchema, uuidSchema } from "./common";

export const reviewSubjectSchema = z.enum([
  "professional",
  "product",
  "store",
  "rental",
  "space",
  "place",
]);
export type ReviewSubject = z.infer<typeof reviewSubjectSchema>;

export const reviewSchema = z.object({
  id: uuidSchema,
  subject_type: reviewSubjectSchema,
  subject_id: uuidSchema,
  author_id: uuidSchema,
  author_name: z.string(),
  author_avatar_url: z.string().nullable(),
  rating: ratingSchema,
  body: z.string(),
  created_at: isoDateSchema,
  /** True only when a paid order or completed booking exists. Never inferred. */
  from_verified_transaction: z.boolean(),
  helpful_count: z.int().nonnegative(),
  is_demo: z.literal(true),
  /** The four bars on a professional's review summary. Optional: a shop review
   *  or a place review only carries the overall rating. */
  sub_ratings: z
    .object({
      quality: ratingSchema,
      communication: ratingSchema,
      punctuality: ratingSchema,
      value: ratingSchema,
    })
    .optional(),
  photos: z.array(imageSchema).optional(),
  /** The professional's public answer, shown under the review. */
  response: z
    .object({ body: z.string(), at: isoDateSchema })
    .nullable()
    .optional(),
});

export type Review = z.infer<typeof reviewSchema>;

export const reviewDraftSchema = z.object({
  rating: z.number().min(1, "Pick a rating").max(5),
  body: z.string().min(20, "Tell people at least 20 characters about the job").max(1000, "Keep it under 1,000 characters"),
});
export type ReviewDraft = z.infer<typeof reviewDraftSchema>;

/**
 * What a bubble is. Images, voice notes, documents and the shared objects
 * (product, quote, booking, location) are first-class kinds rather than an
 * attachment string with a type column bolted on.
 */
export const messageKindSchema = z.enum([
  "text",
  "image",
  "voice",
  "document",
  "product",
  "quote",
  "booking",
  "location",
  "system",
]);
export type MessageKind = z.infer<typeof messageKindSchema>;

export const messageStatusSchema = z.enum(["sending", "sent", "delivered", "read", "failed"]);
export type MessageStatus = z.infer<typeof messageStatusSchema>;

export const messageAttachmentSchema = z.object({
  kind: z.enum(["image", "document"]),
  url: z.string(),
  name: z.string(),
  size_bytes: z.number().nonnegative().optional(),
  width: z.number().optional(),
  height: z.number().optional(),
});
export type MessageAttachment = z.infer<typeof messageAttachmentSchema>;

export const messageCardSchema = z.object({
  title: z.string(),
  subtitle: z.string().nullable(),
  image_url: z.string().nullable(),
  href: z.string().nullable(),
  /** Price or amount, already formatted for display. */
  meta: z.string().nullable().optional(),
});
export type MessageCard = z.infer<typeof messageCardSchema>;

export const messageSchema = z.object({
  id: uuidSchema,
  conversation_id: uuidSchema,
  sender_id: uuidSchema,
  body: z.string(),
  sent_at: isoDateSchema,
  read_at: isoDateSchema.nullable(),
  attachment_url: z.string().nullable(),
  kind: messageKindSchema.optional(),
  status: messageStatusSchema.optional(),
  attachments: z.array(messageAttachmentSchema).optional(),
  card: messageCardSchema.optional(),
  duration_seconds: z.number().nonnegative().optional(),
  location: z.object({ label: z.string(), latitude: z.number(), longitude: z.number() }).optional(),
  /** True when the sender is Proximart itself (safety notices, receipts). */
  from_support: z.boolean().optional(),
});

export const conversationContextSchema = z.enum(["booking", "order", "product", "rental", "space", "request"]);
export type ConversationContext = z.infer<typeof conversationContextSchema>;

export const conversationSchema = z.object({
  id: uuidSchema,
  context_type: conversationContextSchema.optional(),
  context_label: z.string().nullable().optional(),
  context_id: z.string().nullable().optional(),
  typing: z.boolean().optional(),
  participant_id: uuidSchema,
  participant_name: z.string(),
  participant_avatar_url: z.string(),
  participant_role: z.enum(["professional", "vendor", "customer", "support"]),
  subject: z.string(),
  last_message: z.string(),
  last_message_at: isoDateSchema,
  unread_count: z.int().nonnegative(),
  is_online: z.boolean(),
  is_demo: z.literal(true),
});

export type Conversation = z.infer<typeof conversationSchema>;
export type Message = z.infer<typeof messageSchema>;

export const notificationTypeSchema = z.enum([
  "booking",
  "order",
  "message",
  "payment",
  "review",
  "promo",
  "trust",
]);
export type NotificationType = z.infer<typeof notificationTypeSchema>;

export const notificationCategorySchema = z.enum([
  "bookings",
  "orders",
  "payments",
  "messages",
  "trust",
  "account",
  "promos",
]);
export type NotificationCategory = z.infer<typeof notificationCategorySchema>;

export const notificationSchema = z.object({
  id: uuidSchema,
  user_id: uuidSchema,
  category: notificationCategorySchema.optional(),
  type: notificationTypeSchema,
  title: z.string(),
  body: z.string(),
  href: z.string().nullable(),
  created_at: isoDateSchema,
  read: z.boolean(),
  is_demo: z.literal(true),
});

export type Notification = z.infer<typeof notificationSchema>;

import { z } from "zod";
import { isoDateSchema, ratingSchema, uuidSchema } from "./common";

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
});

export type Review = z.infer<typeof reviewSchema>;

export const reviewDraftSchema = z.object({
  rating: z.number().min(1, "Pick a rating").max(5),
  body: z.string().min(20, "Tell people at least 20 characters about the job").max(1200),
});
export type ReviewDraft = z.infer<typeof reviewDraftSchema>;

export const messageSchema = z.object({
  id: uuidSchema,
  conversation_id: uuidSchema,
  sender_id: uuidSchema,
  body: z.string(),
  sent_at: isoDateSchema,
  read_at: isoDateSchema.nullable(),
  attachment_url: z.string().nullable(),
});

export const conversationSchema = z.object({
  id: uuidSchema,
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

export const notificationSchema = z.object({
  id: uuidSchema,
  user_id: uuidSchema,
  type: notificationTypeSchema,
  title: z.string(),
  body: z.string(),
  href: z.string().nullable(),
  created_at: isoDateSchema,
  read: z.boolean(),
  is_demo: z.literal(true),
});

export type Notification = z.infer<typeof notificationSchema>;

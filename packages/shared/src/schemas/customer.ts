import { z } from "zod";
import { imageSchema, isoDateSchema, koboSchema, ratingSchema, uuidSchema } from "./common";
import type { ProfessionalCategory } from "./catalog";

/**
 * The signed-in customer's own objects: a saved address, a request in progress,
 * the decision at the end of a job, a dispute, a saved search, points, referrals
 * and support tickets.
 *
 * These are user-owned data, so every one of them is scoped by `user_id` in the
 * backend and by the session in the mock.
 */

/* -------------------------------------------------------------------------- */
/* Addresses                                                                  */
/* -------------------------------------------------------------------------- */

export const addressSchema = z.object({
  id: uuidSchema,
  label: z.string(),
  line: z.string(),
  area_slug: z.string(),
  area_label: z.string(),
  city_slug: z.enum(["calabar", "uyo"]),
  landmark: z.string().nullable(),
  is_default: z.boolean(),
  is_demo: z.literal(true),
});
export type Address = z.infer<typeof addressSchema>;

/* -------------------------------------------------------------------------- */
/* Service requests                                                           */
/* -------------------------------------------------------------------------- */

export const requestWizardStageSchema = z.enum([
  "service",
  "describe",
  "photos",
  "where",
  "when",
  "budget",
  "who",
  "review",
]);
export type RequestWizardStage = z.infer<typeof requestWizardStageSchema>;

export const requestWhenSchema = z.enum(["asap", "date", "flexible"]);
export type RequestWhen = z.infer<typeof requestWhenSchema>;

export const requestDraftSchema = z.object({
  id: z.string(),
  stage: requestWizardStageSchema,
  category: z.string().nullable(),
  title: z.string(),
  description: z.string(),
  /** Data URLs of compressed photos; uploaded on submit. */
  photos: z.array(imageSchema).max(6),
  voice_note: z
    .object({ data_url: z.string(), duration_seconds: z.number() })
    .nullable(),
  address_id: z.string().nullable(),
  new_address: z
    .object({ line: z.string(), area_slug: z.string(), landmark: z.string() })
    .nullable(),
  when: requestWhenSchema,
  preferred_date: z.string().nullable(),
  window: z.string().nullable(),
  budget_min_kobo: koboSchema.nullable(),
  budget_max_kobo: koboSchema.nullable(),
  provider_mode: z.enum(["match", "choose"]),
  provider_ids: z.array(uuidSchema).max(5),
  updated_at: isoDateSchema,
});
export type RequestDraft = z.infer<typeof requestDraftSchema>;

export const REQUEST_WIZARD_STEPS: { stage: RequestWizardStage; title: string; description: string }[] = [
  { stage: "service", title: "What do you need?", description: "One trade at a time. You can send another request for anything else." },
  { stage: "describe", title: "Describe the problem", description: "Plain words are fine. A photo saves ten sentences." },
  { stage: "photos", title: "Add photos", description: "Up to six. They are compressed on your phone before they leave." },
  { stage: "where", title: "Where is it?", description: "Providers only see your area until you accept a quote." },
  { stage: "when", title: "When do you need it?", description: "Sooner is cheaper. Flexible gets more quotes." },
  { stage: "budget", title: "What is your budget?", description: "Optional. A range gets you quotes that fit instead of guesses." },
  { stage: "who", title: "Who should quote?", description: "Let Proximart match you, or pick people you have seen before." },
  { stage: "review", title: "Ready to send?", description: "Check it once. Providers see exactly this." },
];

/* -------------------------------------------------------------------------- */
/* Reviews                                                                    */
/* -------------------------------------------------------------------------- */

export const reviewCategoriesSchema = z.object({
  quality: ratingSchema,
  communication: ratingSchema,
  punctuality: ratingSchema,
  value: ratingSchema,
});
export type ReviewCategories = z.infer<typeof reviewCategoriesSchema>;

export const REVIEW_CATEGORY_LABELS: Record<keyof ReviewCategories, string> = {
  quality: "Quality of work",
  communication: "Communication",
  punctuality: "Punctuality",
  value: "Value for money",
};

export const reviewSubmissionSchema = z.object({
  subject_type: z.enum(["professional", "product", "store", "rental", "space", "place"]),
  subject_id: uuidSchema,
  booking_id: uuidSchema.nullable(),
  rating: ratingSchema,
  categories: reviewCategoriesSchema,
  body: z.string().min(20, "Tell people at least 20 characters").max(1200),
  photos: z.array(imageSchema).max(4),
  would_use_again: z.boolean(),
});
export type ReviewSubmission = z.infer<typeof reviewSubmissionSchema>;

/* -------------------------------------------------------------------------- */
/* Disputes                                                                   */
/* -------------------------------------------------------------------------- */

export const disputeIssueSchema = z.enum([
  "work_not_done",
  "poor_quality",
  "damage",
  "no_show",
  "overcharged",
  "item_not_as_described",
  "not_delivered",
  "other",
]);
export type DisputeIssue = z.infer<typeof disputeIssueSchema>;

export const DISPUTE_ISSUE_LABELS: Record<DisputeIssue, string> = {
  work_not_done: "The work was not done",
  poor_quality: "The work was poor quality",
  damage: "Something was damaged",
  no_show: "Nobody turned up",
  overcharged: "I was charged more than agreed",
  item_not_as_described: "The item was not as described",
  not_delivered: "It was never delivered",
  other: "Something else",
};

export const disputeOutcomeSchema = z.enum(["refund", "redo", "partial_refund", "apology", "other"]);
export type DisputeOutcome = z.infer<typeof disputeOutcomeSchema>;

export const DISPUTE_OUTCOME_LABELS: Record<DisputeOutcome, string> = {
  refund: "A full refund",
  redo: "The work redone",
  partial_refund: "A partial refund",
  apology: "An explanation and an apology",
  other: "Something else",
};

export const disputeStatusSchema = z.enum(["open", "awaiting_response", "in_review", "resolved", "appealed"]);
export type DisputeStatus = z.infer<typeof disputeStatusSchema>;

export const DISPUTE_STATUS_LABELS: Record<DisputeStatus, string> = {
  open: "Open",
  awaiting_response: "Waiting for their side",
  in_review: "Being reviewed",
  resolved: "Resolved",
  appealed: "Under appeal",
};

export const disputeSchema = z.object({
  id: uuidSchema,
  reference: z.string(),
  subject_kind: z.enum(["booking", "order", "rental", "space"]),
  subject_id: z.string(),
  subject_label: z.string(),
  other_party_name: z.string(),
  issue: disputeIssueSchema,
  description: z.string(),
  desired_outcome: disputeOutcomeSchema,
  evidence: z.array(imageSchema),
  status: disputeStatusSchema,
  opened_at: isoDateSchema,
  updated_at: isoDateSchema,
  timeline: z.array(
    z.object({
      at: isoDateSchema,
      actor: z.enum(["you", "them", "proximart"]),
      title: z.string(),
      body: z.string().optional(),
    }),
  ),
  decision: z
    .object({ outcome: z.string(), amount_kobo: koboSchema.nullable(), note: z.string(), at: isoDateSchema })
    .nullable(),
  can_appeal: z.boolean(),
  is_demo: z.literal(true),
});
export type Dispute = z.infer<typeof disputeSchema>;

/* -------------------------------------------------------------------------- */
/* Search                                                                     */
/* -------------------------------------------------------------------------- */

export const savedSearchSchema = z.object({
  id: z.string(),
  label: z.string(),
  query_string: z.string(),
  created_at: isoDateSchema,
  alert_enabled: z.boolean(),
  result_count: z.int().nonnegative(),
});
export type SavedSearch = z.infer<typeof savedSearchSchema>;

/* -------------------------------------------------------------------------- */
/* Points, referrals                                                          */
/* -------------------------------------------------------------------------- */

export const pointsSummarySchema = z.object({
  balance: z.int().nonnegative(),
  lifetime: z.int().nonnegative(),
  /** Points needed for the next reward tier. */
  next_tier_at: z.int().positive(),
  tier_label: z.string(),
  /** Consecutive days with at least one action. */
  streak_days: z.int().nonnegative(),
  streak_best: z.int().nonnegative(),
  earned_this_month: z.int().nonnegative(),
});
export type PointsSummary = z.infer<typeof pointsSummarySchema>;

export const pointsEntrySchema = z.object({
  id: z.string(),
  label: z.string(),
  points: z.int(),
  at: isoDateSchema,
});
export type PointsEntry = z.infer<typeof pointsEntrySchema>;

export const referralSchema = z.object({
  code: z.string(),
  invited: z.int().nonnegative(),
  joined: z.int().nonnegative(),
  rewarded: z.int().nonnegative(),
  points_earned: z.int().nonnegative(),
  friends: z.array(
    z.object({
      id: z.string(),
      name: z.string(),
      initials: z.string(),
      status: z.enum(["invited", "joined", "first_booking", "rewarded"]),
      at: isoDateSchema,
    }),
  ),
});
export type Referral = z.infer<typeof referralSchema>;

/* -------------------------------------------------------------------------- */
/* Help                                                                       */
/* -------------------------------------------------------------------------- */

export const ticketStatusSchema = z.enum(["open", "awaiting_you", "resolved", "closed"]);
export const ticketSchema = z.object({
  id: uuidSchema,
  reference: z.string(),
  subject: z.string(),
  category: z.enum(["bookings", "payments", "account", "safety", "other"]),
  status: ticketStatusSchema,
  created_at: isoDateSchema,
  updated_at: isoDateSchema,
  messages: z.array(
    z.object({
      id: z.string(),
      from: z.enum(["you", "support"]),
      body: z.string(),
      at: isoDateSchema,
    }),
  ),
  is_demo: z.literal(true),
});
export type Ticket = z.infer<typeof ticketSchema>;

/* -------------------------------------------------------------------------- */
/* Account                                                                    */
/* -------------------------------------------------------------------------- */

export const notificationPreferencesSchema = z.object({
  channels: z.object({
    push: z.boolean(),
    sms: z.boolean(),
    email: z.boolean(),
    whatsapp: z.boolean(),
  }),
  categories: z.record(z.string(), z.boolean()),
  quiet_hours: z.object({ enabled: z.boolean(), from: z.string(), to: z.string() }),
});
export type NotificationPreferences = z.infer<typeof notificationPreferencesSchema>;

export const deleteAccountBlockerSchema = z.object({
  kind: z.enum(["booking", "order", "rental", "space", "dispute", "payout"]),
  label: z.string(),
  detail: z.string(),
  href: z.string().nullable(),
});
export type DeleteAccountBlocker = z.infer<typeof deleteAccountBlockerSchema>;

/** What the home "Active" strip shows. One line, one action. */
export const activeItemSchema = z.object({
  id: z.string(),
  kind: z.enum(["booking", "quote", "order", "rental", "space", "dispute"]),
  title: z.string(),
  detail: z.string(),
  action_label: z.string(),
  href: z.string(),
  tone: z.enum(["neutral", "attention", "success"]),
});
export type ActiveItem = z.infer<typeof activeItemSchema>;

/* -------------------------------------------------------------------------- */
/* Suggestions                                                                */
/* -------------------------------------------------------------------------- */

/** "Did you mean" — one correction, with the term it replaces. */
export const searchSuggestionSchema = z.object({
  term: z.string(),
  original: z.string(),
  /** Why we think so: distance 1, a shared root, or a popular term. */
  reason: z.enum(["typo", "root", "popular"]),
});
export type SearchSuggestion = z.infer<typeof searchSuggestionSchema>;

export const searchCountsSchema = z.object({
  professionals: z.int().nonnegative(),
  products: z.int().nonnegative(),
  used: z.int().nonnegative(),
  rentals: z.int().nonnegative(),
  spaces: z.int().nonnegative(),
  places: z.int().nonnegative(),
});
export type SearchCounts = z.infer<typeof searchCountsSchema>;

/* -------------------------------------------------------------------------- */
/* Categories used by the wizard and landing pages                            */
/* -------------------------------------------------------------------------- */

export const REQUEST_CATEGORY_LABELS: Record<ProfessionalCategory, string> = {
  electrician: "Electrical work",
  plumber: "Plumbing",
  carpenter: "Carpentry",
  cleaner: "Cleaning",
  painter: "Painting",
  makeup_artist: "Makeup",
  photographer: "Photography",
  tailor: "Tailoring",
  tiler: "Tiling",
  ac_technician: "Air conditioning",
  generator_repair: "Generator repair",
  caterer: "Catering",
  hairstylist: "Hair",
  welder: "Welding",
  mover: "Moving",
  event_planner: "Event planning",
};

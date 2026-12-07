import { z } from "zod";
import { integrityScoreSchema, isoDateSchema, uuidSchema } from "./common";

export const roleSchema = z.enum([
  "visitor",
  "customer",
  "professional",
  "vendor",
  "rental_owner",
  "space_owner",
  "business_owner",
  "admin",
]);
export type Role = z.infer<typeof roleSchema>;

/**
 * A verification badge is a claim Proximart has checked, not a promise of
 * quality. The copy next to each level is the canonical explanation shown in
 * tooltips and on the Integrity sheet — UI must not reword it locally.
 */
export const verificationLevelSchema = z.enum([
  "phone",
  "identity",
  "business",
  "category",
  "field",
  "payout",
]);
export type VerificationLevel = z.infer<typeof verificationLevelSchema>;

export const verificationCopy: Record<
  VerificationLevel,
  { label: string; short: string; explanation: string }
> = {
  phone: {
    label: "Phone verified",
    short: "Phone",
    explanation:
      "We confirmed this person controls a Nigerian phone number. It proves reachability only — not identity, skill or quality.",
  },
  identity: {
    label: "ID verified",
    short: "ID",
    explanation:
      "A government-issued ID was checked against the name on the account. It proves who someone is, not how well they work.",
  },
  business: {
    label: "Business verified",
    short: "Business",
    explanation:
      "We saw a CAC registration or business document matching this business name. It proves the business exists on paper, not that every job is excellent.",
  },
  category: {
    label: "Category certified",
    short: "Certified",
    explanation:
      "A trade certificate or licence for this category was reviewed. It proves training was completed, not that this person is the best fit for your job.",
  },
  field: {
    label: "Field checked",
    short: "Field checked",
    explanation:
      "A Proximart reviewer visited the workshop, store or venue and confirmed it is real and operating. It does not guarantee the quality of any single job.",
  },
  payout: {
    label: "Payout verified",
    short: "Payout",
    explanation:
      "A Nigerian bank account in the account holder's name received a test transfer. It proves the money can reach them, not that the work is good.",
  },
};

export const userSchema = z.object({
  id: uuidSchema,
  phone: z.string(),
  email: z.email().nullable(),
  full_name: z.string(),
  avatar_url: z.string().nullable(),
  role: roleSchema,
  created_at: isoDateSchema,
});

export const profileSchema = z.object({
  id: uuidSchema,
  user_id: uuidSchema,
  display_name: z.string(),
  bio: z.string(),
  city_id: uuidSchema,
  area_id: uuidSchema,
  avatar_url: z.string().nullable(),
  verification: z.array(verificationLevelSchema),
  integrity_score: integrityScoreSchema,
  rating: z.number().min(0).max(5),
  review_count: z.int().nonnegative(),
  joined_at: isoDateSchema,
});

export type User = z.infer<typeof userSchema>;
export type Profile = z.infer<typeof profileSchema>;

/** The signed-in session shape shared by the mock store and the future backend. */
export const sessionSchema = z.object({
  user: userSchema.nullable(),
  profile: profileSchema.nullable(),
  is_authenticated: z.boolean(),
  expires_at: isoDateSchema.nullable(),
});

export type Session = z.infer<typeof sessionSchema>;

export const signInSchema = z.object({
  phone: z.string().regex(/^(\+?234|0)[789][01]\d{8}$/, "Enter a valid Nigerian phone number"),
  password: z.string().min(8, "Use at least 8 characters"),
});

export const signUpSchema = z
  .object({
    full_name: z.string().min(2, "Tell us your name").max(80),
    phone: z.string().regex(/^(\+?234|0)[789][01]\d{8}$/, "Enter a valid Nigerian phone number"),
    email: z.email("Enter a valid email").or(z.literal("")),
    password: z
      .string()
      .min(8, "Use at least 8 characters")
      .regex(/[A-Za-z]/, "Include a letter")
      .regex(/\d/, "Include a number"),
    password_confirm: z.string(),
    accepted_terms: z.literal(true, { error: "Accept the terms to continue" }),
  })
  .refine((v) => v.password === v.password_confirm, {
    path: ["password_confirm"],
    message: "Passwords do not match",
  });

export type SignInInput = z.infer<typeof signInSchema>;
export type SignUpInput = z.infer<typeof signUpSchema>;

export const sessionUserPreview: Record<Role, { full_name: string; blurb: string }> = {
  visitor: { full_name: "Visitor", blurb: "Signed out — public pages only" },
  customer: { full_name: "Ada Bassey", blurb: "Books, orders, pays bills" },
  professional: { full_name: "Emeka Nwosu", blurb: "Receives jobs and quotes" },
  vendor: { full_name: "Zainab Bello", blurb: "Runs a store and listings" },
  rental_owner: { full_name: "Iboro Etim", blurb: "Lends out equipment and gear" },
  space_owner: { full_name: "Nneka Okon", blurb: "Runs a hall, studio or shortlet" },
  business_owner: { full_name: "Bassey Effiong", blurb: "Claims a place and answers guests" },
  admin: { full_name: "Tunde Ogun", blurb: "Moderates trust and disputes" },
};

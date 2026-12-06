import { z } from "zod";
import { demoFlagSchema, isoDateSchema, koboSchema, slugSchema, uuidSchema } from "./common";
import { citySlugSchema } from "./geo";

export const dealKindSchema = z.enum(["discount", "bundle", "free_delivery", "flash"]);
export type DealKind = z.infer<typeof dealKindSchema>;

export const dealSchema = z.object({
  id: uuidSchema,
  slug: slugSchema,
  title: z.string(),
  subtitle: z.string(),
  merchant_name: z.string(),
  kind: dealKindSchema,
  /** "30% off", "2 for ₦15,000", "Free delivery" */
  badge_label: z.string(),
  /** Basket threshold for delivery/credit deals, else null. */
  minimum_spend_kobo: koboSchema.nullable(),
  image_url: z.string(),
  href: z.string(),
  city_slug: citySlugSchema,
  ends_at: isoDateSchema,
  terms: z.string(),
  is_demo: demoFlagSchema,
});

export type Deal = z.infer<typeof dealSchema>;

/** Home hero copy lives in data, not in JSX, so marketing can change it. */
export const heroContentSchema = z.object({
  eyebrow: z.string(),
  headline_lead: z.string(),
  headline_highlight: z.string(),
  headline_tail: z.string(),
  subhead: z.string(),
  primary_cta: z.object({ label: z.string(), href: z.string() }),
  secondary_cta: z.object({ label: z.string(), href: z.string() }),
  image_url: z.string(),
  image_alt: z.string(),
  stats: z.array(z.object({ value: z.string(), label: z.string() })),
});

export type HeroContent = z.infer<typeof heroContentSchema>;

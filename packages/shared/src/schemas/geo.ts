import { z } from "zod";
import { slugSchema, uuidSchema } from "./common";

export const citySlugSchema = z.enum(["calabar", "uyo"]);
export type CitySlug = z.infer<typeof citySlugSchema>;

export const citySchema = z.object({
  id: uuidSchema,
  slug: citySlugSchema,
  name: z.string(),
  state: z.string(),
  state_code: z.string().length(2),
  currency: z.literal("NGN"),
  timezone: z.literal("Africa/Lagos"),
  latitude: z.number(),
  longitude: z.number(),
});

export const areaSchema = z.object({
  id: uuidSchema,
  city_id: uuidSchema,
  city_slug: citySlugSchema,
  name: z.string(),
  slug: slugSchema,
  /** Short local description used on the city switcher and explore page. */
  blurb: z.string(),
});

export type City = z.infer<typeof citySchema>;
export type Area = z.infer<typeof areaSchema>;

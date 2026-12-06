import { z } from "zod";
import { citySlugSchema } from "./geo";
import {
  placeCategorySchema,
  productConditionSchema,
  professionalCategorySchema,
  rentalCategorySchema,
  spaceTypeSchema,
  storeCategorySchema,
} from "./catalog";
import { billCategorySchema, billNetworkSchema } from "./pay";
import { dealKindSchema } from "./marketing";

export const listingSortSchema = z.enum([
  "recommended",
  "rating",
  "price_asc",
  "price_desc",
  "newest",
  "distance",
]);
export type ListingSort = z.infer<typeof listingSortSchema>;

export const pageQuerySchema = z.object({
  cursor: z.string().nullable().default(null),
  limit: z.int().min(1).max(48).default(12),
});
export type PageQuery = z.infer<typeof pageQuerySchema>;

export const professionalFiltersSchema = pageQuerySchema.extend({
  city_slug: citySlugSchema.optional(),
  area_slug: z.string().optional(),
  category: professionalCategorySchema.optional(),
  query: z.string().trim().optional(),
  min_rating: z.number().min(0).max(5).optional(),
  verified_only: z.boolean().optional(),
  available_only: z.boolean().optional(),
  sort: listingSortSchema.default("recommended"),
});
export type ProfessionalFilters = z.infer<typeof professionalFiltersSchema>;

export const productFiltersSchema = pageQuerySchema.extend({
  city_slug: citySlugSchema.optional(),
  store_slug: z.string().optional(),
  category: storeCategorySchema.optional(),
  condition: productConditionSchema.optional(),
  query: z.string().trim().optional(),
  min_price_kobo: z.int().nonnegative().optional(),
  max_price_kobo: z.int().nonnegative().optional(),
  sort: listingSortSchema.default("recommended"),
});
export type ProductFilters = z.infer<typeof productFiltersSchema>;

export const rentalFiltersSchema = pageQuerySchema.extend({
  city_slug: citySlugSchema.optional(),
  category: rentalCategorySchema.optional(),
  query: z.string().trim().optional(),
  max_daily_kobo: z.int().nonnegative().optional(),
  sort: listingSortSchema.default("recommended"),
});
export type RentalFilters = z.infer<typeof rentalFiltersSchema>;

export const spaceFiltersSchema = pageQuerySchema.extend({
  city_slug: citySlugSchema.optional(),
  type: spaceTypeSchema.optional(),
  min_capacity: z.int().positive().optional(),
  max_price_kobo: z.int().nonnegative().optional(),
  query: z.string().trim().optional(),
  sort: listingSortSchema.default("recommended"),
});
export type SpaceFilters = z.infer<typeof spaceFiltersSchema>;

export const placeFiltersSchema = pageQuerySchema.extend({
  city_slug: citySlugSchema.optional(),
  category: placeCategorySchema.optional(),
  open_now: z.boolean().optional(),
  query: z.string().trim().optional(),
  sort: listingSortSchema.default("recommended"),
});
export type PlaceFilters = z.infer<typeof placeFiltersSchema>;

export const storeFiltersSchema = pageQuerySchema.extend({
  city_slug: citySlugSchema.optional(),
  category: storeCategorySchema.optional(),
  query: z.string().trim().optional(),
  sort: listingSortSchema.default("recommended"),
});
export type StoreFilters = z.infer<typeof storeFiltersSchema>;

export const dealFiltersSchema = z.object({
  city_slug: citySlugSchema.optional(),
  kind: dealKindSchema.optional(),
  limit: z.int().min(1).max(24).default(8),
});
export type DealFilters = z.infer<typeof dealFiltersSchema>;

export const billFiltersSchema = z.object({
  category: billCategorySchema.optional(),
  provider: billNetworkSchema.optional(),
});
export type BillFilters = z.infer<typeof billFiltersSchema>;

export const DEFAULT_PAGE_SIZE = 12;

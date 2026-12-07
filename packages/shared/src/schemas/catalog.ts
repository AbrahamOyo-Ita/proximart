import { z } from "zod";
import {
  demoFlagSchema,
  imageSchema,
  integrityScoreSchema,
  isoDateSchema,
  koboSchema,
  ratingSchema,
  slugSchema,
  uuidSchema,
} from "./common";
import { verificationLevelSchema } from "./identity";

/** A fixed-price bundle: "Full house rewire — ₦85,000, parts included". */
export const servicePackageSchema = z.object({
  id: z.string(),
  name: z.string(),
  description: z.string(),
  price_kobo: koboSchema,
  includes: z.array(z.string()).optional(),
});
export type ServicePackage = z.infer<typeof servicePackageSchema>;

/** One row of the weekly strip. `null` hours means closed that day. */
export const availabilityDaySchema = z.object({
  day: z.enum(["mon", "tue", "wed", "thu", "fri", "sat", "sun"]),
  from: z.string().nullable(),
  to: z.string().nullable(),
});
export type AvailabilityDay = z.infer<typeof availabilityDaySchema>;

/** Opening hours for a place or store, keyed by weekday. */
export const weekHoursSchema = z.object({
  mon: z.object({ open: z.string(), close: z.string() }).nullable(),
  tue: z.object({ open: z.string(), close: z.string() }).nullable(),
  wed: z.object({ open: z.string(), close: z.string() }).nullable(),
  thu: z.object({ open: z.string(), close: z.string() }).nullable(),
  fri: z.object({ open: z.string(), close: z.string() }).nullable(),
  sat: z.object({ open: z.string(), close: z.string() }).nullable(),
  sun: z.object({ open: z.string(), close: z.string() }).nullable(),
});
export type WeekHours = z.infer<typeof weekHoursSchema>;


export const professionalCategorySchema = z.enum([
  "electrician",
  "plumber",
  "carpenter",
  "cleaner",
  "painter",
  "makeup_artist",
  "photographer",
  "tailor",
  "tiler",
  "ac_technician",
  "generator_repair",
  "caterer",
  "hairstylist",
  "welder",
  "mover",
  "event_planner",
]);
export type ProfessionalCategory = z.infer<typeof professionalCategorySchema>;

export const priceUnitSchema = z.enum(["fixed", "hour", "day", "night", "job", "month"]);
export type PriceUnit = z.infer<typeof priceUnitSchema>;

export const serviceSchema = z.object({
  id: uuidSchema,
  professional_id: uuidSchema,
  name: z.string(),
  description: z.string(),
  price_kobo: koboSchema,
  price_unit: priceUnitSchema,
  duration_minutes: z.int().positive().nullable(),
});

export const professionalSchema = z.object({
  id: uuidSchema,
  slug: slugSchema,
  display_name: z.string(),
  business_name: z.string().nullable(),
  headline: z.string(),
  bio: z.string(),
  category: professionalCategorySchema,
  city_id: uuidSchema,
  area_id: uuidSchema,
  avatar_url: z.string(),
  rating: ratingSchema,
  review_count: z.int().nonnegative(),
  jobs_completed: z.int().nonnegative(),
  starting_price_kobo: koboSchema,
  price_unit: priceUnitSchema,
  verification: z.array(verificationLevelSchema),
  integrity_score: integrityScoreSchema,
  response_time_minutes: z.int().nonnegative(),
  years_experience: z.int().nonnegative(),
  languages: z.array(z.string()),
  is_available: z.boolean(),
  is_demo: demoFlagSchema,
  created_at: isoDateSchema,
  services: z.array(serviceSchema),
  /** Portfolio images, shown as a masonry grid with a lightbox. */
  portfolio: z.array(imageSchema).optional(),
  /** Fixed-price jobs on top of the hourly/starting price. */
  packages: z.array(servicePackageSchema).optional(),
  /** The next seven days, so "can I get this on Saturday" is answerable. */
  availability: z.array(availabilityDaySchema).optional(),
  response_rate_percent: z.int().min(0).max(100).optional(),
  repeat_customer_percent: z.int().min(0).max(100).optional(),
  /** When the account joined. "Member since March 2024" is a trust signal. */
  member_since: isoDateSchema.optional(),
  /** Approximate, rounded to the area. Never a home coordinate. */
  latitude: z.number().optional(),
  longitude: z.number().optional(),
});

export const storeCategorySchema = z.enum([
  "perfumes",
  "fashion",
  "shoes",
  "bags",
  "electronics",
  "home",
  "beauty",
  "groceries",
]);
export type StoreCategory = z.infer<typeof storeCategorySchema>;

export const storeSchema = z.object({
  id: uuidSchema,
  slug: slugSchema,
  name: z.string(),
  tagline: z.string(),
  description: z.string(),
  category: storeCategorySchema,
  city_id: uuidSchema,
  area_id: uuidSchema,
  logo_url: z.string(),
  cover_url: z.string(),
  rating: ratingSchema,
  review_count: z.int().nonnegative(),
  product_count: z.int().nonnegative(),
  verification: z.array(verificationLevelSchema),
  integrity_score: integrityScoreSchema,
  delivery_fee_kobo: koboSchema,
  delivery_radius_km: z.number().nonnegative(),
  opens_at: z.string(),
  closes_at: z.string(),
  is_demo: demoFlagSchema,
  created_at: isoDateSchema,
});

export const productConditionSchema = z.enum(["new", "used"]);
export type ProductCondition = z.infer<typeof productConditionSchema>;

export const productSchema = z.object({
  id: uuidSchema,
  slug: slugSchema,
  store_id: uuidSchema,
  store_name: z.string(),
  name: z.string(),
  description: z.string(),
  category: storeCategorySchema,
  condition: productConditionSchema,
  price_kobo: koboSchema,
  compare_at_price_kobo: koboSchema.nullable(),
  images: z.array(imageSchema).min(1),
  stock: z.int().nonnegative(),
  rating: ratingSchema,
  review_count: z.int().nonnegative(),
  city_id: uuidSchema,
  area_id: uuidSchema,
  tags: z.array(z.string()),
  is_demo: demoFlagSchema,
  created_at: isoDateSchema,
});

export const conditionGradeSchema = z.enum(["like-new", "good", "fair"]);
export type ConditionGrade = z.infer<typeof conditionGradeSchema>;

/** Used items are listed by individuals, not stores. Always negotiable in practice. */
export const usedItemSchema = z.object({
  id: uuidSchema,
  slug: slugSchema,
  seller_id: uuidSchema,
  seller_name: z.string(),
  title: z.string(),
  description: z.string(),
  category: storeCategorySchema,
  condition_grade: conditionGradeSchema,
  price_kobo: koboSchema,
  negotiable: z.boolean(),
  images: z.array(imageSchema).min(1),
  city_id: uuidSchema,
  area_id: uuidSchema,
  verification: z.array(verificationLevelSchema),
  views: z.int().nonnegative(),
  is_demo: demoFlagSchema,
  created_at: isoDateSchema,
  /** Used items must say what is wrong with them. Empty means "nothing known". */
  known_faults: z.array(z.string()).optional(),
  /** A used item is a product with a condition grade. This discriminator lets
   *  the cart and order tables hold both without a nullable shotgun. */
  item_kind: z.literal("used"),
});

export const rentalCategorySchema = z.enum([
  "camera",
  "lighting",
  "drone",
  "sound",
  "generator",
  "event",
  "furniture",
  "vehicle",
]);
export type RentalCategory = z.infer<typeof rentalCategorySchema>;

export const rentalItemSchema = z.object({
  id: uuidSchema,
  slug: slugSchema,
  name: z.string(),
  owner_name: z.string(),
  vendor_id: uuidSchema,
  category: rentalCategorySchema,
  description: z.string(),
  price_per_day_kobo: koboSchema,
  deposit_kobo: koboSchema,
  images: z.array(imageSchema).min(1),
  rating: ratingSchema,
  review_count: z.int().nonnegative(),
  city_id: uuidSchema,
  area_id: uuidSchema,
  min_days: z.int().positive(),
  max_days: z.int().positive(),
  specs: z.array(z.string()),
  available_from: isoDateSchema,
  verification: z.array(verificationLevelSchema),
  integrity_score: integrityScoreSchema,
  is_demo: demoFlagSchema,
  price_per_hour_kobo: koboSchema.nullable().optional(),
  price_per_week_kobo: koboSchema.nullable().optional(),
  rules: z.array(z.string()).optional(),
  damage_policy: z.string().optional(),
  latitude: z.number().optional(),
  longitude: z.number().optional(),
});

export const spaceTypeSchema = z.enum(["short_let", "event_hall", "studio", "co_working"]);
export type SpaceType = z.infer<typeof spaceTypeSchema>;

export const spaceSchema = z.object({
  id: uuidSchema,
  slug: slugSchema,
  name: z.string(),
  host_name: z.string(),
  type: spaceTypeSchema,
  description: z.string(),
  price_kobo: koboSchema,
  price_unit: z.enum(["night", "day", "hour"]),
  capacity: z.int().positive(),
  bedrooms: z.int().nonnegative().nullable(),
  bathrooms: z.int().nonnegative().nullable(),
  amenities: z.array(z.string()),
  images: z.array(imageSchema).min(1),
  rating: ratingSchema,
  review_count: z.int().nonnegative(),
  city_id: uuidSchema,
  area_id: uuidSchema,
  verification: z.array(verificationLevelSchema),
  instant_book: z.boolean(),
  is_demo: demoFlagSchema,
  house_rules: z.array(z.string()).optional(),
  cancellation_policy: z.string().optional(),
  cleaning_fee_kobo: koboSchema.optional(),
  min_nights: z.int().positive().optional(),
  latitude: z.number().optional(),
  longitude: z.number().optional(),
});

export const placeCategorySchema = z.enum([
  "hotel",
  "lounge",
  "pharmacy",
  "hospital",
  "restaurant",
  "bank",
  "supermarket",
  "gym",
]);
export type PlaceCategory = z.infer<typeof placeCategorySchema>;

export const placeSchema = z.object({
  id: uuidSchema,
  slug: slugSchema,
  name: z.string(),
  category: placeCategorySchema,
  description: z.string(),
  address: z.string(),
  city_id: uuidSchema,
  area_id: uuidSchema,
  latitude: z.number(),
  longitude: z.number(),
  rating: ratingSchema,
  review_count: z.int().nonnegative(),
  price_level: z.int().min(1).max(4),
  is_open_now: z.boolean(),
  opens_at: z.string().nullable(),
  closes_at: z.string().nullable(),
  phone: z.string(),
  image_url: z.string(),
  is_demo: demoFlagSchema,
  whatsapp: z.string().optional(),
  website: z.string().optional(),
  week_hours: weekHoursSchema.optional(),
  claimed: z.boolean().optional(),
  images: z.array(imageSchema).optional(),
});

export type Service = z.infer<typeof serviceSchema>;
export type Professional = z.infer<typeof professionalSchema>;
export type Store = z.infer<typeof storeSchema>;
export type Product = z.infer<typeof productSchema>;
export type UsedItem = z.infer<typeof usedItemSchema>;
export type RentalItem = z.infer<typeof rentalItemSchema>;
export type Space = z.infer<typeof spaceSchema>;
export type Place = z.infer<typeof placeSchema>;

/** Anything that can sit in a listing grid. */
export type Listing = Professional | Product | RentalItem | Space | Place | Store | UsedItem;

/* --------------------------------------------------------------------------
   Display labels. One map per taxonomy so no screen invents its own wording.
   -------------------------------------------------------------------------- */
export const PROFESSIONAL_CATEGORY_LABELS: Record<ProfessionalCategory, string> = {
  electrician: "Electrician",
  plumber: "Plumber",
  carpenter: "Carpenter",
  cleaner: "Cleaner",
  painter: "Painter",
  makeup_artist: "Makeup artist",
  photographer: "Photographer",
  tailor: "Tailor",
  tiler: "Tiler",
  ac_technician: "AC technician",
  generator_repair: "Generator repair",
  caterer: "Caterer",
  hairstylist: "Hairstylist",
  welder: "Welder",
  mover: "Mover",
  event_planner: "Event planner",
};

export const STORE_CATEGORY_LABELS: Record<StoreCategory, string> = {
  perfumes: "Perfumes",
  fashion: "Fashion",
  shoes: "Shoes",
  bags: "Bags",
  electronics: "Electronics",
  home: "Home",
  beauty: "Beauty",
  groceries: "Groceries",
};

export const RENTAL_CATEGORY_LABELS: Record<RentalCategory, string> = {
  camera: "Cameras",
  lighting: "Lighting",
  drone: "Drones",
  sound: "Sound systems",
  generator: "Generators",
  event: "Event equipment",
  furniture: "Furniture",
  vehicle: "Vehicles",
};

export const SPACE_TYPE_LABELS: Record<SpaceType, string> = {
  short_let: "Short let",
  event_hall: "Event hall",
  studio: "Studio",
  co_working: "Co-working desk",
};

export const PLACE_CATEGORY_LABELS: Record<PlaceCategory, string> = {
  hotel: "Hotel",
  lounge: "Lounge",
  pharmacy: "Pharmacy",
  hospital: "Hospital",
  restaurant: "Restaurant",
  bank: "Bank",
  supermarket: "Supermarket",
  gym: "Gym",
};

export const CONDITION_GRADE_LABELS: Record<ConditionGrade, string> = {
  "like-new": "Like new",
  good: "Good",
  fair: "Fair",
};

export const PRICE_UNIT_LABELS: Record<PriceUnit, string> = {
  fixed: "",
  hour: "hour",
  day: "day",
  night: "night",
  job: "job",
  month: "month",
};

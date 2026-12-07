import { z } from "zod";

/**
 * Primitive building blocks for every schema in the contract.
 *
 * Money is ALWAYS an integer number of kobo, named `*_kobo`. Divide by 100 at
 * the very last moment, inside `formatNaira()`. Never store naira floats.
 */

export const uuidSchema = z.uuid();

/** ISO-8601 timestamp, e.g. 2026-11-04T09:12:00.000Z */
export const isoDateSchema = z.iso.datetime({ offset: true }).or(z.iso.datetime());

/** Integer kobo. Naira × 100. Never negative, never fractional. */
export const koboSchema = z.int().nonnegative();
export const signedKobo = z.int();

export const slugSchema = z
  .string()
  .min(2)
  .max(96)
  .regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, "Use lowercase kebab-case");

export const ratingSchema = z.number().min(0).max(5);
export const scoreSchema = z.int().min(0).max(100);
/** Integrity Score as stored: `null` until a provider has enough history (new provider). */
export const integrityScoreSchema = scoreSchema.nullable();
export const percentSchema = z.number().min(0).max(100);

export const imageSchema = z.object({
  url: z.string(),
  alt: z.string(),
  width: z.int().positive().optional(),
  height: z.int().positive().optional(),
});

export type Image = z.infer<typeof imageSchema>;

/** Every seeded row carries this so demo data can never be mistaken for real. */
export const demoFlagSchema = z.literal(true);

export const cursorPageSchema = <T extends z.ZodType>(item: T) =>
  z.object({
    items: z.array(item),
    next_cursor: z.string().nullable(),
    total: z.int().nonnegative(),
  });

export type CursorPage<T> = {
  items: T[];
  next_cursor: string | null;
  total: number;
};

export type SortDirection = "asc" | "desc";

export const sortDirectionSchema = z.enum(["asc", "desc"]);

export const sortOptionSchema = z.object({
  key: z.string(),
  direction: sortDirectionSchema.default("desc"),
  label: z.string(),
});

export type SortOption = z.infer<typeof sortOptionSchema>;

/** Standard error envelope returned by every repository call. */
export class RepoError extends Error {
  readonly code: RepoErrorCode;
  readonly retryable: boolean;

  constructor(code: RepoErrorCode, message: string, retryable = true) {
    super(message);
    this.name = "RepoError";
    this.code = code;
    this.retryable = retryable;
  }
}

export const repoErrorCodeSchema = z.enum([
  "network",
  "timeout",
  "not_found",
  "validation",
  "unauthorised",
  "rate_limited",
  "server",
]);

export type RepoErrorCode = z.infer<typeof repoErrorCodeSchema>;

export const OK = { ok: true } as const;

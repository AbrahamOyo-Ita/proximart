import { z } from "zod";

/**
 * Public runtime configuration. Everything here is inlined at build time by
 * Next.js, so it must be read as `process.env.NEXT_PUBLIC_*` and never passed
 * around as a dynamic key. Never put a secret in a NEXT_PUBLIC_ variable.
 */
const publicEnvSchema = z.object({
  NEXT_PUBLIC_DATA_SOURCE: z.enum(["mock", "supabase"]).default("mock"),
  NEXT_PUBLIC_SHOW_DEMO_BADGE: z.enum(["true", "false"]).default("false"),
  NEXT_PUBLIC_MOCK_FAILURE_RATE: z.coerce.number().min(0).max(1).default(0.03),
  NEXT_PUBLIC_APP_URL: z.string().default("http://localhost:3000"),
});

const parsed = publicEnvSchema.safeParse({
  NEXT_PUBLIC_DATA_SOURCE: process.env.NEXT_PUBLIC_DATA_SOURCE ?? "mock",
  NEXT_PUBLIC_SHOW_DEMO_BADGE: process.env.NEXT_PUBLIC_SHOW_DEMO_BADGE ?? "false",
  NEXT_PUBLIC_MOCK_FAILURE_RATE: process.env.NEXT_PUBLIC_MOCK_FAILURE_RATE ?? "0.03",
  NEXT_PUBLIC_APP_URL: process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000",
});

if (!parsed.success) {
  // Fail loudly in development, fall back to safe defaults in production so a
  // typo in an env var can never take the app down.
  if (process.env.NODE_ENV !== "production") {
    console.error("Invalid public env:", parsed.error.flatten().fieldErrors);
  }
}

const raw = parsed.success
  ? parsed.data
  : {
      NEXT_PUBLIC_DATA_SOURCE: "mock" as const,
      NEXT_PUBLIC_SHOW_DEMO_BADGE: "false" as const,
      NEXT_PUBLIC_MOCK_FAILURE_RATE: 0.03,
      NEXT_PUBLIC_APP_URL: "http://localhost:3000",
    };

export const env = {
  dataSource: raw.NEXT_PUBLIC_DATA_SOURCE,
  showDemoBadge: raw.NEXT_PUBLIC_SHOW_DEMO_BADGE === "true",
  mockFailureRate: raw.NEXT_PUBLIC_MOCK_FAILURE_RATE,
  appUrl: raw.NEXT_PUBLIC_APP_URL,
  isDev: process.env.NODE_ENV === "development",
  isProd: process.env.NODE_ENV === "production",
} as const;

export type DataSource = typeof env.dataSource;

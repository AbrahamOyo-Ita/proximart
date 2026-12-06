import { dataConfig } from "./config";
import { mockRepositories } from "./mock";
import type { Repositories } from "./types";

/**
 * The one place the implementation is chosen. Components and hooks only ever
 * import `repositories` from here (through features/*, never directly).
 * When the Supabase implementation lands, add it to this switch and nothing
 * above the data layer changes.
 */
function selectRepositories(): Repositories {
  switch (dataConfig.source) {
    case "supabase":
      // Intentionally not implemented yet: the backend is being built in
      // parallel. Failing loudly beats silently serving mock data in prod.
      throw new Error(
        "NEXT_PUBLIC_DATA_SOURCE=supabase is not implemented yet. The Supabase repositories land with the backend.",
      );
    case "mock":
    default:
      return mockRepositories;
  }
}

export const repositories: Repositories = selectRepositories();

export type { Repositories } from "./types";
export { dataConfig } from "./config";
export { DEMO_DATE, dealCountdown, nextFreeWeekend } from "./demo-clock";
export { fixtures } from "./mock";

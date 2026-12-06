import type { OnboardingRole, UseCase } from "@proximart/shared";

/**
 * Which setup flow answers which answer.
 *
 * A person who sells used items and rents gear sees one "finish setting up"
 * card for the first thing they picked; the rest live in Account, so nobody is
 * pushed through two steppers in a row.
 */
export const ONBOARDING_FOR_USE: Partial<Record<UseCase, OnboardingRole>> = {
  offer_services: "professional",
  sell_products: "vendor",
  sell_used: "seller",
  rent_out: "rental",
  list_space: "space",
  list_business: "business",
};

export function onboardingRoleForUses(uses: UseCase[]): OnboardingRole | null {
  for (const use of uses) {
    const role = ONBOARDING_FOR_USE[use];
    if (role) return role;
  }
  return null;
}

export function onboardingHrefForUses(uses: UseCase[]): string | null {
  const role = onboardingRoleForUses(uses);
  return role ? `/onboarding/${role}` : null;
}

export const ONBOARDING_INTRO: Record<OnboardingRole, { title: string; description: string }> = {
  professional: {
    title: "Set up your professional profile",
    description: "Ten short steps. You can leave at any point and pick up where you stopped.",
  },
  vendor: {
    title: "Open your store",
    description: "Seven steps: your shop, your hours, your first product.",
  },
  seller: {
    title: "Sell your first item",
    description: "Three steps. A phone and a photo is usually enough.",
  },
  rental: {
    title: "List your gear",
    description: "Five steps: what you have, what it costs, and when it is free.",
  },
  space: {
    title: "List your space",
    description: "Six steps: the space, its hours, its price and its house rules.",
  },
  business: {
    title: "Claim your business",
    description: "Find your business, prove it is yours, and keep the details right.",
  },
};

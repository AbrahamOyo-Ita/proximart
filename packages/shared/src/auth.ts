import type { CitySlug } from "./schemas/geo";

/**
 * Authentication and onboarding contracts.
 *
 * These live in the shared package because three layers speak them: the auth
 * repository, the Supabase implementation that will replace it, and the UI.
 * Nothing here imports React or a client API — swap the repo and the types stay
 * put.
 */

export type AuthMethod = "phone" | "email" | "google" | "passkey";

/** Why a code was sent. One challenge type covers every flow. */
export type AuthPurpose = "sign_up" | "sign_in" | "reset_password" | "change_phone";

/** What somebody came to Proximart to do, asked once at sign-up. */
export type UseCase =
  | "find"
  | "offer_services"
  | "sell_products"
  | "sell_used"
  | "rent_out"
  | "list_space"
  | "list_business"
  | "run_business";

export type AuthChallenge = {
  id: string;
  purpose: AuthPurpose;
  channel: "phone" | "email";
  /** Masked for display: "0803 ••• 4567", "a•••@gmail.com". */
  destination: string;
  resend_available_at: string;
  expires_at: string;
  attempts_left: number;
};

export type AuthAccount = {
  id: string;
  full_name: string;
  phone: string | null;
  email: string | null;
  /** Any account role. Admin is not offered at sign-up. */
  role: "customer" | "professional" | "vendor" | "rental_owner" | "space_owner" | "business_owner" | "admin";
  city_slug: CitySlug | null;
  area_slug: string | null;
  uses: UseCase[];
  created_at: string;
};

export type AuthSession = {
  account: AuthAccount;
  access_token: string;
  issued_at: string;
};

export type AuthFailureCode =
  | "invalid_phone"
  | "invalid_email"
  | "weak_password"
  | "email_in_use"
  | "phone_in_use"
  | "wrong_code"
  | "code_expired"
  | "rate_limited"
  | "wrong_password"
  | "account_not_found"
  | "delivery_failed"
  | "passkey_unavailable"
  | "network";

/**
 * The only error shape the auth UI ever sees. `message` is already written for
 * a person — no codes, no stack traces, no "error 500".
 */
export class AuthError extends Error {
  readonly code: AuthFailureCode;
  readonly retryAfterSeconds?: number;
  readonly attemptsLeft?: number;

  constructor(
    code: AuthFailureCode,
    message: string,
    options: { retryAfterSeconds?: number; attemptsLeft?: number } = {},
  ) {
    super(message);
    this.name = "AuthError";
    this.code = code;
    this.retryAfterSeconds = options.retryAfterSeconds;
    this.attemptsLeft = options.attemptsLeft;
  }
}

export type DeviceSession = {
  id: string;
  device: string;
  browser: string;
  city: string;
  last_active_at: string;
  current: boolean;
};

export type PasskeySummary = {
  id: string;
  label: string;
  created_at: string;
  last_used_at: string | null;
};

export type SignUpProfile = {
  first_name: string;
  city_slug: CitySlug;
  area_slug: string;
  uses: UseCase[];
};

export type OnboardingRole =
  | "professional"
  | "vendor"
  | "seller"
  | "rental"
  | "space"
  | "business";

export type OnboardingDraft = {
  id: string;
  role: OnboardingRole;
  /** 0-based index of the step the person was last on. */
  step: number;
  data: Record<string, unknown>;
  updated_at: string;
  completed_at: string | null;
};

export type BankOption = { code: string; name: string };

export type AccountResolution = {
  account_name: string;
  account_number: string;
  bank_name: string;
};

export type ClaimablePlace = {
  id: string;
  name: string;
  address: string;
  city_slug: CitySlug;
  claimed: boolean;
};

/** What each answer to "How will you use Proximart?" is called on screen. */
export const USE_CASE_LABELS: Record<UseCase, { label: string; description: string }> = {
  find: { label: "Find services and products", description: "Book, shop and pay bills" },
  offer_services: { label: "Offer my services", description: "Get jobs from people nearby" },
  sell_products: { label: "Sell products", description: "Run a store with delivery or pickup" },
  sell_used: { label: "Sell used items", description: "Phones, furniture, anything you no longer need" },
  rent_out: { label: "Rent out items", description: "Cameras, sound, generators, by the day" },
  list_space: { label: "List a space", description: "Short lets, halls, studios, desks" },
  list_business: { label: "List my business", description: "Claim a shop, lounge, pharmacy or gym" },
  run_business: { label: "Run my business page", description: "Hours, menu, photos and reviews" },
};

export const ONBOARDING_ROLE_LABELS: Record<OnboardingRole, string> = {
  professional: "Professional",
  vendor: "Vendor",
  seller: "Used items seller",
  rental: "Rental owner",
  space: "Space owner",
  business: "Business owner",
};

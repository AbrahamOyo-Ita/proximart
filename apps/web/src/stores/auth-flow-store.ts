"use client";

import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";
import type { CitySlug } from "@proximart/shared";
import type { AuthChallenge, UseCase } from "@proximart/shared";

export type SignUpStep = "method" | "phone" | "email" | "verify" | "about" | "uses" | "success";
export type SignInStep =
  | "method"
  | "phone"
  | "email"
  | "verify"
  | "reset-email"
  | "reset-code"
  | "reset-password";
export type AuthMode = "sign-up" | "sign-in";

type AuthFlowState = {
  mode: AuthMode;
  signUpStep: SignUpStep;
  signInStep: SignInStep;
  method: "phone" | "email" | "google" | null;

  phone: string;
  email: string;
  password: string;
  challenge: AuthChallenge | null;
  signUpToken: string | null;

  /** The address typed on the "Forgot password" screen. */
  resetEmail: string;
  /** The code confirmed on the reset screen; held in memory only. */
  resetCode: string;
  firstName: string;
  citySlug: CitySlug | null;
  areaSlug: string | null;
  uses: UseCase[];
  /** Set when a seller role was chosen at the end of sign-up. */
  storeSetupOffered: boolean;
  storeHref: string | null;

  set: (patch: Partial<Omit<AuthFlowState, "set" | "reset" | "back" | "go">>) => void;
  go: (step: {
    mode?: AuthMode;
    signUp?: SignUpStep;
    signIn?: SignInStep;
    method?: "phone" | "email" | "google" | null;
  }) => void;
  back: () => void;
  reset: () => void;
  toggleUse: (use: UseCase) => void;
};

const INITIAL = {
  mode: "sign-up" as AuthMode,
  signUpStep: "method" as SignUpStep,
  signInStep: "method" as SignInStep,
  method: null,
  phone: "",
  email: "",
  password: "",
  challenge: null,
  signUpToken: null,
  resetEmail: "",
  resetCode: "",
  firstName: "",
  citySlug: null,
  areaSlug: null,
  uses: ["find"] as UseCase[],
  storeSetupOffered: false,
  storeHref: null,
};

/** Where "Back" goes from each step. Verification is one-way; the code is spent. */
export const SIGN_UP_BACK: Record<SignUpStep, SignUpStep | null> = {
  method: null,
  phone: "method",
  email: "method",
  verify: "method",
  about: "method",
  uses: "about",
  success: null,
};

export const SIGN_IN_BACK: Record<SignInStep, SignInStep | null> = {
  method: null,
  phone: "method",
  email: "method",
  verify: "phone",
  "reset-email": "email",
  "reset-code": "reset-email",
  "reset-password": "reset-code",
};

export const useAuthFlowStore = create<AuthFlowState>()(
  persist(
    (set, get) => ({
      ...INITIAL,

      set: (patch) => set(patch),

      go: ({ mode, signUp, signIn, method }) =>
        set((state) => ({
          mode: mode ?? state.mode,
          signUpStep: signUp ?? state.signUpStep,
          signInStep: signIn ?? state.signInStep,
          method: method === undefined ? state.method : method,
        })),

      back: () => {
        const state = get();
        if (state.mode === "sign-up") {
          const previous = SIGN_UP_BACK[state.signUpStep];
          if (previous) set({ signUpStep: previous });
          return;
        }
        const previous = SIGN_IN_BACK[state.signInStep];
        if (previous) set({ signInStep: previous });
      },

      reset: () => set({ ...INITIAL }),

      toggleUse: (use) => {
        const state = get();
        // "Find services and products" is the reason everyone is here; it stays.
        if (use === "find") return;
        set({
          uses: state.uses.includes(use)
            ? state.uses.filter((entry) => entry !== use)
            : [...state.uses, use],
        });
      },
    }),
    {
      name: "proximart.auth-flow.v1",
      storage: createJSONStorage(() => sessionStorage),
      // Draft answers survive a reload or a trip to another tab. Secrets do not:
      // the password, the code and the challenge stay in memory only.
      partialize: (state) => ({
        mode: state.mode,
        signUpStep: state.signUpStep,
        signInStep: state.signInStep,
        method: state.method,
        phone: state.phone,
        email: state.email,
        firstName: state.firstName,
        citySlug: state.citySlug,
        areaSlug: state.areaSlug,
        uses: state.uses,
      }),
    },
  ),
);

/** 0–1 for the thin progress bar. Sign-in is a single screen, so it has no bar. */
export function signUpProgress(step: SignUpStep): number {
  const order: SignUpStep[] = ["method", "phone", "email", "verify", "about", "uses", "success"];
  const index = order.indexOf(step);
  if (step === "method") return 0;
  return Math.min(1, index / (order.length - 2));
}

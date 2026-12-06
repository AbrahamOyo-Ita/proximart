"use client";

import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";

/**
 * What the visitor tried to do before we asked them to sign in.
 *
 * The intent is persisted to sessionStorage so a reload (or a trip to the
 * sign-up page and back) does not lose the reason they were interrupted. The
 * *callback* cannot be serialised, so it lives in use-require-auth.ts and only
 * survives in the current document — when it is gone we fall back to the
 * intent's own destination.
 */
export type AuthIntentType =
  | "save"
  | "follow"
  | "chat"
  | "call"
  | "request_quote"
  | "book"
  | "rent"
  | "reserve"
  | "make_offer"
  | "checkout"
  | "buy_data"
  | "pay_bill"
  | "review"
  | "report"
  | "list"
  | "sell";

export type AuthIntent = {
  type: AuthIntentType;
  /** Short object of the verb, e.g. "this professional", "your cart". */
  target: string;
  targetId?: string;
  /** Route to continue on when no in-page callback exists. */
  next?: string;
};

/** Verb phrases used in the sheet headline: "Sign in to save this professional". */
export const INTENT_PHRASE: Record<AuthIntentType, string> = {
  save: "save",
  follow: "follow",
  chat: "message",
  call: "call",
  request_quote: "request a quote",
  book: "book",
  rent: "rent",
  reserve: "reserve",
  make_offer: "make an offer",
  checkout: "check out",
  buy_data: "buy data",
  pay_bill: "pay a bill",
  review: "leave a review",
  report: "report a listing",
  list: "list an item",
  sell: "start selling",
};

type AuthIntentState = {
  open: boolean;
  intent: AuthIntent | null;
  pending: AuthIntent | null;
  openSheet: (intent: AuthIntent) => void;
  closeSheet: () => void;
  setPending: (intent: AuthIntent | null) => void;
};

export const useAuthIntentStore = create<AuthIntentState>()(
  persist(
    (set) => ({
      open: false,
      intent: null,
      pending: null,
      openSheet: (intent) => set({ open: true, intent, pending: intent }),
      closeSheet: () => set({ open: false }),
      setPending: (pending) => set({ pending }),
    }),
    {
      name: "proximart.auth-intent.v1",
      storage: createJSONStorage(() => sessionStorage),
      // Only the intent survives a reload; an open sheet does not.
      partialize: (state) => ({ pending: state.pending }),
    },
  ),
);

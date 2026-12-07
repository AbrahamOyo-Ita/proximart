"use client";

import { createContext, useContext } from "react";
import type { AuthSession } from "@proximart/shared";

export type AuthSurface = "sheet" | "page";

type AuthFlowContextValue = {
  surface: AuthSurface;
  /** Called by a step the moment the session exists. */
  authenticated: (session: AuthSession, kind: "sign-up" | "sign-in") => void;
  /** Called by the success screen (or its timer) to run the pending action. */
  continueAfterSuccess: () => void;
  /** Switch between the create-account and sign-in funnels in place. */
  switchMode: (mode: "sign-up" | "sign-in") => void;
};

const AuthFlowContext = createContext<AuthFlowContextValue | null>(null);

export const AuthFlowProvider = AuthFlowContext.Provider;

export function useAuthFlow(): AuthFlowContextValue {
  const value = useContext(AuthFlowContext);
  if (!value) throw new Error("useAuthFlow must be used inside <AuthFlow>");
  return value;
}

/** The surface a step is drawn on, or null outside the flow (tests, previews). */
export function useAuthSurface(): AuthSurface | null {
  return useContext(AuthFlowContext)?.surface ?? null;
}

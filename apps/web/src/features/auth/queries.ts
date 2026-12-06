"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useCallback, useEffect, useState } from "react";
import { repositories } from "@/data";
import { AuthError, type AuthSession, type SignUpProfile } from "@proximart/shared";
import { useSessionStore } from "@/stores/session-store";
import { queryKeys } from "../query-keys";

/**
 * The only place the app talks to the auth repository.
 *
 * Every function here is a thin, typed call. Swapping the mock for Supabase
 * Auth means changing `data/index.ts` — not one line above this file.
 */

export { AuthError };

/** Turn anything thrown into the one error shape the UI renders. */
export function asAuthError(error: unknown): AuthError {
  if (error instanceof AuthError) return error;
  return new AuthError(
    "network",
    "Something went wrong on the way to us. Check your connection and try again.",
  );
}

/* -------------------------------------------------------------------------- */
/* Sign-up                                                                    */
/* -------------------------------------------------------------------------- */

export const startPhoneSignUp = (phone: string) => repositories.auth.startPhoneSignUp(phone);
export const startEmailSignUp = (email: string, password: string) =>
  repositories.auth.startEmailSignUp(email, password);
export const startGoogleSignUp = () => repositories.auth.startGoogleSignUp();
export const verifySignUpCode = (challengeId: string, code: string) =>
  repositories.auth.verifyCode(challengeId, code);
export const resendCode = (challengeId: string) => repositories.auth.resendCode(challengeId);
export const completeSignUp = (input: {
  sign_up_token: string;
  phone: string | null;
  email: string | null;
  password: string | null;
  profile: SignUpProfile;
}) => repositories.auth.completeSignUp(input);

/* -------------------------------------------------------------------------- */
/* Sign-in, reset, passkeys                                                   */
/* -------------------------------------------------------------------------- */

export const signInWithPassword = (email: string, password: string) =>
  repositories.auth.signInWithPassword(email, password);
export const startPhoneSignIn = (phone: string) => repositories.auth.startPhoneSignIn(phone);
export const verifySignInCode = (challengeId: string, code: string) =>
  repositories.auth.verifySignInCode(challengeId, code);
export const signInWithGoogle = () => repositories.auth.signInWithGoogle();
export const signInWithPasskey = () => repositories.auth.signInWithPasskey();
export const requestPasswordReset = (email: string) =>
  repositories.auth.requestPasswordReset(email);
export const verifyResetCode = (challengeId: string, code: string) =>
  repositories.auth.verifyResetCode(challengeId, code);
export const resetPassword = (challengeId: string, code: string, newPassword: string) =>
  repositories.auth.resetPassword(challengeId, code, newPassword);

/** WebAuthn is a browser capability, not a server one. */
export function usePasskeySupport(): boolean {
  const [supported] = useState(
    () => typeof window !== "undefined" && repositories.auth.isPasskeySupported(),
  );
  return supported;
}

/* -------------------------------------------------------------------------- */
/* Session                                                                    */
/* -------------------------------------------------------------------------- */

/** Read the persisted session once, and mirror it into the store. */
export function useSessionHydration(): void {
  const signInWithAccount = useSessionStore((state) => state.signInWithAccount);
  const markHydrated = useSessionStore((state) => state.markHydrated);

  useEffect(() => {
    let cancelled = false;
    repositories.auth
      .getSession()
      .then((session) => {
        if (cancelled) return;
        if (session) signInWithAccount(session.account);
        markHydrated();
      })
      .catch(() => {
        if (!cancelled) markHydrated();
      });
    return () => {
      cancelled = true;
    };
  }, [signInWithAccount, markHydrated]);
}

/** Everything a successful sign-in or sign-up has to do, in one place. */
export function useApplySession() {
  const signInWithAccount = useSessionStore((state) => state.signInWithAccount);
  const queryClient = useQueryClient();

  return useCallback(
    (session: AuthSession) => {
      signInWithAccount(session.account);
      // Anything cached for the visitor may be wrong for this account.
      void queryClient.invalidateQueries();
      return session;
    },
    [queryClient, signInWithAccount],
  );
}

export function useSignOut() {
  const signOut = useSessionStore((state) => state.signOut);
  const queryClient = useQueryClient();

  return useCallback(async () => {
    await repositories.auth.signOut();
    signOut();
    queryClient.clear();
  }, [queryClient, signOut]);
}

export function useDeviceSessions() {
  return useQuery({
    queryKey: queryKeys.auth.sessions,
    queryFn: () => repositories.auth.listSessions(),
    staleTime: 30_000,
  });
}

export function useRevokeSession() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => repositories.auth.revokeSession(id),
    onSuccess: (sessions) => queryClient.setQueryData(queryKeys.auth.sessions, sessions),
  });
}

export function useRevokeOtherSessions() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => repositories.auth.revokeOtherSessions(),
    onSuccess: (sessions) => queryClient.setQueryData(queryKeys.auth.sessions, sessions),
  });
}

export function useChangePassword() {
  return useMutation({
    mutationFn: (input: { currentPassword: string; newPassword: string }) =>
      repositories.auth.changePassword(input.currentPassword, input.newPassword),
  });
}

export const startPhoneChange = (phone: string) => repositories.auth.startPhoneChange(phone);
export const confirmPhoneChange = (challengeId: string, code: string) =>
  repositories.auth.confirmPhoneChange(challengeId, code);

export function usePasskeys() {
  return useQuery({
    queryKey: queryKeys.auth.passkeys,
    queryFn: () => repositories.auth.listPasskeys(),
    staleTime: 30_000,
  });
}

export function useRemovePasskey() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => repositories.auth.removePasskey(id),
    onSuccess: (passkeys) => queryClient.setQueryData(queryKeys.auth.passkeys, passkeys),
  });
}

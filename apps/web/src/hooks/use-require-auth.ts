"use client";

import { useCallback } from "react";
import { useSessionStore } from "@/stores/session-store";
import { useAuthIntentStore, type AuthIntent } from "@/stores/auth-intent-store";

/**
 * The one callback queued behind the sign-in sheet. Module scope on purpose:
 * it is a function, so it can never be serialised into storage, and it is only
 * valid for the document in which the visitor clicked.
 */
let queuedAction: (() => void) | null = null;

export function takeQueuedAction(): (() => void) | null {
  const action = queuedAction;
  queuedAction = null;
  return action;
}

export function dropQueuedAction(): void {
  queuedAction = null;
}

/**
 * useRequireAuth(intent) — call it from the handler of any action that needs an
 * account. Signed in: runs immediately. Visitor: opens the sheet with the right
 * headline and remembers what to finish once they are in.
 *
 *   const requireAuth = useRequireAuth();
 *   requireAuth({ type: "save", target: "this professional" }, () => save(id));
 */
export function useRequireAuth() {
  const isAuthenticated = useSessionStore((state) => state.isAuthenticated);
  const openSheet = useAuthIntentStore((state) => state.openSheet);

  return useCallback(
    (intent: AuthIntent, run?: () => void): boolean => {
      if (isAuthenticated) {
        run?.();
        return true;
      }
      queuedAction = run ?? null;
      openSheet(intent);
      return false;
    },
    [isAuthenticated, openSheet],
  );
}

/** Headline for the sheet: "Sign in to save this professional". */
export function intentHeadline(intent: AuthIntent): string {
  return `Sign in to ${phrase(intent)} ${intent.target}`;
}

function phrase(intent: AuthIntent): string {
  // Imported lazily to keep this module free of store internals at load time.
  return PHRASES[intent.type];
}

import { INTENT_PHRASE as PHRASES } from "@/stores/auth-intent-store";

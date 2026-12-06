"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { useAuthFlowStore } from "@/stores/auth-flow-store";
import { AuthFlow } from "./auth-flow";

/**
 * The full-page version of the flow, for people who arrive at /sign-in or
 * /sign-up directly. Same steps as the sheet — only the frame differs.
 */
export function AuthPage({ mode, next }: { mode: "sign-up" | "sign-in"; next?: string | null }) {
  const router = useRouter();

  // A direct visit always starts at the top of that funnel, never mid-verify.
  useEffect(() => {
    useAuthFlowStore.getState().go({ mode, signUp: "method", signIn: "method" });
  }, [mode]);

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-1.5">
        <h1 className="text-h2 font-semibold text-pretty text-ink">
          {mode === "sign-up" ? "Create your account" : "Welcome back"}
        </h1>
        <p className="text-body-sm text-pretty text-ink-muted">
          {mode === "sign-up"
            ? "One account for bookings, shopping, rentals and bills in Calabar and Uyo."
            : "Sign in to pick up where you left off."}
        </p>
      </div>

      <AuthFlow surface="page" mode={mode} next={next} onClose={() => router.push("/")} />
    </div>
  );
}

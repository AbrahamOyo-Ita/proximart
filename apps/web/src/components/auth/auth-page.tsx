"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { useAuthFlowStore } from "@/stores/auth-flow-store";
import { AuthFlow } from "./auth-flow";

/**
 * The full-page version of the flow, for people who arrive at /sign-in or
 * /sign-up directly. Same steps as the sheet — only the frame differs. The
 * step's own title is the page heading (see StepFrame), so this adds only a
 * small eyebrow above it.
 */
export function AuthPage({ mode, next }: { mode: "sign-up" | "sign-in"; next?: string | null }) {
  const router = useRouter();

  // A direct visit always starts at the top of that funnel, never mid-verify.
  useEffect(() => {
    useAuthFlowStore.getState().go({ mode, signUp: "method", signIn: "method" });
  }, [mode]);

  return (
    <div className="flex flex-col gap-6">
      <p className="pm-eyebrow text-ink-muted">
        <span aria-hidden="true" className="size-1.5 rounded-full bg-lime" />
        {mode === "sign-up" ? "New account" : "Sign in"}
      </p>
      <AuthFlow surface="page" mode={mode} next={next} onClose={() => router.push("/")} />
    </div>
  );
}

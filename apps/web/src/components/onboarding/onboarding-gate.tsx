"use client";

import { ProgressBar } from "@proximart/ui";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import type { OnboardingRole } from "@proximart/shared";
import { useSessionStore } from "@/stores/session-store";
import { OnboardingFlow } from "./onboarding-flow";

/**
 * Setup needs an account, so this waits for the restored session before it
 * decides anything. Signed out: a plain offer to sign in, with the way back
 * preserved in `next`.
 */
export function OnboardingGate({ role }: { role: OnboardingRole }) {
  const hydrated = useSessionStore((state) => state.hydrated);
  const isAuthenticated = useSessionStore((state) => state.isAuthenticated);
  const router = useRouter();

  useEffect(() => {
    if (hydrated && !isAuthenticated) {
      router.replace(`/sign-in?next=/onboarding/${role}`);
    }
  }, [hydrated, isAuthenticated, role, router]);

  if (!hydrated || !isAuthenticated) {
    return (
      <div className="mx-auto flex w-full max-w-[560px] flex-col gap-4 px-4 py-16" aria-busy="true">
        <ProgressBar value={0} indeterminate size="sm" hideValue />
        <p className="text-body-sm text-ink-muted" aria-live="polite">
          {hydrated ? "Taking you to sign in…" : "One moment…"}
        </p>
        {hydrated ? (
          <Link
            href={`/sign-in?next=/onboarding/${role}`}
            className="inline-flex min-h-11 items-center self-start rounded-md border border-line-strong px-4 text-body-sm font-medium text-ink hover:bg-surface-muted focus-visible:focus-ring focus-visible:outline-none"
          >
            Sign in to continue
          </Link>
        ) : null}
      </div>
    );
  }

  return <OnboardingFlow role={role} />;
}

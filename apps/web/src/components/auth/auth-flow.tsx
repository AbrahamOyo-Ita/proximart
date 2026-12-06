"use client";

import { ProgressBar, cn, toast } from "@proximart/ui";
import { ChevronLeft } from "lucide-react";
import { useRouter } from "next/navigation";
import { useCallback } from "react";
import type { AuthSession } from "@proximart/shared";
import { useApplySession } from "@/features/auth/queries";
import { dropQueuedAction, takeQueuedAction } from "@/hooks/use-require-auth";
import { INTENT_PHRASE, useAuthIntentStore, type AuthIntent } from "@/stores/auth-intent-store";
import {
  SIGN_IN_BACK,
  SIGN_UP_BACK,
  signUpProgress,
  useAuthFlowStore,
  type SignInStep,
  type SignUpStep,
} from "@/stores/auth-flow-store";
import { AuthFlowProvider, type AuthSurface } from "./auth-context";
import { AboutStep } from "./steps/about-step";
import { EmailStep } from "./steps/email-step";
import { MethodStep } from "./steps/method-step";
import { PhoneStep } from "./steps/phone-step";
import { ResetCodeStep } from "./steps/reset-code-step";
import { ResetEmailStep } from "./steps/reset-email-step";
import { ResetPasswordStep } from "./steps/reset-password-step";
import { SignInEmailStep } from "./steps/sign-in-email-step";
import { SuccessStep } from "./steps/success-step";
import { UsesStep } from "./steps/uses-step";
import { VerifyStep } from "./steps/verify-step";

export type AuthFlowProps = {
  surface: AuthSurface;
  /** Pages are one funnel per route; the sheet switches in place. */
  mode?: "sign-up" | "sign-in";
  /** Where to land once signed in, when a route asked for it (`?next=`). */
  next?: string | null;
  onClose?: () => void;
};

/**
 * The auth machine.
 *
 * One component owns the step, the draft answers, the session hand-off and the
 * pending action. The sheet and the two full pages render the same instance, so
 * a fix here lands in all three surfaces.
 */
export function AuthFlow({ surface, mode: forcedMode, next, onClose }: AuthFlowProps) {
  const router = useRouter();
  const applySession = useApplySession();

  const storeMode = useAuthFlowStore((state) => state.mode);
  const signUpStep = useAuthFlowStore((state) => state.signUpStep);
  const signInStep = useAuthFlowStore((state) => state.signInStep);
  const go = useAuthFlowStore((state) => state.go);
  const back = useAuthFlowStore((state) => state.back);
  const reset = useAuthFlowStore((state) => state.reset);
  const setPending = useAuthIntentStore((state) => state.setPending);

  const mode = surface === "page" ? (forcedMode ?? "sign-up") : storeMode;
  const step = mode === "sign-up" ? signUpStep : signInStep;
  const previous =
    mode === "sign-up" ? SIGN_UP_BACK[signUpStep] : SIGN_IN_BACK[signInStep];

  /** Everything that happens once there is a session: the reason they came. */
  const finish = useCallback(() => {
    const resume = useAuthIntentStore.getState().pending;
    setPending(null);

    if (surface === "sheet") {
      const action = takeQueuedAction();
      onClose?.();
      if (action) {
        action();
        toast.success("You are in", {
          description: "That action is done and saved to your account.",
        });
        return;
      }
      const destination = next ?? resume?.next;
      if (destination) router.push(destination);
      return;
    }

    dropQueuedAction();
    reset();
    router.push(next ?? resume?.next ?? "/home");
  }, [next, onClose, reset, router, setPending, surface]);

  const authenticated = useCallback(
    (session: AuthSession, kind: "sign-up" | "sign-in") => {
      applySession(session);
      if (kind === "sign-in") {
        finish();
        return;
      }
      // Sign-up keeps one screen: the success moment, then their own action.
      const first = session.account.full_name.split(" ")[0] ?? "";
      const { firstName, set } = useAuthFlowStore.getState();
      if (!firstName && first) set({ firstName: first });
      go({ signUp: "success" });
    },
    [applySession, finish, go],
  );

  const continueAfterSuccess = useCallback(() => finish(), [finish]);

  const switchMode = useCallback(
    (next: "sign-up" | "sign-in") => {
      if (surface === "page") {
        router.push(next === "sign-up" ? "/sign-up" : "/sign-in");
        return;
      }
      go({ mode: next, signUp: "method", signIn: "method" });
    },
    [go, router, surface],
  );

  const close = useCallback(() => {
    dropQueuedAction();
    // Keep the draft, drop the sensitive bits, and start at the top next time.
    go({ signUp: "method", signIn: "method" });
    onClose?.();
  }, [go, onClose]);

  const context = { surface, authenticated, continueAfterSuccess, switchMode };

  return (
    <AuthFlowProvider value={context}>
      <div className="flex flex-col gap-4">
        {mode === "sign-up" ? (
          <ProgressBar value={signUpProgress(signUpStep)} max={1} size="sm" hideValue className="pb-1" />
        ) : null}

        {previous ? (
          <button
            type="button"
            onClick={() => (previous === "method" && surface === "page" ? close() : back())}
            className="inline-flex min-h-9 items-center gap-1 self-start rounded-sm pr-2 text-body-sm font-medium text-ink-muted hover:text-ink focus-visible:focus-ring focus-visible:outline-none"
          >
            <ChevronLeft aria-hidden="true" className="size-4" strokeWidth={2} />
            Back
          </button>
        ) : null}

        <StepRenderer mode={mode} step={step} />
      </div>
    </AuthFlowProvider>
  );
}

function StepRenderer({
  mode,
  step,
}: {
  mode: "sign-up" | "sign-in";
  step: SignUpStep | SignInStep;
}) {
  if (mode === "sign-up") {
    switch (step) {
      case "phone":
        return <PhoneStep mode="sign-up" />;
      case "email":
        return <EmailStep />;
      case "verify":
        return <VerifyStep mode="sign-up" />;
      case "about":
        return <AboutStep />;
      case "uses":
        return <UsesStep />;
      case "success":
        return <SuccessStep />;
      default:
        return <MethodStep mode="sign-up" />;
    }
  }

  switch (step) {
    case "phone":
      return <PhoneStep mode="sign-in" />;
    case "email":
      return <SignInEmailStep />;
    case "verify":
      return <VerifyStep mode="sign-in" />;
    case "reset-email":
      return <ResetEmailStep />;
    case "reset-code":
      return <ResetCodeStep />;
    case "reset-password":
      return <ResetPasswordStep />;
    default:
      return <MethodStep mode="sign-in" />;
  }
}

/** Sheet headline: the intent, in the visitor's words, above every step. */
export function flowHeadline(mode: "sign-up" | "sign-in", intent: AuthIntent | null): string {
  if (!intent) return mode === "sign-up" ? "Create your account" : "Welcome back";
  const phrase = INTENT_PHRASE[intent.type];
  return mode === "sign-up"
    ? `Create an account to ${phrase} ${intent.target}`
    : `Sign in to ${phrase} ${intent.target}`;
}

export const authFlowTitleClass = cn("text-title font-semibold text-pretty text-ink");

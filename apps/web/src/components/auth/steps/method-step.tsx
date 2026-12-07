"use client";

import { Button, Divider, cn } from "@proximart/ui";
import { ChevronRight, Lock, Mail, MessageSquare, Smartphone } from "lucide-react";
import Link from "next/link";
import { useState, useSyncExternalStore } from "react";
import { asAuthError, startGoogleSignUp, signInWithGoogle, signInWithPasskey } from "@/features/auth/queries";
import { useAuthFlowStore } from "@/stores/auth-flow-store";
import { useAuthFlow } from "../auth-context";
import { GoogleMark } from "../google-mark";
import { StepError, StepFrame } from "../step-frame";

/**
 * Step 1: how do you want to prove who you are?
 *
 * Three routes, all equally weighted. Google is one tap; phone is one code;
 * email is a password you will use again. Nothing here asks for anything we do
 * not need yet.
 */
export function MethodStep({ mode }: { mode: "sign-up" | "sign-in" }) {
  const go = useAuthFlowStore((state) => state.go);
  const { authenticated, switchMode } = useAuthFlow();
  const [busy, setBusy] = useState<"google" | "passkey" | null>(null);
  const [error, setError] = useState<string | null>(null);

  const withGoogle = async () => {
    setError(null);
    setBusy("google");
    try {
      const session = mode === "sign-up" ? await startGoogleSignUp() : await signInWithGoogle();
      authenticated(session, mode);
    } catch (caught) {
      setError(asAuthError(caught).message);
    } finally {
      setBusy(null);
    }
  };

  const withPasskey = async () => {
    setError(null);
    setBusy("passkey");
    try {
      const session = await signInWithPasskey();
      authenticated(session, "sign-in");
    } catch (caught) {
      setError(asAuthError(caught).message);
    } finally {
      setBusy(null);
    }
  };

  // The server cannot know, so it says "no" and the client answers after
  // hydration — the HTML and the first client render always agree.
  const passkeySupported = useSyncExternalStore(
    subscribeNever,
    () => typeof window.PublicKeyCredential !== "undefined",
    () => false,
  );

  return (
    <StepFrame
      title={mode === "sign-up" ? "Create your account" : "Welcome back"}
      description={
        mode === "sign-up"
          ? "About a minute. One code, one name, and you are in."
          : "Pick up where you left off — bookings, saved items, bills."
      }
    >
      <StepError message={error} />

      <Button
        variant="outline"
        size="lg"
        fullWidth
        onClick={() => void withGoogle()}
        isLoading={busy === "google"}
        loadingText="Opening Google…"
        leftIcon={<GoogleMark className="size-[18px]" />}
        className="justify-center gap-2.5"
      >
        Continue with Google
      </Button>

      <Divider label="or" />

      <ul className="flex flex-col gap-2">
        <li>
          <button
            type="button"
            onClick={() => go({ signUp: "phone", signIn: "phone", method: "phone" })}
            className={choiceClass}
          >
            <span className="flex size-10 shrink-0 items-center justify-center rounded-md border border-line bg-canvas text-ink transition-colors duration-[var(--duration-fast)] group-hover:border-line-strong group-hover:text-brand">
              <Smartphone aria-hidden="true" className="size-5" strokeWidth={1.75} />
            </span>
            <span className="flex min-w-0 flex-col text-left">
              <span className="text-body font-medium text-ink">Continue with phone</span>
              <span className="text-caption text-ink-muted">A 6-digit code by SMS. No password.</span>
            </span>
            <ChevronRight aria-hidden="true" className="ml-auto size-5 shrink-0 text-ink-muted transition-transform duration-[var(--duration-fast)] group-hover:translate-x-0.5 motion-reduce:transform-none" strokeWidth={1.75} />
          </button>
        </li>
        <li>
          <button
            type="button"
            onClick={() => go({ signUp: "email", signIn: "email", method: "email" })}
            className={choiceClass}
          >
            <span className="flex size-10 shrink-0 items-center justify-center rounded-md border border-line bg-canvas text-ink transition-colors duration-[var(--duration-fast)] group-hover:border-line-strong group-hover:text-brand">
              <Mail aria-hidden="true" className="size-5" strokeWidth={1.75} />
            </span>
            <span className="flex min-w-0 flex-col text-left">
              <span className="text-body font-medium text-ink">Continue with email</span>
              <span className="text-caption text-ink-muted">
                {mode === "sign-up" ? "A password and a code to confirm." : "Your email and password."}
              </span>
            </span>
            <ChevronRight aria-hidden="true" className="ml-auto size-5 shrink-0 text-ink-muted transition-transform duration-[var(--duration-fast)] group-hover:translate-x-0.5 motion-reduce:transform-none" strokeWidth={1.75} />
          </button>
        </li>
      </ul>

      {mode === "sign-in" && passkeySupported ? (
        <button
          type="button"
          onClick={() => void withPasskey()}
          disabled={busy !== null}
          className={cn(
            "inline-flex min-h-11 items-center justify-center gap-2 rounded-md px-3 text-body-sm font-medium text-brand",
            "hover:bg-teal-50 focus-visible:focus-ring focus-visible:outline-none disabled:opacity-60",
          )}
        >
          <Lock aria-hidden="true" className="size-4" strokeWidth={1.75} />
          {busy === "passkey" ? "Waiting for your device…" : "Use a passkey"}
        </button>
      ) : null}

      <p className="text-center text-body-sm text-ink-muted">
        {mode === "sign-up" ? (
          <>
            Already have an account?{" "}
            <button
              type="button"
              onClick={() => switchMode("sign-in")}
              className={linkClass}
            >
              Sign in
            </button>
          </>
        ) : (
          <>
            New to Proximart?{" "}
            <button
              type="button"
              onClick={() => switchMode("sign-up")}
              className={linkClass}
            >
              Create an account
            </button>
          </>
        )}
      </p>

      <p className="text-center text-caption text-pretty text-ink-muted">
        By continuing you agree to our{" "}
        <Link href="/terms" className="underline underline-offset-2 hover:text-ink">
          Terms
        </Link>{" "}
        and{" "}
        <Link href="/privacy" className="underline underline-offset-2 hover:text-ink">
          Privacy notice
        </Link>
        . We text you only about your account and your jobs.
      </p>

      <p className="flex items-start gap-2 rounded-lg border border-dashed border-line-strong/40 px-3 py-2.5 text-caption text-ink-muted">
        <MessageSquare aria-hidden="true" className="mt-0.5 size-3.5 shrink-0" strokeWidth={1.75} />
        <span>
          Demo build: the code is <strong className="font-semibold text-ink">123456</strong>. No SMS
          is sent and no email leaves your device.
        </span>
      </p>
    </StepFrame>
  );
}

/** Passkey support never changes during a visit, so there is nothing to subscribe to. */
const subscribeNever = () => () => {};

const choiceClass =
  "group flex min-h-[4.25rem] w-full items-center gap-3.5 rounded-lg border border-line-strong/40 bg-surface px-3.5 py-3 text-left transition-[border-color,box-shadow] duration-[var(--duration-base)] hover:border-line-strong hover:shadow-sm focus-visible:focus-ring focus-visible:outline-none";

const linkClass =
  "rounded-sm font-medium text-brand underline underline-offset-2 hover:text-teal-500 focus-visible:focus-ring focus-visible:outline-none";

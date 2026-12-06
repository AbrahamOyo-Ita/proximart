"use client";

import { Button, OTPInput, cn, useReducedMotion } from "@proximart/ui";
import { motion } from "motion/react";
import { useEffect, useMemo, useState } from "react";
import {
  asAuthError,
  resendCode,
  verifySignInCode,
  verifySignUpCode,
} from "@/features/auth/queries";
import { useAuthFlowStore } from "@/stores/auth-flow-store";
import { useAuthFlow } from "../auth-context";
import { StepFrame } from "../step-frame";

/**
 * Step 3: the six digits.
 *
 * One input, six boxes, one job. Paste fills everything, the sixth digit sends
 * itself, and a wrong code shakes exactly once — then stays red with a sentence
 * that says what to do.
 */
export function VerifyStep({ mode }: { mode: "sign-up" | "sign-in" }) {
  const challenge = useAuthFlowStore((state) => state.challenge);
  const setState = useAuthFlowStore((state) => state.set);
  const go = useAuthFlowStore((state) => state.go);
  const method = useAuthFlowStore((state) => state.method);
  const phone = useAuthFlowStore((state) => state.phone);
  const email = useAuthFlowStore((state) => state.email);
  const { authenticated } = useAuthFlow();
  const reduceMotion = useReducedMotion();

  const [code, setCode] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [shake, setShake] = useState(0);
  const [busy, setBusy] = useState(false);
  const [lockedUntil, setLockedUntil] = useState<number | null>(null);
  const [resendAt, setResendAt] = useState<number>(() =>
    challenge ? new Date(challenge.resend_available_at).getTime() : 0,
  );
  const [resending, setResending] = useState(false);
  const now = useNow();

  const secondsLeft = Math.max(0, Math.ceil((resendAt - now) / 1000));
  const locked = lockedUntil !== null && lockedUntil > now;

  const destination = useMemo(() => challenge?.destination ?? "", [challenge]);

  const submit = async (value: string) => {
    if (!challenge || busy || value.length !== 6 || locked) return;
    setBusy(true);
    setError(null);
    try {
      if (mode === "sign-up") {
        const { sign_up_token } = await verifySignUpCode(challenge.id, value);
        setState({ signUpToken: sign_up_token });
        go({ signUp: "about" });
        return;
      }
      const session = await verifySignInCode(challenge.id, value);
      authenticated(session, "sign-in");
    } catch (caught) {
      const authError = asAuthError(caught);
      setError(authError.message);
      setCode("");
      setShake((count) => count + 1);
      if (authError.code === "rate_limited") {
        setLockedUntil(Date.now() + (authError.retryAfterSeconds ?? 900) * 1000);
      }
    } finally {
      setBusy(false);
    }
  };

  const resend = async () => {
    if (!challenge || secondsLeft > 0) return;
    setResending(true);
    setError(null);
    try {
      const next = await resendCode(challenge.id);
      setState({ challenge: next });
      setResendAt(new Date(next.resend_available_at).getTime());
      setCode("");
    } catch (caught) {
      const authError = asAuthError(caught);
      setError(authError.message);
      if (authError.retryAfterSeconds) setResendAt(Date.now() + authError.retryAfterSeconds * 1000);
    } finally {
      setResending(false);
    }
  };

  if (!challenge) {
    return (
      <StepFrame
        title="That code expired"
        description="Ask for a new one and we will send it straight away."
        footer={
          <Button onClick={() => go({ signUp: "method", signIn: "method" })} fullWidth size="lg">
            Start again
          </Button>
        }
      >
        <p className="text-body-sm text-ink-muted">
          Codes last ten minutes. Nothing you typed has been lost.
        </p>
      </StepFrame>
    );
  }

  return (
    <StepFrame
      title="Enter your code"
      description={
        destination
          ? `We sent a 6-digit code to ${destination}. It expires in ten minutes.`
          : "We sent a 6-digit code. It expires in ten minutes."
      }
    >
      <motion.div
        key={shake}
        animate={reduceMotion || shake === 0 ? undefined : { x: [0, -7, 7, -5, 5, -2, 0] }}
        transition={{ duration: 0.42, ease: "easeInOut" }}
      >
        <OTPInput
          value={code}
          onChange={(next) => {
            setCode(next);
            if (error) setError(null);
          }}
          onComplete={(value) => void submit(value)}
          error={error}
          disabled={busy || locked}
          isLoading={busy}
          autoFocus
          groupLabel="Six-digit verification code"
        />
      </motion.div>

      {/* OTPInput owns the error message: it is a live region already linked to
          the boxes, so repeating it here would announce it twice. */}
      {error ? null : (
        <p className="text-caption text-ink-muted">
          Demo code: <strong className="font-semibold text-ink">123456</strong>
        </p>
      )}

      <div className="flex flex-wrap items-center justify-between gap-2">
        {secondsLeft > 0 ? (
          <p className="text-body-sm text-ink-muted" aria-live="off">
            Resend in {secondsLeft}s
          </p>
        ) : (
          <button
            type="button"
            onClick={() => void resend()}
            disabled={resending}
            className={cn(
              "inline-flex min-h-11 items-center rounded-sm px-1 text-body-sm font-medium text-brand",
              "hover:underline focus-visible:focus-ring focus-visible:outline-none disabled:opacity-60",
            )}
          >
            {resending ? "Sending a new code…" : "Send a new code"}
          </button>
        )}

        <button
          type="button"
          onClick={() => go({ signUp: method === "email" ? "email" : "phone", signIn: method === "email" ? "email" : "phone" })}
          className="inline-flex min-h-11 items-center rounded-sm px-1 text-body-sm font-medium text-ink-muted underline underline-offset-2 hover:text-ink focus-visible:focus-ring focus-visible:outline-none"
        >
          {method === "email" ? `Change email` : `Change number`}
        </button>
      </div>

      {locked ? (
        <Button
          variant="secondary"
          fullWidth
          onClick={() => go({ signUp: "method", signIn: "method" })}
        >
          Start again
        </Button>
      ) : (
        <Button
          size="lg"
          fullWidth
          onClick={() => void submit(code)}
          disabled={code.length !== 6 || busy}
          isLoading={busy}
          loadingText="Checking…"
        >
          Verify
        </Button>
      )}

      <p className="text-caption text-ink-muted">
        {method === "email"
          ? `Not your email? Go back and change it — ${email} is kept either way.`
          : `Not your number? Go back and change it — ${phone} is kept either way.`}
      </p>
    </StepFrame>
  );
}

/** A clock that ticks once a second, so deadlines can be derived, not stored. */
function useNow(intervalMs = 1000): number {
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    const interval = window.setInterval(() => setNow(Date.now()), intervalMs);
    return () => window.clearInterval(interval);
  }, [intervalMs]);

  return now;
}

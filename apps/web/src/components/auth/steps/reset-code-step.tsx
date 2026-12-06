"use client";

import { Button, OTPInput } from "@proximart/ui";
import { useEffect, useState } from "react";
import { asAuthError, resendCode, verifyResetCode } from "@/features/auth/queries";
import { useAuthFlowStore } from "@/stores/auth-flow-store";
import { StepFrame } from "../step-frame";

/** Forgot password, step 2: the six digits we just emailed. */
export function ResetCodeStep() {
  const challenge = useAuthFlowStore((state) => state.challenge);
  const setState = useAuthFlowStore((state) => state.set);
  const go = useAuthFlowStore((state) => state.go);

  const [code, setCode] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [now, setNow] = useState(() => Date.now());
  const [resendAt, setResendAt] = useState<number>(() =>
    challenge ? new Date(challenge.resend_available_at).getTime() : 0,
  );

  useEffect(() => {
    const interval = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(interval);
  }, []);

  const secondsLeft = Math.max(0, Math.ceil((resendAt - now) / 1000));

  const submit = async (value: string) => {
    if (!challenge || busy || value.length !== 6) return;
    setBusy(true);
    setError(null);
    try {
      await verifyResetCode(challenge.id, value);
      setState({ resetCode: value });
      go({ signIn: "reset-password" });
    } catch (caught) {
      setError(asAuthError(caught).message);
      setCode("");
    } finally {
      setBusy(false);
    }
  };

  const resend = async () => {
    if (!challenge || secondsLeft > 0) return;
    setError(null);
    try {
      const next = await resendCode(challenge.id);
      setState({ challenge: next });
      setResendAt(new Date(next.resend_available_at).getTime());
      setCode("");
    } catch (caught) {
      setError(asAuthError(caught).message);
    }
  };

  return (
    <StepFrame
      title="Enter the code"
      description={
        challenge?.destination
          ? `We emailed a 6-digit code to ${challenge.destination}.`
          : "We emailed you a 6-digit code."
      }
    >
      <OTPInput
        value={code}
        onChange={(next) => {
          setCode(next);
          if (error) setError(null);
        }}
        onComplete={(value) => void submit(value)}
        error={error}
        disabled={busy}
        isLoading={busy}
        autoFocus
        groupLabel="Six-digit reset code"
      />

      <div className="flex flex-wrap items-center justify-between gap-2">
        {secondsLeft > 0 ? (
          <p className="text-body-sm text-ink-muted">Resend in {secondsLeft}s</p>
        ) : (
          <button
            type="button"
            onClick={() => void resend()}
            className="inline-flex min-h-11 items-center rounded-sm px-1 text-body-sm font-medium text-brand hover:underline focus-visible:focus-ring focus-visible:outline-none"
          >
            Send a new code
          </button>
        )}
        <button
          type="button"
          onClick={() => go({ signIn: "reset-email" })}
          className="inline-flex min-h-11 items-center rounded-sm px-1 text-body-sm font-medium text-ink-muted underline underline-offset-2 hover:text-ink focus-visible:focus-ring focus-visible:outline-none"
        >
          Change email
        </button>
      </div>

      <Button
        size="lg"
        fullWidth
        onClick={() => void submit(code)}
        disabled={code.length !== 6 || busy}
        isLoading={busy}
        loadingText="Checking…"
      >
        Continue
      </Button>

      <p className="text-caption text-ink-muted">Demo code: 123456</p>
    </StepFrame>
  );
}

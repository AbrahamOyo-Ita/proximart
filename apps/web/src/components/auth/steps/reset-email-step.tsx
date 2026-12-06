"use client";

import { Button, Input } from "@proximart/ui";
import { useState } from "react";
import { asAuthError, requestPasswordReset } from "@/features/auth/queries";
import { useAuthFlowStore } from "@/stores/auth-flow-store";
import { StepFrame } from "../step-frame";

/** Forgot password, step 1: which address should the code go to? */
export function ResetEmailStep() {
  const resetEmail = useAuthFlowStore((state) => state.resetEmail);
  const setState = useAuthFlowStore((state) => state.set);
  const go = useAuthFlowStore((state) => state.go);

  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const submit = async () => {
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(resetEmail.trim())) {
      setError("Enter the email on your account — for example ada@example.com.");
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const challenge = await requestPasswordReset(resetEmail.trim().toLowerCase());
      setState({ challenge });
      go({ signIn: "reset-code" });
    } catch (caught) {
      setError(asAuthError(caught).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <StepFrame
      title="Reset your password"
      description="We will email you a 6-digit code. Enter it, choose a new password, and you are back in."
    >
      <form
        noValidate
        onSubmit={(event) => {
          event.preventDefault();
          void submit();
        }}
        className="flex flex-col gap-4"
      >
        <Input
          label="Email"
          type="email"
          inputMode="email"
          autoComplete="email"
          placeholder="you@example.com"
          value={resetEmail}
          onChange={(event) => {
            setState({ resetEmail: event.target.value });
            setError(null);
          }}
          error={error}
          autoFocus
          disabled={busy}
        />
        <Button type="submit" size="lg" fullWidth isLoading={busy} loadingText="Sending code…">
          Send code
        </Button>
      </form>
      <p className="text-caption text-ink-muted">
        No email after a minute? Check the spam folder, then ask for another code.
      </p>
    </StepFrame>
  );
}

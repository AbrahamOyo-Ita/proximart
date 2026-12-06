"use client";

import { Button, Input, PasswordInput } from "@proximart/ui";
import { useState } from "react";
import { asAuthError, startEmailSignUp } from "@/features/auth/queries";
import { useAuthFlowStore } from "@/stores/auth-flow-store";
import { PasswordChecklist, isPasswordReady } from "../password-checklist";
import { StepError, StepFrame } from "../step-frame";

function emailProblem(value: string): string | null {
  const clean = value.trim();
  if (!clean) return "Enter your email address.";
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(clean)) {
    return "That does not look like an email. Check for a missing @ or a typo.";
  }
  return null;
}

function passwordProblem(value: string): string | null {
  if (isPasswordReady(value)) return null;
  if (value.length < 8) return "Use at least 8 characters.";
  if (!/\d/.test(value)) return "Add a number.";
  return "Add a letter.";
}

/** Step 2b: email and a password worth keeping. */
export function EmailStep() {
  const email = useAuthFlowStore((state) => state.email);
  const password = useAuthFlowStore((state) => state.password);
  const setState = useAuthFlowStore((state) => state.set);
  const go = useAuthFlowStore((state) => state.go);
  const setMethod = useAuthFlowStore((state) => state.go);

  const [errors, setErrors] = useState<{ email?: string; password?: string }>({});
  const [serverError, setServerError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const submit = async () => {
    const emailIssue = emailProblem(email);
    const passwordIssue = passwordProblem(password);
    setErrors({
      email: emailIssue ?? undefined,
      password: passwordIssue ?? undefined,
    });
    setServerError(null);
    if (emailIssue || passwordIssue) return;

    setBusy(true);
    try {
      const challenge = await startEmailSignUp(email.trim().toLowerCase(), password);
      setMethod({ method: "email" });
      setState({ challenge });
      go({ signUp: "verify" });
    } catch (caught) {
      setServerError(asAuthError(caught).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <StepFrame
      title="Your email and a password"
      description="The email gets your receipts. The password is yours alone — we will never ask for it in a message."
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
          value={email}
          onChange={(event) => {
            setState({ email: event.target.value });
            setServerError(null);
          }}
          error={errors.email ?? null}
          autoFocus
          disabled={busy}
        />

        <div className="flex flex-col gap-1.5">
          <PasswordInput
            label="Password"
            autoComplete="new-password"
            placeholder="At least 8 characters"
            value={password}
            onChange={(event) => setState({ password: event.target.value })}
            error={errors.password ?? null}
            aria-describedby="password-rules"
            disabled={busy}
          />
          <PasswordChecklist id="password-rules" value={password} />
        </div>

        <StepError message={serverError} />

        <Button type="submit" size="lg" fullWidth isLoading={busy} loadingText="Sending code…">
          Continue
        </Button>
      </form>

      <p className="text-caption text-ink-muted">
        We will send a 6-digit code to confirm the address.
      </p>
    </StepFrame>
  );
}

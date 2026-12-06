"use client";

import { Button, PasswordInput } from "@proximart/ui";
import { useState } from "react";
import { asAuthError, resetPassword } from "@/features/auth/queries";
import { useAuthFlowStore } from "@/stores/auth-flow-store";
import { useAuthFlow } from "../auth-context";
import { PasswordChecklist, isPasswordReady } from "../password-checklist";
import { StepError, StepFrame } from "../step-frame";

/** Forgot password, step 3: a new password, then straight in. */
export function ResetPasswordStep() {
  const challenge = useAuthFlowStore((state) => state.challenge);
  const resetCode = useAuthFlowStore((state) => state.resetCode);
  const password = useAuthFlowStore((state) => state.password);
  const setState = useAuthFlowStore((state) => state.set);
  const go = useAuthFlowStore((state) => state.go);
  const { authenticated } = useAuthFlow();

  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const submit = async () => {
    if (!challenge) {
      setError("That reset link expired. Ask for a new code — it takes a second.");
      return;
    }
    if (!isPasswordReady(password)) {
      setError("Use at least 8 characters with a number and a letter.");
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const session = await resetPassword(challenge.id, resetCode, password);
      authenticated(session, "sign-in");
    } catch (caught) {
      setError(asAuthError(caught).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <StepFrame
      title="Choose a new password"
      description="Eight characters, a number and a letter. Something you have not used on another site."
    >
      <form
        noValidate
        onSubmit={(event) => {
          event.preventDefault();
          void submit();
        }}
        className="flex flex-col gap-4"
      >
        <div className="flex flex-col gap-1.5">
          <PasswordInput
            label="New password"
            autoComplete="new-password"
            placeholder="At least 8 characters"
            value={password}
            onChange={(event) => {
              setState({ password: event.target.value });
              setError(null);
            }}
            aria-describedby="new-password-rules"
            autoFocus
            disabled={busy}
          />
          <PasswordChecklist id="new-password-rules" value={password} />
        </div>
        <StepError message={error} />
        <Button type="submit" size="lg" fullWidth isLoading={busy} loadingText="Saving…">
          Save and sign in
        </Button>
      </form>
      <button
        type="button"
        onClick={() => go({ signIn: "reset-code" })}
        className="self-start rounded-sm text-body-sm font-medium text-ink-muted underline underline-offset-2 hover:text-ink focus-visible:focus-ring focus-visible:outline-none"
      >
        Back to the code
      </button>
    </StepFrame>
  );
}

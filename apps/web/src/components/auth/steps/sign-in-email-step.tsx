"use client";

import { Button, Input, PasswordInput } from "@proximart/ui";
import { useState } from "react";
import { asAuthError, signInWithPassword } from "@/features/auth/queries";
import { useAuthFlowStore } from "@/stores/auth-flow-store";
import { useAuthFlow } from "../auth-context";
import { StepError, StepFrame } from "../step-frame";

/** Sign in with the email and password you already chose. */
export function SignInEmailStep() {
  const email = useAuthFlowStore((state) => state.email);
  const password = useAuthFlowStore((state) => state.password);
  const setState = useAuthFlowStore((state) => state.set);
  const go = useAuthFlowStore((state) => state.go);
  const { authenticated } = useAuthFlow();

  const [errors, setErrors] = useState<{ email?: string; password?: string }>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const submit = async () => {
    const missingEmail = !email.trim() ? "Enter the email on your account." : undefined;
    const missingPassword = !password ? "Enter your password." : undefined;
    setErrors({ email: missingEmail, password: missingPassword });
    setFormError(null);
    if (missingEmail || missingPassword) return;

    setBusy(true);
    try {
      const session = await signInWithPassword(email.trim().toLowerCase(), password);
      authenticated(session, "sign-in");
    } catch (caught) {
      setFormError(asAuthError(caught).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <StepFrame title="Sign in with email" description="The address you used when you created the account.">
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
            setFormError(null);
          }}
          error={errors.email ?? null}
          autoFocus
          disabled={busy}
        />
        <div className="flex flex-col gap-1.5">
          <PasswordInput
            label="Password"
            autoComplete="current-password"
            value={password}
            onChange={(event) => setState({ password: event.target.value })}
            error={errors.password ?? null}
            disabled={busy}
          />
          <button
            type="button"
            onClick={() => {
              setState({ resetEmail: email });
              go({ signIn: "reset-email" });
            }}
            className="self-end rounded-sm text-body-sm font-medium text-brand underline underline-offset-2 hover:text-teal-500 focus-visible:focus-ring focus-visible:outline-none"
          >
            Forgot password?
          </button>
        </div>

        <StepError message={formError} />

        <Button type="submit" size="lg" fullWidth isLoading={busy} loadingText="Signing you in…">
          Sign in
        </Button>
      </form>
    </StepFrame>
  );
}

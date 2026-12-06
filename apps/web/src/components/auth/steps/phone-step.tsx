"use client";

import { Button, PhoneInput } from "@proximart/ui";
import { useState } from "react";
import { asAuthError, startPhoneSignIn, startPhoneSignUp } from "@/features/auth/queries";
import { validateNigerianPhone } from "@/features/auth/phone";
import { useAuthFlowStore } from "@/stores/auth-flow-store";
import { StepError, StepFrame } from "../step-frame";

/**
 * Step 2a: the number.
 *
 * Validation happens on submit and then live as you fix it — nobody wants to be
 * told "invalid" while they are still typing the fourth digit.
 */
export function PhoneStep({ mode }: { mode: "sign-up" | "sign-in" }) {
  const phone = useAuthFlowStore((state) => state.phone);
  const setState = useAuthFlowStore((state) => state.set);
  const go = useAuthFlowStore((state) => state.go);

  const [touched, setTouched] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const check = validateNigerianPhone(phone);
  const fieldError = touched && !check.ok ? check.error : null;

  const submit = async () => {
    setTouched(true);
    setServerError(null);
    if (!check.ok) {
      setServerError(check.error ?? "That number looks short. Eleven digits, like 0803 123 4567.");
      return;
    }

    setBusy(true);
    try {
      const challenge =
        mode === "sign-up" ? await startPhoneSignUp(check.value) : await startPhoneSignIn(check.value);
      setState({ challenge, phone: check.value });
      go({ signUp: "verify", signIn: "verify" });
    } catch (caught) {
      const error = asAuthError(caught);
      setServerError(
        error.code === "account_not_found"
          ? "We have not seen that number before. Create an account in under a minute — your number is kept."
          : error.message,
      );
    } finally {
      setBusy(false);
    }
  };

  return (
    <StepFrame
      title={mode === "sign-up" ? "What is your phone number?" : "Which number is on your account?"}
      description="We use it to send your code and to reach you about jobs. We never sell it."
    >
      <form
        noValidate
        onSubmit={(event) => {
          event.preventDefault();
          void submit();
        }}
        className="flex flex-col gap-3"
      >
        <PhoneInput
          label="Phone number"
          value={phone}
          onChange={(next) => {
            setState({ phone: next });
            setServerError(null);
            if (touched) setTouched(true);
          }}
          onBlur={() => setTouched(true)}
          error={fieldError ?? serverError}
          hint="Nigerian mobile, for example 0803 123 4567."
          autoFocus
          autoComplete="tel-national"
          disabled={busy}
        />

        <Button type="submit" size="lg" fullWidth isLoading={busy} loadingText="Sending code…">
          Send code
        </Button>
      </form>

      <p className="text-caption text-ink-muted">We will send a 6-digit code by SMS.</p>

      {mode === "sign-in" && serverError ? (
        <button
          type="button"
          onClick={() => go({ signUp: "about", signIn: "method", mode: "sign-up", method: "phone" })}
          className="self-start rounded-sm text-body-sm font-medium text-brand underline underline-offset-2 hover:text-teal-500 focus-visible:focus-ring focus-visible:outline-none"
        >
          Create an account with this number
        </button>
      ) : null}

      <StepError message={null} />
    </StepFrame>
  );
}

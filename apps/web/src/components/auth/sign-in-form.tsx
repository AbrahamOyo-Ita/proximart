"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Button, Card, OTPInput, PhoneInput } from "@proximart/ui";
import { ArrowLeft, ShieldCheck } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { z } from "zod";
import { useSessionStore } from "@/stores/session-store";

const phoneStepSchema = z.object({
  phone: z.string().regex(/^0[789][01]\d{8}$/, "Enter a valid Nigerian number, e.g. 0803 123 4567"),
});
type PhoneStep = z.infer<typeof phoneStepSchema>;

/**
 * Two-step phone sign-in. The OTP step is real UI wired to the fake session
 * store: any six digits work, and the screen says so rather than pretending an
 * SMS was sent. When Supabase Auth lands, this becomes signInWithOtp + verifyOtp.
 */
export function SignInForm() {
  const router = useRouter();
  const signInAs = useSessionStore((state) => state.signInAs);
  const [step, setStep] = useState<"phone" | "code">("phone");
  const [phone, setPhone] = useState("");
  const [code, setCode] = useState("");
  const [codeError, setCodeError] = useState<string | null>(null);
  const [isVerifying, setIsVerifying] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState(45);

  const form = useForm<PhoneStep>({
    resolver: zodResolver(phoneStepSchema),
    defaultValues: { phone: "" },
    mode: "onSubmit",
  });

  const phoneValue = useWatch({ control: form.control, name: "phone" });

  useEffect(() => {
    if (step !== "code") return;
    const timer = window.setInterval(() => {
      setSecondsLeft((current) => (current > 0 ? current - 1 : 0));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [step]);

  const onSendCode = form.handleSubmit((values) => {
    setPhone(values.phone);
    setCode("");
    setSecondsLeft(45);
    setStep("code");
  });

  const verify = () => {
    if (code.length !== 6) {
      setCodeError("Enter all six digits");
      return;
    }
    setCodeError(null);
    setIsVerifying(true);
    // Simulated round trip; the session store is the only thing that changes.
    window.setTimeout(() => {
      signInAs("customer");
      setIsVerifying(false);
      router.push("/home");
    }, 700);
  };

  if (step === "phone") {
    return (
      <Card className="p-6" padded={false}>
        <form onSubmit={onSendCode} className="flex flex-col gap-5 p-6" noValidate>
          <div className="flex flex-col gap-1.5">
            <span className="flex size-11 items-center justify-center rounded-full bg-teal-50 text-brand">
              <ShieldCheck aria-hidden="true" className="size-5" strokeWidth={1.75} />
            </span>
            <h1 className="mt-2 text-h3 font-semibold text-ink">Sign in</h1>
            <p className="text-body-sm text-ink-muted">
              We send a six-digit code to your phone. No password to forget, and nobody else can
              open your bookings.
            </p>
          </div>

          <PhoneInput
            label="Phone number"
            value={phoneValue}
            onChange={(value) => form.setValue("phone", value, { shouldValidate: true })}
            error={form.formState.errors.phone?.message ?? null}
            hint="Nigerian numbers only. We never share this with sellers."
            autoFocus
          />

          <Button type="submit" size="lg" fullWidth>
            Send code
          </Button>

          <p className="text-center text-caption text-ink-muted">
            This preview build signs you into a simulated account — no SMS is sent.
          </p>
        </form>
      </Card>
    );
  }

  return (
    <Card className="p-6" padded={false}>
      <div className="flex flex-col gap-5 p-6">
        <div className="flex flex-col gap-1.5">
          <button
            type="button"
            onClick={() => setStep("phone")}
            className="-ml-2 inline-flex h-11 w-fit items-center gap-1.5 rounded-sm px-2 text-body-sm font-medium text-ink-muted hover:text-ink focus-visible:focus-ring focus-visible:outline-none"
          >
            <ArrowLeft aria-hidden="true" className="size-4" strokeWidth={1.75} />
            Change number
          </button>
          <h1 className="text-h3 font-semibold text-ink">Enter your code</h1>
          <p className="text-body-sm text-ink-muted">
            Sent to <span className="font-medium text-ink">{phone}</span>
            {secondsLeft > 0 ? ` · resend in ${secondsLeft}s` : ""}
          </p>
        </div>

        <OTPInput
          label="Six-digit code"
          value={code}
          onChange={(value) => {
            setCode(value);
            if (codeError) setCodeError(null);
          }}
          onComplete={verify}
          error={codeError}
          isLoading={isVerifying}
          autoFocus
        />

        <Button
          onClick={verify}
          size="lg"
          fullWidth
          isLoading={isVerifying}
          loadingText="Signing in…"
        >
          Verify and continue
        </Button>

        <div className="rounded-md bg-surface-muted p-3 text-caption text-ink-muted">
          Preview build: any six digits sign you in as the demo customer. The code box is the same
          component the production OTP screen will use.
        </div>

        {secondsLeft === 0 ? (
          <button
            type="button"
            onClick={() => setSecondsLeft(45)}
            className="inline-flex h-11 items-center justify-center rounded-sm text-body-sm font-medium text-brand hover:bg-teal-50"
          >
            Resend code
          </button>
        ) : null}
      </div>
    </Card>
  );
}

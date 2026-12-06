"use client";

import {
  Button,
  Divider,
  PhoneInput,
  Sheet,
  SheetContent,
  cn,
  toast,
} from "@proximart/ui";
import { ShieldCheck, Sparkles } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useSessionStore } from "@/stores/session-store";
import { INTENT_PHRASE, useAuthIntentStore } from "@/stores/auth-intent-store";
import { dropQueuedAction, takeQueuedAction } from "@/hooks/use-require-auth";

/**
 * AuthSheet — the gate every protected action passes through.
 *
 * This is a polished stub: accounts are simulated in the browser (no SMS, no
 * server), and it says so plainly. The seams are real — intent headline,
 * pending action, explicit sign-in route — so the Supabase implementation can
 * replace the two `finish()` calls without touching any caller.
 */
export function AuthSheet() {
  const router = useRouter();
  const open = useAuthIntentStore((state) => state.open);
  const intent = useAuthIntentStore((state) => state.intent);
  const pending = useAuthIntentStore((state) => state.pending);
  const closeSheet = useAuthIntentStore((state) => state.closeSheet);
  const setPending = useAuthIntentStore((state) => state.setPending);
  const signInAs = useSessionStore((state) => state.signInAs);

  const [phone, setPhone] = useState("");
  const [phoneError, setPhoneError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const headline = intent
    ? `Sign in to ${INTENT_PHRASE[intent.type]} ${intent.target}`
    : "Sign in to Proximart";

  const finish = () => {
    setBusy(true);
    // Simulated round trip. The session store is the only thing that changes.
    window.setTimeout(() => {
      setBusy(false);
      signInAs("customer");
      closeSheet();
      const action = takeQueuedAction();
      const resume = pending;
      setPending(null);

      if (action) {
        action();
        toast.success("You're in", { description: "That action is done and saved to your account." });
      } else if (resume?.next) {
        router.push(resume.next);
      } else {
        toast.success("You're in", { description: "You can pick up exactly where you left off." });
      }
    }, 550);
  };

  const submitPhone = () => {
    const digits = phone.replace(/\D/g, "");
    if (digits.length !== 11) {
      setPhoneError("Enter an 11-digit Nigerian number, e.g. 0803 123 4567");
      return;
    }
    setPhoneError(null);
    finish();
  };

  const handleOpenChange = (next: boolean) => {
    if (!next) {
      dropQueuedAction();
      closeSheet();
    }
  };

  return (
    <Sheet open={open} onOpenChange={handleOpenChange}>
      <SheetContent
        title={headline}
        description="One account for bookings, shopping, rentals and bills in Calabar and Uyo."
        className="sm:mx-auto sm:max-w-[440px] sm:rounded-t-xl"
      >
        <div className="flex flex-col gap-4 pb-6">
          <div className="flex items-start gap-3 rounded-md bg-beige p-3">
            <Sparkles
              aria-hidden="true"
              className="mt-0.5 size-4 shrink-0 text-brand"
              strokeWidth={1.75}
            />
            <p className="text-caption text-ink">
              Preview build: accounts are simulated in this browser. No SMS is sent and nothing is
              charged. The intent you arrived with is kept and completed when you continue.
            </p>
          </div>

          <PhoneInput
            label="Phone number"
            value={phone}
            onChange={(next) => {
              setPhone(next);
              if (phoneError) setPhoneError(null);
            }}
            error={phoneError}
            hint="We send a six-digit code. No password to remember."
            autoFocus
          />

          <Button size="lg" fullWidth isLoading={busy} loadingText="Signing you in…" onClick={submitPhone}>
            Continue
          </Button>

          <Divider label="or" />

          <Button
            variant="outline"
            size="lg"
            fullWidth
            onClick={finish}
            isLoading={busy}
            leftIcon={<ShieldCheck strokeWidth={1.75} />}
          >
            Continue as the demo customer
          </Button>

          <div className="flex flex-col gap-1 text-center">
            <p className="text-body-sm text-ink-muted">
              New here?{" "}
              <Link
                href="/sign-up"
                className="rounded-sm font-medium text-brand hover:underline focus-visible:focus-ring focus-visible:outline-none"
              >
                Create an account
              </Link>
            </p>
            <p className="text-caption text-ink-muted">
              Prefer the full flow?{" "}
              <Link
                href="/sign-in"
                className="rounded-sm font-medium text-brand hover:underline focus-visible:focus-ring focus-visible:outline-none"
              >
                Sign in with a code
              </Link>
            </p>
          </div>
        </div>
      </SheetContent>
    </Sheet>
  );
}

/** Small helper so callers can render a count-aware label without importing the map. */
export function intentLabel(type: keyof typeof INTENT_PHRASE): string {
  return INTENT_PHRASE[type];
}

export const authSheetSurface = cn("bg-surface");

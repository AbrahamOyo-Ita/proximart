"use client";

import { Button, Card } from "@proximart/ui";
import { ShieldCheck, Sparkles } from "lucide-react";
import Link from "next/link";
import { useSessionStore } from "@/stores/session-store";

/**
 * Shown on signed-in routes when there is no session. It is a real gate, not a
 * redirect loop: it explains why, offers the real sign-in route, and — because
 * this build has simulated accounts — a clearly labelled demo entry point.
 */
export function AuthGate() {
  const signInAs = useSessionStore((state) => state.signInAs);

  return (
    <div className="pm-container flex min-h-[70dvh] items-center justify-center py-10">
      <Card className="w-full max-w-md p-6" padded={false}>
        <div className="flex flex-col items-start gap-4 p-6">
          <span className="flex size-12 items-center justify-center rounded-full bg-teal-50 text-brand">
            <ShieldCheck aria-hidden="true" className="size-6" strokeWidth={1.75} />
          </span>
          <div className="flex flex-col gap-1.5">
            <h1 className="text-h3 font-semibold text-ink">Sign in to continue</h1>
            <p className="text-body-sm text-ink-muted">
              Bookings, orders, saved items and your Integrity Score live in your account. Proximart
              never shows another person&apos;s transactions on a shared phone.
            </p>
          </div>

          <div className="flex w-full flex-col gap-2">
            <Button fullWidth size="lg" onClick={() => signInAs("customer")}>
              Continue as demo customer
            </Button>
            <Link
              href="/sign-in"
              className="flex h-12 items-center justify-center rounded-md border border-line-strong bg-surface text-body font-medium text-ink hover:bg-surface-muted focus-visible:focus-ring focus-visible:outline-none"
            >
              Sign in with phone number
            </Link>
            <Link
              href="/sign-up"
              className="flex h-11 items-center justify-center rounded-md text-body-sm font-medium text-brand hover:bg-teal-50 focus-visible:focus-ring focus-visible:outline-none"
            >
              Create an account
            </Link>
          </div>

          <p className="flex items-start gap-2 rounded-md bg-surface-muted p-3 text-caption text-ink-muted">
            <Sparkles
              aria-hidden="true"
              className="mt-0.5 size-3.5 shrink-0 text-brand"
              strokeWidth={1.75}
            />
            Accounts in this build are simulated: nothing is sent to a server and no SMS is charged.
            The sign-in screens are wired to the session contract the backend will implement.
          </p>
        </div>
      </Card>
    </div>
  );
}

"use client";

import { Button } from "@proximart/ui";
import { ArrowRight, Store } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { useAuthFlowStore } from "@/stores/auth-flow-store";
import { useAuthFlow } from "../auth-context";
import { StepFrame } from "../step-frame";

/**
 * The success moment.
 *
 * No confetti, no fireworks — a calm illustration, your own name, and then the
 * thing you were doing happens. Sellers get one card about finishing setup, but
 * it never blocks the way back.
 */
export function SuccessStep() {
  const firstName = useAuthFlowStore((state) => state.firstName);
  const uses = useAuthFlowStore((state) => state.uses);
  const storeHref = useAuthFlowStore((state) => state.storeHref);
  const { continueAfterSuccess, surface } = useAuthFlow();
  const [ready, setReady] = useState(false);

  // The pause is on purpose: the message is read before the page changes.
  useEffect(() => {
    const timer = window.setTimeout(() => setReady(true), 1600);
    return () => window.clearTimeout(timer);
  }, []);

  return (
    <StepFrame
      title={firstName ? `You are in, ${firstName}.` : "You are in."}
      description={
        surface === "sheet"
          ? "Taking you back to what you were doing…"
          : "Your account is ready. Here is where to go next."
      }
    >
      <div className="flex justify-center py-1">
        <SuccessIllustration />
      </div>

      {uses.length > 1 ? (
        <p className="text-body-sm text-ink-muted">
          Your home screen now puts {uses.length === 2 ? "two things" : `${uses.length} things`} first.
          Change that any time in Account → Profile.
        </p>
      ) : null}

      {storeHref ? (
        <div className="flex items-start gap-3 rounded-md border border-line bg-surface-muted p-3">
          <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-surface text-brand">
            <Store aria-hidden="true" className="size-4.5" strokeWidth={1.75} />
          </span>
          <div className="flex min-w-0 flex-col gap-1">
            <p className="text-body-sm font-semibold text-ink">Finish setting up your store</p>
            <p className="text-caption text-ink-muted">
              Ten minutes, saved as you go. You can do it after the thing you came here for.
            </p>
            <Link
              href={storeHref}
              className="inline-flex items-center gap-1 text-body-sm font-medium text-brand underline underline-offset-2 hover:text-teal-500"
            >
              Finish setting it up
              <ArrowRight aria-hidden="true" className="size-3.5" />
            </Link>
          </div>
        </div>
      ) : null}

      <Button
        size="lg"
        fullWidth
        onClick={continueAfterSuccess}
        disabled={!ready && surface === "sheet"}
        aria-live="polite"
      >
        {surface === "sheet" ? "Continue" : "Go to my home screen"}
      </Button>
    </StepFrame>
  );
}

function SuccessIllustration() {
  return (
    <svg viewBox="0 0 160 120" role="img" aria-label="Account created" className="h-28 w-auto">
      <circle cx="80" cy="60" r="46" className="fill-teal-50" />
      <circle cx="80" cy="60" r="34" fill="none" className="stroke-teal-100" strokeWidth="2" />
      <circle cx="80" cy="60" r="24" className="fill-brand" />
      <path
        d="M69 60.5l8 8 15-16"
        fill="none"
        stroke="currentColor"
        className="text-white"
        strokeWidth="3.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path d="M30 96c10-5 22-7 34-6" fill="none" className="stroke-line-strong" strokeWidth="2" strokeLinecap="round" />
      <path d="M130 26c-6-4-13-5-20-4" fill="none" className="stroke-line-strong" strokeWidth="2" strokeLinecap="round" />
      <circle cx="133" cy="88" r="3" className="fill-lime-500" />
      <circle cx="24" cy="34" r="2.5" className="fill-orange-500" />
    </svg>
  );
}

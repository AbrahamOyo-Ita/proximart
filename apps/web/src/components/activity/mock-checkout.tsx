"use client";

import { Badge, Button, Card, Divider, Sheet, SheetContent, cn } from "@proximart/ui";
import { CheckCircle2, CreditCard, Lock, Loader2 } from "lucide-react";
import { useState } from "react";
import type { CostBreakdown } from "@proximart/shared";
import { PriceLines } from "@/components/detail/price-lines";

type Phase = "review" | "processing" | "success" | "failed";

/**
 * The test checkout.
 *
 * Paystack is not wired to this build, so the sheet says so in the title, on the
 * button and in the body — three places, because a mock that looks real is a
 * lie about money. Nothing is "successful" until the data layer confirms it: the
 * caller's promise must resolve first, and a rejection lands on `failed`.
 */
export function MockCheckout({
  open,
  onOpenChange,
  title,
  subtitle,
  breakdown,
  onPay,
  onSuccess,
  successTitle = "Payment held by Proximart",
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  subtitle?: string;
  breakdown: CostBreakdown;
  onPay: () => Promise<void>;
  onSuccess?: () => void;
  successTitle?: string;
}) {
  const [phase, setPhase] = useState<Phase>("review");
  const [message, setMessage] = useState<string | null>(null);

  const pay = async () => {
    setPhase("processing");
    setMessage(null);
    try {
      await onPay();
      setPhase("success");
      onSuccess?.();
    } catch {
      setPhase("failed");
      setMessage("The test payment did not go through. Nothing left your account.");
    }
  };

  return (
    <Sheet
      open={open}
      onOpenChange={(next) => {
        if (phase === "processing") return;
        if (!next) {
          setPhase("review");
          setMessage(null);
        }
        onOpenChange(next);
      }}
    >
      <SheetContent
        side="bottom"
        title={`Test payment — ${title}`}
        description="This is a mock Paystack checkout. No real money moves."
        className="max-h-[90svh] overflow-y-auto"
      >
        <div className="flex flex-col gap-3">
          {phase === "review" ? (
            <>
              {subtitle ? <p className="text-body-sm text-ink-muted">{subtitle}</p> : null}
              <Card className="flex flex-col gap-2 p-3">
                <PriceLines breakdown={breakdown} />
              </Card>
              <div className="flex items-center gap-2 rounded-md border border-line bg-surface-muted px-3 py-2">
                <CreditCard aria-hidden="true" className="size-4 text-ink-muted" />
                <span className="text-body-sm text-ink">Test card •••• 4081</span>
                <Badge tone="info" size="sm" className="ml-auto">
                  Test mode
                </Badge>
              </div>
              <Button onClick={() => void pay()}>
                <Lock aria-hidden="true" className="size-4" />
                Pay ₦{Math.round(breakdown.total_kobo / 100).toLocaleString("en-NG")} (test)
              </Button>
              <p className="text-caption text-ink-muted">
                In production this opens Paystack. Proximart holds the money until the work is
                confirmed, so a dispute never needs a chargeback.
              </p>
            </>
          ) : null}

          {phase === "processing" ? (
            <div className="flex flex-col items-center gap-3 py-8 text-center">
              <Loader2 aria-hidden="true" className="size-6 animate-spin text-brand" />
              <p className="text-body font-semibold text-ink">Talking to Paystack…</p>
              <p className="max-w-xs text-body-sm text-ink-muted">
                Do not close this sheet. If it takes more than a minute we will tell you what happened
                rather than guess.
              </p>
            </div>
          ) : null}

          {phase === "success" ? (
            <div className="flex flex-col items-center gap-3 py-6 text-center">
              <CheckCircle2 aria-hidden="true" className="size-8 text-success" />
              <p className="text-h3 font-semibold text-ink">{successTitle}</p>
              <p className="max-w-sm text-body-sm text-ink-muted">
                The professional has been told. You can follow everything from your activity page, and
                the money is released only when you confirm the work.
              </p>
              <Badge tone="success" size="sm">
                Confirmed by the data layer
              </Badge>
              <Button onClick={() => onOpenChange(false)}>Done</Button>
            </div>
          ) : null}

          {phase === "failed" ? (
            <div className="flex flex-col items-center gap-3 py-6 text-center">
              <p className="text-h3 font-semibold text-ink">That did not go through</p>
              <p className="max-w-sm text-body-sm text-ink-muted">{message}</p>
              <div className="flex gap-2">
                <Button onClick={() => void pay()}>Try again</Button>
                <Button variant="ghost" onClick={() => setPhase("review")}>
                  Back to the quote
                </Button>
              </div>
            </div>
          ) : null}

          <Divider className={cn(phase === "review" ? "" : "hidden")} />
        </div>
      </SheetContent>
    </Sheet>
  );
}

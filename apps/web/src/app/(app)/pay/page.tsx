import type { Metadata } from "next";
import { Suspense } from "react";
import { PayConsole } from "@/components/pay/pay-console";

export const metadata: Metadata = {
  title: "Proximart Pay — airtime, data, light and TV",
  description:
    "Buy airtime, data, electricity tokens and cable TV on Proximart, with a receipt and token for every purchase.",
};

export default function PayPage() {
  return (
    <div className="mx-auto w-full max-w-2xl px-4 py-5 sm:px-6">
      <header className="mb-4 flex flex-col gap-1">
        <h1 className="text-h2 font-semibold text-ink">Proximart Pay</h1>
        <p className="text-body-sm text-ink-muted">
          Airtime, data, light and TV. The fee is shown before you pay, and every purchase leaves a
          receipt you can share.
        </p>
      </header>
      {/* PayConsole reads ?category= and ?network=, so it needs a Suspense boundary. */}
      <Suspense>
        <PayConsole />
      </Suspense>
    </div>
  );
}

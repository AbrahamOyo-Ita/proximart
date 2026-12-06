"use client";

import { Badge, SegmentedControl, Skeleton, cn } from "@proximart/ui";
import { formatNaira } from "@proximart/shared";
import { ArrowRight, Phone, Smartphone, Tv, Zap, type LucideIcon } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import type { BillCategory, BillNetwork } from "@proximart/shared";
import { useBillProducts } from "@/features/pay/queries";
import { useRequireAuth } from "@/hooks/use-require-auth";
import { Reveal } from "../section-header";

const TILES: { category: BillCategory; label: string; blurb: string; icon: LucideIcon }[] = [
  { category: "airtime", label: "Airtime", blurb: "Any network", icon: Phone },
  { category: "data", label: "Data", blurb: "Plans from ₦500", icon: Smartphone },
  { category: "electricity", label: "Electricity", blurb: "Meter top-up", icon: Zap },
  { category: "tv", label: "TV", blurb: "DStv, GOtv, StarTimes", icon: Tv },
];

const NETWORKS: { value: BillNetwork; label: string }[] = [
  { value: "mtn", label: "MTN" },
  { value: "airtel", label: "Airtel" },
  { value: "glo", label: "Glo" },
  { value: "9mobile", label: "9mobile" },
];

/**
 * The Pay strip. Four tiles, a network preview with real plan prices, and one
 * honest rule: buying anything needs an account, so every tap goes through the
 * sign-in sheet with the right intent and lands on Pay afterwards.
 */
export function PayStrip() {
  const router = useRouter();
  const requireAuth = useRequireAuth();
  const [network, setNetwork] = useState<BillNetwork>("mtn");
  const plans = useBillProducts({ category: "data", provider: network });

  const choose = (category: BillCategory) => {
    const intentType = category === "data" ? "buy_data" : "pay_bill";
    requireAuth(
      { type: intentType, target: category === "data" ? "data" : "a bill", next: `/pay?category=${category}` },
      () => router.push(`/pay?category=${category}`),
    );
  };

  return (
    <section aria-labelledby="pay-heading" className="pm-container py-5 md:py-7">
      <Reveal>
        <div className="overflow-hidden rounded-xl border border-line bg-surface">
          <div className="flex flex-col gap-1 border-b border-line bg-teal-50 px-4 py-4 sm:flex-row sm:items-center sm:justify-between md:px-6">
            <div className="flex flex-col gap-0.5">
              <h2 id="pay-heading" className="text-h3 font-semibold text-brand">
                Top up in seconds
              </h2>
              <p className="text-body-sm text-ink-muted">
                Airtime, data, electricity and TV — paid in naira, receipt in the app.
              </p>
            </div>
            <Badge tone="lime" size="sm" className="w-fit">
              Earn points on every purchase
            </Badge>
          </div>

          <div className="grid grid-cols-2 gap-2 p-3 md:grid-cols-4 md:p-4">
            {TILES.map((tile) => {
              const Icon = tile.icon;
              return (
                <button
                  key={tile.category}
                  type="button"
                  onClick={() => choose(tile.category)}
                  className="group flex min-h-13 items-center gap-3 rounded-md border border-line bg-surface px-3 py-3 text-left transition-colors duration-[var(--duration-fast)] hover:border-teal-200 hover:bg-teal-50 focus-visible:focus-ring focus-visible:outline-none"
                >
                  <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-teal-50 text-brand group-hover:bg-surface">
                    <Icon aria-hidden="true" className="size-5" strokeWidth={1.75} />
                  </span>
                  <span className="flex min-w-0 flex-col">
                    <span className="truncate text-body-sm font-semibold text-ink">{tile.label}</span>
                    <span className="truncate text-caption text-ink-muted">{tile.blurb}</span>
                  </span>
                  <ArrowRight
                    aria-hidden="true"
                    className="ml-auto hidden size-4 shrink-0 text-ink-muted md:block"
                    strokeWidth={1.75}
                  />
                </button>
              );
            })}
          </div>

          <div className="flex flex-col gap-3 border-t border-line px-4 py-4 md:flex-row md:items-center md:justify-between md:px-6">
            <SegmentedControl
              label="Preview network"
              options={NETWORKS}
              value={network}
              onValueChange={setNetwork}
              size="sm"
            />

            <div className="flex min-w-0 flex-1 items-center gap-2 md:justify-end">
              {plans.isPending ? (
                <>
                  <Skeleton className="h-8 w-24 rounded-full" />
                  <Skeleton className="h-8 w-28 rounded-full" />
                  <Skeleton className="hidden h-8 w-24 rounded-full sm:block" />
                </>
              ) : plans.isError ? (
                <p className="text-caption text-ink-muted">Plan prices are unavailable right now.</p>
              ) : (
                <div className="flex items-center gap-2 overflow-x-auto no-scrollbar">
                  {(plans.data ?? []).slice(0, 3).map((plan) => (
                    <button
                      key={plan.id}
                      type="button"
                      onClick={() => choose("data")}
                      className={cn(
                        "shrink-0 rounded-full border border-line bg-surface-muted px-3 py-1.5 text-caption text-ink",
                        "transition-colors duration-[var(--duration-fast)] hover:border-line-strong hover:bg-surface",
                        "focus-visible:focus-ring focus-visible:outline-none",
                      )}
                    >
                      <span className="font-medium">{plan.data_size ?? plan.name}</span>
                      {plan.amount_kobo ? ` · ${formatNaira(plan.amount_kobo)}` : null}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>

          <p className="border-t border-line px-4 py-2.5 text-caption text-ink-muted md:px-6">
            You need an account to buy. Browsing prices is free.
          </p>
        </div>
      </Reveal>
    </section>
  );
}

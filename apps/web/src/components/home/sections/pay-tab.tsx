"use client";

import { Button, EmptyState, ErrorState, Skeleton, toast } from "@proximart/ui";
import { formatNaira, type BillNetwork } from "@proximart/shared";
import { useRouter } from "next/navigation";
import { useRequireAuth } from "@/hooks/use-require-auth";
import { useBillProducts } from "@/features/pay/queries";
import { PayStrip } from "./pay-strip";

const NETWORKS: { value: BillNetwork; label: string }[] = [
  { value: "mtn", label: "MTN" },
  { value: "airtel", label: "Airtel" },
  { value: "glo", label: "Glo" },
  { value: "9mobile", label: "9mobile" },
];

/** Data plans for one network, with every price visible before sign-in. */
function NetworkPlans({ network, label }: { network: BillNetwork; label: string }) {
  const router = useRouter();
  const requireAuth = useRequireAuth();
  const plans = useBillProducts({ category: "data", provider: network });

  return (
    <div className="flex flex-col gap-2 rounded-lg border border-line bg-surface p-3">
      <h3 className="text-body-sm font-semibold text-ink">{label}</h3>

      {plans.isPending ? (
        <div className="flex flex-col gap-1.5">
          {Array.from({ length: 3 }).map((_, index) => (
            <Skeleton key={index} className="h-10 rounded-sm" />
          ))}
        </div>
      ) : plans.isError ? (
        <ErrorState
          size="sm"
          title="Plans unavailable"
          description="We could not reach the plan list for this network."
          onRetry={() => void plans.refetch()}
          isRetrying={plans.isFetching}
        />
      ) : (plans.data ?? []).length === 0 ? (
        <p className="text-caption text-ink-muted">No plans published for this network today.</p>
      ) : (
        <ul className="flex flex-col gap-1">
          {(plans.data ?? []).slice(0, 4).map((plan) => (
            <li key={plan.id}>
              <button
                type="button"
                onClick={() =>
                  requireAuth(
                    { type: "buy_data", target: "data", next: `/pay?category=data&network=${network}` },
                    () => {
                      router.push(`/pay?category=data&network=${network}`);
                      toast.success("Choose an amount to finish", {
                        description: `${plan.provider_name} ${plan.name}`,
                      });
                    },
                  )
                }
                className="flex min-h-11 w-full items-center justify-between gap-2 rounded-sm px-2 text-left transition-colors duration-[var(--duration-fast)] hover:bg-teal-50 focus-visible:focus-ring focus-visible:outline-none"
              >
                <span className="truncate text-body-sm text-ink">
                  {plan.data_size ?? plan.name}
                  {plan.validity_days ? (
                    <span className="text-caption text-ink-muted"> · {plan.validity_days}d</span>
                  ) : null}
                </span>
                <span className="shrink-0 text-body-sm font-medium text-ink">
                  {plan.amount_kobo ? formatNaira(plan.amount_kobo) : "Any amount"}
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

/** The Pay tab: the four categories, then every network's plans side by side. */
export function PayTab() {
  const router = useRouter();
  const requireAuth = useRequireAuth();

  return (
    <div className="flex flex-col gap-4">
      <PayStrip />

      <section aria-labelledby="plans-heading" className="pm-container">
        <div className="flex flex-col gap-1">
          <h2 id="plans-heading" className="text-h2 font-semibold text-ink">
            Popular data plans
          </h2>
          <p className="max-w-[62ch] text-body-sm text-pretty text-ink-muted">
            Prices are the network&apos;s, in naira. Buying needs an account so the receipt lands in
            your activity.
          </p>
        </div>

        <div className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
          {NETWORKS.map((network) => (
            <NetworkPlans key={network.value} network={network.value} label={network.label} />
          ))}
        </div>

        <div className="mt-4 flex flex-col items-start gap-2 rounded-lg border border-dashed border-line bg-surface px-4 py-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-col gap-0.5">
            <p className="text-body-sm font-medium text-ink">Sign in to buy</p>
            <p className="text-caption text-ink-muted">
              Airtime, data, electricity and TV receipts are kept for 12 months.
            </p>
          </div>
          <Button
            onClick={() =>
              requireAuth(
                { type: "buy_data", target: "data", next: "/pay?category=data" },
                () => router.push("/pay?category=data"),
              )
            }
          >
            Continue to Pay
          </Button>
        </div>
      </section>
    </div>
  );
}

/** Placeholder used while a tab's content swaps in. */
export function PayTabSkeleton() {
  return (
    <div className="pm-container flex flex-col gap-3 py-5">
      <Skeleton className="h-24 rounded-xl" />
      <Skeleton className="h-40 rounded-lg" />
    </div>
  );
}

/** Empty-state guard for the rare case a network returns nothing at all. */
export function NoPlans() {
  return (
    <EmptyState
      illustration="no-results"
      title="No plans are listed"
      body="The networks publish new bundles every Monday. Try again later."
    />
  );
}

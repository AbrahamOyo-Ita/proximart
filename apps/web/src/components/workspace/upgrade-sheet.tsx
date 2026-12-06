"use client";

import {
  Badge,
  Button,
  Dialog,
  DialogBody,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  ProgressBar,
  cn,
  toast,
} from "@proximart/ui";
import { Check, Sparkles } from "lucide-react";
import type { PlanState, WorkspaceRole } from "@proximart/shared";
import { useUpgradePlan } from "@/features/workspace/queries";
import { formatNaira } from "@/lib/money";

/**
 * The upgrade sheet.
 *
 * Prices come from `plan.tiers`, which comes from the repository — the UI never
 * hardcodes ₦3,000. When a limit blocks an action, the caller opens this sheet
 * with the reason in the description, so the person knows why they are looking
 * at it.
 */
export function UpgradeSheet({
  role,
  plan,
  open,
  onOpenChange,
  reason,
}: {
  role: WorkspaceRole;
  plan: PlanState;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  reason?: string;
}) {
  const upgrade = useUpgradePlan(role);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent size="lg" aria-describedby={undefined}>
        <DialogHeader>
          <DialogTitle>Plans for your business</DialogTitle>
          <DialogDescription>
            {reason ?? "Cancel anytime. You keep your reviews, your customers and your history."}
          </DialogDescription>
        </DialogHeader>

        <DialogBody className="flex flex-col gap-3">
          {plan.tiers.map((tier) => {
            const current = tier.id === plan.tier;
            return (
              <div
                key={tier.id}
                className={cn(
                  "rounded-lg border p-4",
                  tier.recommended ? "border-brand bg-teal-50/40" : "border-line bg-surface",
                )}
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <p className="flex items-center gap-2 text-body font-semibold text-ink">
                      {tier.name}
                      {tier.recommended ? (
                        <Badge tone="brand" size="sm">
                          <Sparkles aria-hidden="true" />
                          Recommended
                        </Badge>
                      ) : null}
                    </p>
                    <p className="text-caption text-ink-muted">{tier.tagline}</p>
                  </div>
                  <p className="text-right">
                    <span className="block text-h3 font-semibold tabular-nums text-ink">
                      {tier.price_kobo === 0 ? "Free" : formatNaira(tier.price_kobo)}
                    </span>
                    <span className="block text-caption text-ink-muted">{tier.cadence}</span>
                  </p>
                </div>

                <ul className="mt-3 flex flex-col gap-1">
                  {tier.features.map((feature) => (
                    <li key={feature} className="flex items-start gap-2 text-body-sm text-ink">
                      <Check aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-brand" />
                      {feature}
                    </li>
                  ))}
                </ul>

                <div className="mt-3">
                  <Button
                    variant={tier.recommended ? "primary" : "outline"}
                    size="sm"
                    fullWidth
                    disabled={current || upgrade.isPending}
                    isLoading={upgrade.isPending && !current}
                    onClick={() =>
                      upgrade.mutate(tier.id, {
                        onSuccess: () => {
                          onOpenChange(false);
                          toast.success(`You are on ${tier.name}`, {
                            description:
                              tier.price_kobo === 0
                                ? "Limits apply from your next billing day."
                                : "Demo billing — no card was charged.",
                          });
                        },
                        onError: () =>
                          toast.error("The plan change did not go through", {
                            description: "Nothing was charged. Try again.",
                          }),
                      })
                    }
                  >
                    {current ? "Your current plan" : `Switch to ${tier.name}`}
                  </Button>
                </div>
              </div>
            );
          })}

          <p className="text-caption text-ink-muted">
            Billing runs through Proximart Pay. Demo builds do not charge a card; switching a plan here
            changes the limits you see, nothing else.
          </p>
        </DialogBody>
      </DialogContent>
    </Dialog>
  );
}

export function PlanUsage({ plan, onUpgrade }: { plan: PlanState; onUpgrade: () => void }) {
  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center justify-between gap-2">
        <p className="text-body-sm font-semibold text-ink">
          {plan.tiers.find((tier) => tier.id === plan.tier)?.name ?? "Free"} plan
        </p>
        <Button variant="ghost" size="sm" onClick={onUpgrade}>
          Change plan
        </Button>
      </div>
      {plan.usage.map((bar) => {
        const atLimit = bar.limit !== null && bar.used >= bar.limit;
        return (
          <div key={bar.key} className="flex flex-col gap-1">
            <div className="flex items-baseline justify-between gap-2 text-body-sm">
              <span className="text-ink">{bar.label}</span>
              <span className={cn("tabular-nums", atLimit ? "font-semibold text-warning" : "text-ink-muted")}>
                {bar.limit === null ? `${bar.used} · unlimited` : `${bar.used} of ${bar.limit}`}
              </span>
            </div>
            {bar.limit === null ? null : (
              <ProgressBar
                value={bar.used}
                max={bar.limit}
                size="sm"
                hideValue
                tone={atLimit ? "warning" : "brand"}
                label={bar.label}
              />
            )}
            {atLimit ? (
              <button
                type="button"
                onClick={onUpgrade}
                className="self-start text-caption font-semibold text-orange-600 hover:underline"
              >
                Limit reached — see what Basic adds
              </button>
            ) : null}
          </div>
        );
      })}
    </div>
  );
}

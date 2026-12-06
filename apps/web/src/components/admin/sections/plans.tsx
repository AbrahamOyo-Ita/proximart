"use client";

import { useState } from "react";
import { Badge, Button, Input, Switch, toast } from "@proximart/ui";
import type { AdminPlan } from "@proximart/shared";
import { useAdminPlans, useSavePlan } from "@/features/admin/queries";
import { AdminCard, AdminSection } from "@/components/admin/section";
import { DetailSheet } from "@/components/admin/detail-sheet";
import { formatKobo } from "@/components/detail/price-lines";

/**
 * Plans are priced in kobo everywhere; staff think in naira.
 *
 * So the input is naira, the stored value is kobo, and the preview shows both
 * while you type. Nothing rounds behind your back.
 */
export function PlansSection() {
  const plans = useAdminPlans();
  const save = useSavePlan();
  const [editing, setEditing] = useState<AdminPlan | null>(null);
  const [naira, setNaira] = useState("");

  const open = (plan: AdminPlan) => {
    setEditing(plan);
    setNaira(String(Math.round(plan.price_kobo / 100)));
  };

  const kobo = Math.round(Number(naira || "0") * 100);

  return (
    <AdminSection
      title="Plans and subscriptions"
      description="Prices are stored in kobo because money is integer. What you type here is naira, and both are shown before you save."
    >
      <div className="grid gap-3 sm:grid-cols-3">
        {(plans.data ?? []).map((plan) => (
          <AdminCard key={plan.id} title={plan.name} description={`${plan.cadence} · ${plan.subscribers} active subscribers`}>
            <p className="text-h2 font-semibold text-ink tabular-nums">{formatKobo(plan.price_kobo)}</p>
            <p className="text-[11px] text-ink-muted">
              {plan.price_kobo.toLocaleString("en-NG")} kobo stored
            </p>
            <ul className="mt-2 flex flex-col gap-0.5 text-[11px] text-ink-muted">
              <li>Quotes a month: {plan.limits.quotes_per_month ?? "unlimited"}</li>
              <li>Products: {plan.limits.products ?? "unlimited"}</li>
              <li>Spaces: {plan.limits.spaces ?? "unlimited"}</li>
            </ul>
            <div className="mt-2 flex items-center justify-between">
              <Badge tone={plan.active ? "success" : "neutral"} size="sm">
                {plan.active ? "Selling" : "Hidden"}
              </Badge>
              <Button variant="outline" size="sm" onClick={() => open(plan)}>
                Edit
              </Button>
            </div>
          </AdminCard>
        ))}
      </div>

      <DetailSheet
        open={editing !== null}
        onOpenChange={(openSheet) => {
          if (!openSheet) setEditing(null);
        }}
        title={editing ? `Edit ${editing.name}` : "Edit plan"}
        subtitle={editing ? `${editing.subscribers} active subscribers · changes apply to new purchases only` : undefined}
        width="narrow"
        footer={
          editing ? (
            <Button
              size="sm"
              isLoading={save.isPending}
              disabled={kobo < 0 || Number.isNaN(kobo)}
              onClick={() => {
                const updated: AdminPlan = { ...editing, price_kobo: kobo };
                save.mutate({ plan: updated }, {
                  onSuccess: () => {
                    toast.success(`${updated.name} saved`, {
                      description: `${formatKobo(updated.price_kobo)} (${updated.price_kobo} kobo).`,
                    });
                    setEditing(null);
                  },
                  onError: (error) => toast.error("Plan did not save", { description: error.message }),
                });
              }}
            >
              Save plan
            </Button>
          ) : null
        }
      >
        {editing ? (
          <div className="flex flex-col gap-3">
            <Input
              label="Price (₦)"
              inputMode="decimal"
              value={naira}
              onChange={(event) => setNaira(event.target.value)}
              hint={`Stored as ${kobo.toLocaleString("en-NG")} kobo · shown as ${formatKobo(kobo)}`}
              error={Number.isNaN(kobo) || kobo < 0 ? "Enter a price of zero or more." : null}
            />
            <div className="rounded-md bg-surface-muted px-3 py-2 text-[12px] text-ink">
              Customers will see <strong className="font-semibold">{formatKobo(kobo)}</strong> {editing.cadence}.
            </div>
            <Switch
              checked={editing.active}
              onCheckedChange={(checked) => setEditing({ ...editing, active: checked })}
              label="Selling"
              description="Hidden plans stay visible to existing subscribers but cannot be bought."
            />
            <p className="text-[11px] text-ink-muted">
              Existing subscribers keep their price until their next renewal; the new price applies to new purchases.
            </p>
          </div>
        ) : null}
      </DetailSheet>
    </AdminSection>
  );
}

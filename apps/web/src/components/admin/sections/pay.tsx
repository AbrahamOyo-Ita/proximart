"use client";

import { useState } from "react";
import { Badge, Button, toast } from "@proximart/ui";
import { AlertTriangle, RefreshCw, Wallet } from "lucide-react";
import type { PayTransaction, ReconciliationRow } from "@proximart/shared";
import {
  usePayTransactions,
  usePermissions,
  useReconciliation,
  useRefundPay,
  useRequeryPay,
} from "@/features/admin/queries";
import { AdminDataTable, useAdminTableParams, type AdminColumn } from "@/components/admin/data-table";
import { AdminCard, AdminSection } from "@/components/admin/section";
import { DetailBlock, DetailRow, DetailSheet } from "@/components/admin/detail-sheet";
import { ActionDialog } from "@/components/admin/action-dialog";
import { StatusBadge } from "@/components/admin/status";
import { formatKobo } from "@/components/detail/price-lines";
import { formatDateTime } from "@/lib/dates";

type Action = { kind: "requery" | "refund"; tx: PayTransaction };

function PayTable({ onOpen, city }: { onOpen: (row: PayTransaction) => void; city: PayTransaction["city"] | null }) {
  const [params, setParams] = useAdminTableParams({ sort: "created_at", direction: "desc", limit: 25 });
  const query = usePayTransactions({ ...params, city: city ?? params.city });

  const columns: AdminColumn<PayTransaction>[] = [
    {
      key: "reference",
      header: "Reference",
      sortable: true,
      csv: (row) => row.reference,
      render: (row) => <span className="font-medium tabular-nums">{row.reference}</span>,
    },
    { key: "product", header: "Product", render: (row) => row.product },
    { key: "target", header: "Target", render: (row) => <span className="text-ink-muted">{row.target}</span> },
    {
      key: "amount_kobo",
      header: "Amount",
      align: "right",
      sortable: true,
      csv: (row) => String(Math.round(row.amount_kobo / 100)),
      render: (row) => formatKobo(row.amount_kobo),
    },
    { key: "provider", header: "Provider", render: (row) => row.provider },
    {
      key: "age_minutes",
      header: "Age",
      align: "right",
      sortable: true,
      csv: (row) => String(row.age_minutes),
      render: (row) =>
        row.status === "stuck" ? (
          <span className="font-medium text-danger-ink">{row.age_minutes}m</span>
        ) : (
          <span className="text-ink-muted">{row.age_minutes}m</span>
        ),
    },
    { key: "status", header: "Status", render: (row) => <StatusBadge status={row.status} /> },
  ];

  return (
    <AdminDataTable
      viewKey="pay"
      columns={columns}
      params={params}
      onParamsChange={setParams}
      query={query}
      onRowClick={onOpen}
      searchPlaceholder="Search Pay purchases"
      emptyTitle="No purchases match"
      emptyBody="Stuck purchases are the ones to look at first — filter by status."
      exportFilename="proximart-pay-transactions"
      filters={[
        {
          key: "status",
          label: "Status",
          options: [
            { value: "successful", label: "Successful" },
            { value: "processing", label: "Processing" },
            { value: "stuck", label: "Stuck" },
            { value: "failed", label: "Failed" },
            { value: "reversed", label: "Reversed" },
          ],
        },
      ]}
    />
  );
}

export function PaySection() {
  const { allows, scopeCity } = usePermissions();
  const [selected, setSelected] = useState<PayTransaction | null>(null);
  const [action, setAction] = useState<Action | null>(null);
  const requery = useRequeryPay();
  const refund = useRefundPay();
  const reconciliation = useReconciliation();
  const wallet = reconciliation.data?.wallet;
  const rows = reconciliation.data?.rows ?? [];
  const mismatches = rows.filter((row) => row.status !== "matched");
  const lowBalance = wallet ? wallet.balance_kobo < wallet.low_balance_threshold_kobo : false;
  const pending = requery.isPending || refund.isPending;

  return (
    <AdminSection
      title="Proximart Pay"
      description="Bill and airtime purchases, the provider wallet behind them, and the daily reconciliation feed. Stuck money is visible, not buried."
    >
      <div className="grid gap-3 lg:grid-cols-3">
        <AdminCard className={lowBalance ? "border-warning" : undefined}>
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="flex items-center gap-1.5 text-[11px] font-semibold tracking-wide text-ink-muted uppercase">
                <Wallet aria-hidden="true" className="size-3.5" /> Provider wallet
              </p>
              <p className="mt-1 text-h2 font-semibold text-ink tabular-nums">
                {wallet ? formatKobo(wallet.balance_kobo) : "—"}
              </p>
              <p className="text-[11px] text-ink-muted">
                {wallet ? `${wallet.provider} · last settled ${formatDateTime(wallet.last_settled_at)}` : "Reading the feed"}
              </p>
            </div>
            {lowBalance ? (
              <Badge tone="danger" icon={<AlertTriangle className="size-3.5" />}>
                Low balance
              </Badge>
            ) : (
              <Badge tone="success">Healthy</Badge>
            )}
          </div>
          {wallet ? (
            <p className="mt-2 rounded-md bg-surface-muted px-2 py-1.5 text-[11px] text-ink-muted">
              Warning below {formatKobo(wallet.low_balance_threshold_kobo)}. Pending settlement{" "}
              {formatKobo(wallet.pending_settlement_kobo)}.
              {lowBalance ? " Top up before the next purchase batch; failed purchases cost more than the float." : null}
            </p>
          ) : null}
        </AdminCard>

        <AdminCard className="lg:col-span-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="text-[11px] font-semibold tracking-wide text-ink-muted uppercase">Daily reconciliation</p>
              <p className="mt-0.5 text-[12px] text-ink-muted">
                Internal ledger against the provider, {rows.length} transactions checked.
              </p>
            </div>
            <Badge tone={mismatches.length > 0 ? "danger" : "success"}>
              {mismatches.length > 0 ? `${mismatches.length} mismatch${mismatches.length === 1 ? "" : "es"}` : "All matched"}
            </Badge>
          </div>
          {mismatches.length === 0 ? (
            <p className="mt-2 text-[12px] text-ink-muted">Nothing to chase. The next feed runs at 05:00 WAT.</p>
          ) : (
            <ul className="mt-2 flex flex-col divide-y divide-line">
              {mismatches.map((row: ReconciliationRow) => (
                <li key={row.id} className="flex items-center justify-between gap-2 py-1.5 text-[12px]">
                  <span className="min-w-0">
                    <span className="block truncate font-medium tabular-nums text-ink">{row.reference}</span>
                    <span className="text-ink-muted">{row.status.replaceAll("_", " ")}</span>
                  </span>
                  <span className="text-right">
                    <span className="block tabular-nums text-ink">
                      internal {formatKobo(row.internal_kobo)} / provider {formatKobo(row.provider_kobo)}
                    </span>
                    <span className={row.difference_kobo === 0 ? "text-ink-muted" : "font-medium text-danger-ink"}>
                      difference {formatKobo(row.difference_kobo)}
                    </span>
                  </span>
                </li>
              ))}
            </ul>
          )}
        </AdminCard>
      </div>

      <PayTable onOpen={setSelected} city={scopeCity} />

      <DetailSheet
        open={selected !== null}
        onOpenChange={(open) => {
          if (!open) setSelected(null);
        }}
        title={selected?.reference ?? "Pay purchase"}
        subtitle={selected ? `${selected.product} → ${selected.target} · ${selected.provider}` : undefined}
        footer={
          selected ? (
            <div className="flex flex-wrap gap-2">
              {allows("pay.requery") && selected.status !== "successful" ? (
                <Button
                  variant="outline"
                  size="sm"
                  leftIcon={<RefreshCw className="size-3.5" />}
                  onClick={() => setAction({ kind: "requery", tx: selected })}
                >
                  Requery provider
                </Button>
              ) : null}
              {allows("pay.refund") && selected.status !== "reversed" ? (
                <Button variant="destructive" size="sm" onClick={() => setAction({ kind: "refund", tx: selected })}>
                  Reverse purchase
                </Button>
              ) : null}
              {!allows("pay.requery") && !allows("pay.refund") ? (
                <p className="text-[12px] text-ink-muted">
                  Your role can read Pay purchases but not requery or reverse them.
                </p>
              ) : null}
            </div>
          ) : null
        }
      >
        {selected ? (
          <>
            <div className="flex items-center gap-2">
              <StatusBadge status={selected.status} />
              <span className="ml-auto text-body font-semibold text-ink">{formatKobo(selected.amount_kobo)}</span>
            </div>
            <DetailBlock title="Purchase">
              <dl>
                <DetailRow label="Transaction">{selected.id}</DetailRow>
                <DetailRow label="Product">{selected.product}</DetailRow>
                <DetailRow label="Target">{selected.target}</DetailRow>
                <DetailRow label="Provider">{selected.provider}</DetailRow>
                <DetailRow label="City">{selected.city}</DetailRow>
                <DetailRow label="Created">{formatDateTime(selected.created_at)}</DetailRow>
                <DetailRow label="Age">{selected.age_minutes} minutes</DetailRow>
              </dl>
            </DetailBlock>
            {selected.status === "stuck" ? (
              <p className="rounded-md border border-warning bg-warning-soft px-3 py-2 text-[12px] text-warning-ink">
                Stuck means the provider has not answered. Requery first — it is free. Reverse only if the provider confirms
                the purchase never delivered.
              </p>
            ) : null}
          </>
        ) : null}
      </DetailSheet>

      <ActionDialog
        open={action !== null}
        onOpenChange={(open) => {
          if (!open) setAction(null);
        }}
        title={action?.kind === "requery" ? "Requery the provider" : "Reverse this purchase"}
        record={action ? `${action.tx.reference} · ${action.tx.product} · ${formatKobo(action.tx.amount_kobo)}` : ""}
        consequence={
          action?.kind === "requery"
            ? "We ask the provider for the final status again. If it delivered, the purchase moves to successful; otherwise it stays where it is."
            : "The customer is credited back in full and the provider is told. The data bundle or airtime is already delivered if the provider confirmed it."
        }
        confirmLabel={action?.kind === "requery" ? "Requery" : "Reverse purchase"}
        tone={action?.kind === "requery" ? "primary" : "destructive"}
        isPending={pending}
        error={requery.error?.message ?? refund.error?.message ?? null}
        onConfirm={({ reason }) => {
          if (!action) return;
          const mutation = action.kind === "requery" ? requery : refund;
          mutation.mutate(
            { id: action.tx.id, reason },
            {
              onSuccess: () => {
                toast.success(action.kind === "requery" ? "Requery sent" : "Purchase reversed", {
                  description: `${action.tx.reference} · audit entry written.`,
                });
                setAction(null);
                setSelected(null);
              },
              onError: (error) => toast.error("That did not go through", { description: error.message }),
            },
          );
        }}
      />
    </AdminSection>
  );
}

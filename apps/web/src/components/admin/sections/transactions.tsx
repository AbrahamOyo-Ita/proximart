"use client";

import { useState } from "react";
import { Badge, Button, Select, toast } from "@proximart/ui";
import type { AdminTransaction } from "@proximart/shared";
import {
  useAdminTransactions,
  useForceTransactionState,
  usePermissions,
} from "@/features/admin/queries";
import { AdminDataTable, useAdminTableParams, type AdminColumn } from "@/components/admin/data-table";
import { AdminSection } from "@/components/admin/section";
import { DetailBlock, DetailRow, DetailSheet } from "@/components/admin/detail-sheet";
import { ActionDialog } from "@/components/admin/action-dialog";
import { StatusBadge } from "@/components/admin/status";
import { formatKobo } from "@/components/detail/price-lines";
import { formatDateTime } from "@/lib/dates";

const KIND_LABELS: Record<AdminTransaction["kind"], string> = {
  booking: "Booking",
  order: "Order",
  rental: "Rental",
  space: "Space booking",
};

const STATES = [
  { value: "pending", label: "Pending" },
  { value: "confirmed", label: "Confirmed" },
  { value: "in_progress", label: "In progress" },
  { value: "completed", label: "Completed" },
  { value: "cancelled", label: "Cancelled" },
  { value: "refunded", label: "Refunded" },
  { value: "disputed", label: "Disputed" },
];

function TransactionsTable({
  onOpen,
  city,
}: {
  onOpen: (row: AdminTransaction) => void;
  city: AdminTransaction["city"] | null;
}) {
  const [params, setParams] = useAdminTableParams({ sort: "created_at", direction: "desc", limit: 25 });
  const query = useAdminTransactions({ ...params, city: city ?? params.city });

  const columns: AdminColumn<AdminTransaction>[] = [
    {
      key: "reference",
      header: "Reference",
      sortable: true,
      csv: (row) => row.reference,
      render: (row) => (
        <span className="flex flex-col">
          <span className="font-medium text-ink tabular-nums">{row.reference}</span>
          <span className="text-[11px] text-ink-muted">{row.id}</span>
        </span>
      ),
    },
    {
      key: "kind",
      header: "Type",
      csv: (row) => KIND_LABELS[row.kind],
      render: (row) => <Badge tone="outline" size="sm">{KIND_LABELS[row.kind]}</Badge>,
    },
    { key: "customer_name", header: "Customer", sortable: true, render: (row) => row.customer_name },
    { key: "provider_name", header: "Provider", render: (row) => row.provider_name },
    {
      key: "amount_kobo",
      header: "Amount",
      align: "right",
      sortable: true,
      csv: (row) => String(Math.round(row.amount_kobo / 100)),
      render: (row) => formatKobo(row.amount_kobo),
    },
    { key: "city", header: "City", render: (row) => <span className="capitalize">{row.city}</span> },
    { key: "status", header: "Status", render: (row) => <StatusBadge status={row.status} /> },
    {
      key: "updated_at",
      header: "Updated",
      sortable: true,
      render: (row) => <span className="text-ink-muted">{formatDateTime(row.updated_at)}</span>,
    },
  ];

  return (
    <AdminDataTable
      viewKey="transactions"
      columns={columns}
      params={params}
      onParamsChange={setParams}
      query={query}
      onRowClick={onOpen}
      searchPlaceholder="Search by reference, customer or provider"
      emptyTitle="No bookings or orders match"
      emptyBody="Search a reference like PMB-4471 or clear the status filter."
      exportFilename="proximart-transactions"
      filters={[
        {
          key: "kind",
          label: "Type",
          options: Object.entries(KIND_LABELS).map(([value, label]) => ({ value, label })),
        },
        { key: "status", label: "Status", options: STATES },
      ]}
    />
  );
}

export function TransactionsSection() {
  const { allows, scopeCity } = usePermissions();
  const [selected, setSelected] = useState<AdminTransaction | null>(null);
  const [forcing, setForcing] = useState(false);
  const [target, setTarget] = useState("");
  const force = useForceTransactionState();
  const canForce = allows("transactions.force_state");

  return (
    <AdminSection
      title="Bookings, orders, rentals and space bookings"
      description="One ledger for every job. Only an Admin can force a state, and only with a reason that names what went wrong."
    >
      <TransactionsTable onOpen={setSelected} city={scopeCity} />

      <DetailSheet
        open={selected !== null}
        onOpenChange={(open) => {
          if (!open) setSelected(null);
        }}
        title={selected?.reference ?? "Transaction"}
        subtitle={selected ? `${KIND_LABELS[selected.kind]} · ${selected.customer_name} → ${selected.provider_name}` : undefined}
        footer={
          selected ? (
            canForce ? (
              <div className="flex flex-col gap-2">
                <Select
                  size="sm"
                  label="Force a new state"
                  options={STATES}
                  value={target || selected.status}
                  onValueChange={setTarget}
                  containerClassName="w-full"
                />
                <Button
                  variant="destructive"
                  size="sm"
                  disabled={!target || target === selected.status}
                  onClick={() => setForcing(true)}
                >
                  Force state change
                </Button>
                {!target || target === selected.status ? (
                  <p className="text-[11px] text-ink-muted">Pick a different state to enable the button.</p>
                ) : null}
              </div>
            ) : (
              <p className="text-[12px] text-ink-muted">
                Your role can read this timeline. Forcing a state is limited to Admin and Super Admin.
              </p>
            )
          ) : null
        }
      >
        {selected ? (
          <>
            <div className="flex items-center gap-2">
              <StatusBadge status={selected.status} />
              <Badge tone="outline" size="sm">{KIND_LABELS[selected.kind]}</Badge>
              <span className="ml-auto text-body-sm font-semibold text-ink">{formatKobo(selected.amount_kobo)}</span>
            </div>

            <DetailBlock title="Parties">
              <dl>
                <DetailRow label="Customer">{selected.customer_name}</DetailRow>
                <DetailRow label="Provider">{selected.provider_name}</DetailRow>
                <DetailRow label="City">{selected.city}</DetailRow>
                <DetailRow label="Created">{formatDateTime(selected.created_at)}</DetailRow>
                <DetailRow label="Last update">{formatDateTime(selected.updated_at)}</DetailRow>
              </dl>
            </DetailBlock>

            <DetailBlock title="Timeline">
              <ol className="flex flex-col gap-2 border-l border-line pl-3">
                {selected.timeline.map((entry, index) => (
                  <li key={`${entry.at}-${index}`} className="relative">
                    <span
                      aria-hidden="true"
                      className="absolute top-1.5 -left-[19px] size-2 rounded-full bg-brand"
                    />
                    <p className="text-[13px] font-medium text-ink">{entry.label}</p>
                    <p className="text-[11px] text-ink-muted">
                      {formatDateTime(entry.at)} · {entry.actor}
                    </p>
                  </li>
                ))}
              </ol>
            </DetailBlock>
          </>
        ) : null}
      </DetailSheet>

      <ActionDialog
        open={forcing}
        onOpenChange={setForcing}
        title="Force a state change"
        record={
          selected
            ? `${selected.reference} · ${KIND_LABELS[selected.kind]} · ${formatKobo(selected.amount_kobo)} · ${selected.status} → ${target}`
            : ""
        }
        consequence="The customer and provider both see the new state immediately, and the payout schedule follows it. Only do this when the real world already moved and the app did not."
        confirmLabel="Force state"
        templates={[
          { label: "Provider no-show", text: "Provider did not arrive and confirmed by phone that they cannot make it. Marking cancelled so the customer can rebook." },
          { label: "Delivered offline", text: "Customer confirmed by phone that the order was delivered; the provider could not update the app." },
          { label: "Duplicate booking", text: "Duplicate of a booking already paid under another reference. Cancelling this one without charge." },
        ]}
        isPending={force.isPending}
        error={force.error?.message ?? null}
        onConfirm={({ reason }) => {
          if (!selected) return;
          force.mutate(
            { id: selected.id, status: target, reason },
            {
              onSuccess: () => {
                toast.success("State forced", { description: `${selected.reference} is now ${target}. Audit entry written.` });
                setForcing(false);
                setSelected(null);
                setTarget("");
              },
              onError: (error) => toast.error("The state did not change", { description: error.message }),
            },
          );
        }}
      />
    </AdminSection>
  );
}

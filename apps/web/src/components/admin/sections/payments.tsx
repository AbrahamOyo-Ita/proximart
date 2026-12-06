"use client";

import { useState } from "react";
import {
  Badge,
  Button,
  Input,
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
  toast,
} from "@proximart/ui";
import type { AdminPayment, RefundRequest } from "@proximart/shared";
import {
  useAdminPayments,
  useDecideRefund,
  usePermissions,
  useRefunds,
} from "@/features/admin/queries";
import { AdminDataTable, useAdminTableParams, type AdminColumn } from "@/components/admin/data-table";
import { AdminSection } from "@/components/admin/section";
import { DetailBlock, DetailRow, DetailSheet } from "@/components/admin/detail-sheet";
import { ActionDialog } from "@/components/admin/action-dialog";
import { StatusBadge } from "@/components/admin/status";
import { AgeLabel } from "@/components/admin/sla";
import { formatKobo } from "@/components/detail/price-lines";
import { formatDateTime } from "@/lib/dates";

const STATUS_OPTIONS = [
  { value: "success", label: "Successful" },
  { value: "failed", label: "Failed" },
  { value: "pending", label: "Pending" },
  { value: "refunded", label: "Refunded" },
  { value: "partially_refunded", label: "Partly refunded" },
];

function PaymentsTable({ onOpen, city }: { onOpen: (row: AdminPayment) => void; city: AdminPayment["city"] | null }) {
  const [params, setParams] = useAdminTableParams({ sort: "created_at", direction: "desc", limit: 25 });
  const query = useAdminPayments({ ...params, city: city ?? params.city });

  const columns: AdminColumn<AdminPayment>[] = [
    {
      key: "reference",
      header: "Reference",
      sortable: true,
      csv: (row) => row.reference,
      render: (row) => <span className="font-medium tabular-nums">{row.reference}</span>,
    },
    { key: "customer_name", header: "Customer", sortable: true, render: (row) => row.customer_name },
    {
      key: "amount_kobo",
      header: "Amount",
      align: "right",
      sortable: true,
      csv: (row) => String(Math.round(row.amount_kobo / 100)),
      render: (row) => formatKobo(row.amount_kobo),
    },
    {
      key: "fee_kobo",
      header: "Fee",
      align: "right",
      csv: (row) => String(Math.round(row.fee_kobo / 100)),
      render: (row) => <span className="text-ink-muted">{formatKobo(row.fee_kobo)}</span>,
    },
    { key: "method", header: "Method", render: (row) => row.method },
    { key: "city", header: "City", render: (row) => <span className="capitalize">{row.city}</span> },
    { key: "status", header: "Status", render: (row) => <StatusBadge status={row.status} /> },
    {
      key: "created_at",
      header: "Paid",
      sortable: true,
      render: (row) => <span className="text-ink-muted">{formatDateTime(row.created_at)}</span>,
    },
  ];

  return (
    <AdminDataTable
      viewKey="payments"
      columns={columns}
      params={params}
      onParamsChange={setParams}
      query={query}
      onRowClick={onOpen}
      searchPlaceholder="Search by payment reference"
      emptyTitle="No payments match"
      emptyBody="Search a reference exactly as the customer quoted it, e.g. PSK-880100."
      exportFilename="proximart-payments"
      filters={[{ key: "status", label: "Status", options: STATUS_OPTIONS }]}
    />
  );
}

function RefundQueue({ onOpen }: { onOpen: (row: RefundRequest) => void }) {
  const [params, setParams] = useAdminTableParams({ sort: "requested_at", direction: "asc", limit: 25 });
  // Refund requests do not carry a city; the payment reference links back to one.
  const query = useRefunds(params);

  const columns: AdminColumn<RefundRequest>[] = [
    {
      key: "payment_reference",
      header: "Payment",
      sortable: true,
      csv: (row) => row.payment_reference,
      render: (row) => (
        <span className="flex flex-col">
          <span className="font-medium tabular-nums">{row.payment_reference}</span>
          <span className="text-[11px] text-ink-muted">{row.id}</span>
        </span>
      ),
    },
    {
      key: "amount_kobo",
      header: "Requested",
      align: "right",
      sortable: true,
      csv: (row) => String(Math.round(row.amount_kobo / 100)),
      render: (row) => formatKobo(row.amount_kobo),
    },
    {
      key: "original_kobo",
      header: "Original",
      align: "right",
      render: (row) => <span className="text-ink-muted">{formatKobo(row.original_kobo)}</span>,
    },
    {
      key: "remaining",
      header: "Left",
      align: "right",
      csv: (row) => String(Math.round((row.original_kobo - row.already_refunded_kobo) / 100)),
      render: (row) => formatKobo(row.original_kobo - row.already_refunded_kobo),
    },
    { key: "requested_by", header: "Requested by", render: (row) => row.requested_by },
    {
      key: "requested_at",
      header: "Waiting",
      sortable: true,
      render: (row) => <AgeLabel since={row.requested_at} />,
    },
    { key: "status", header: "Status", render: (row) => <StatusBadge status={row.status} /> },
  ];

  return (
    <AdminDataTable
      viewKey="refunds"
      columns={columns}
      params={params}
      onParamsChange={setParams}
      query={query}
      onRowClick={onOpen}
      searchPlaceholder="Search refund requests"
      emptyTitle="No refund requests"
      emptyBody="Requests raised by Support or the Resolution Centre land here for Finance."
      exportFilename="proximart-refund-requests"
      filters={[
        {
          key: "status",
          label: "Status",
          options: [
            { value: "pending", label: "Pending" },
            { value: "approved", label: "Approved" },
            { value: "rejected", label: "Rejected" },
          ],
        },
      ]}
    />
  );
}

export function PaymentsSection() {
  const { allows, scopeCity } = usePermissions();
  const [payment, setPayment] = useState<AdminPayment | null>(null);
  const [refund, setRefund] = useState<RefundRequest | null>(null);
  const [decision, setDecision] = useState<"approve" | "reject" | null>(null);
  const [amountNaira, setAmountNaira] = useState("");
  const decide = useDecideRefund();
  const canRefund = allows("payments.refund");

  const remaining = refund ? refund.original_kobo - refund.already_refunded_kobo : 0;
  const amountKobo = Math.round(Number(amountNaira || "0") * 100);
  const over = amountKobo > remaining;

  return (
    <AdminSection
      title="Payments"
      description="Every Paystack settlement, its event log, and the refund queue. Refunds are Finance and Super Admin only; over-refunding is blocked before it reaches the provider."
    >
      <Tabs defaultValue="payments">
        <TabsList className="mb-3">
          <TabsTrigger value="payments">Payments</TabsTrigger>
          <TabsTrigger value="refunds">Refunds</TabsTrigger>
        </TabsList>
        <TabsContent value="payments">
          <PaymentsTable onOpen={setPayment} city={scopeCity} />
        </TabsContent>
        <TabsContent value="refunds">
          <RefundQueue onOpen={setRefund} />
        </TabsContent>
      </Tabs>

      {/* payment detail */}
      <DetailSheet
        open={payment !== null}
        onOpenChange={(open) => {
          if (!open) setPayment(null);
        }}
        title={payment?.reference ?? "Payment"}
        subtitle={payment ? `${payment.customer_name} · ${payment.method} · ${payment.city}` : undefined}
      >
        {payment ? (
          <>
            <div className="flex items-center gap-2">
              <StatusBadge status={payment.status} />
              <span className="ml-auto text-body font-semibold text-ink">{formatKobo(payment.amount_kobo)}</span>
            </div>
            <DetailBlock title="Settlement">
              <dl>
                <DetailRow label="Payment">{payment.id}</DetailRow>
                <DetailRow label="Fee">{formatKobo(payment.fee_kobo)}</DetailRow>
                <DetailRow label="Net to provider">{formatKobo(payment.amount_kobo - payment.fee_kobo)}</DetailRow>
                <DetailRow label="Created">{formatDateTime(payment.created_at)}</DetailRow>
              </dl>
            </DetailBlock>
            <DetailBlock title="Event log">
              <ol className="flex flex-col gap-2">
                {payment.events.map((event, index) => (
                  <li key={`${event.at}-${index}`} className="rounded-md border border-line px-2 py-1.5">
                    <p className="text-[12px] font-medium text-ink">{event.label}</p>
                    <p className="text-[11px] text-ink-muted">
                      {formatDateTime(event.at)} · {event.detail}
                    </p>
                  </li>
                ))}
              </ol>
            </DetailBlock>
          </>
        ) : null}
      </DetailSheet>

      {/* refund detail */}
      <DetailSheet
        open={refund !== null}
        onOpenChange={(open) => {
          if (!open) setRefund(null);
        }}
        title={refund ? `Refund · ${refund.payment_reference}` : "Refund"}
        subtitle={refund ? `Requested by ${refund.requested_by} · ${refund.id}` : undefined}
        footer={
          refund ? (
            refund.status !== "pending" ? (
              <p className="text-[12px] text-ink-muted">
                {refund.decided_by ? `Decided by ${refund.decided_by}` : "Decided"} · {refund.decision_note}
              </p>
            ) : canRefund ? (
              <div className="flex flex-wrap gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    setDecision("reject");
                    setAmountNaira(String(Math.round(refund.amount_kobo / 100)));
                  }}
                >
                  Reject
                </Button>
                <Button
                  size="sm"
                  onClick={() => {
                    setDecision("approve");
                    setAmountNaira(String(Math.round(refund.amount_kobo / 100)));
                  }}
                >
                  Approve refund
                </Button>
              </div>
            ) : (
              <p className="text-[12px] text-ink-muted">
                Refunds are approved by Finance or Super Admin. Your role can read the request and its reason.
              </p>
            )
          ) : null
        }
      >
        {refund ? (
          <>
            <div className="flex items-center gap-2">
              <StatusBadge status={refund.status} />
              <Badge tone="outline" size="sm">
                {refund.payment_id}
              </Badge>
            </div>
            <DetailBlock title="Money">
              <dl>
                <DetailRow label="Original payment">{formatKobo(refund.original_kobo)}</DetailRow>
                <DetailRow label="Already refunded">{formatKobo(refund.already_refunded_kobo)}</DetailRow>
                <DetailRow label="Requested">{formatKobo(refund.amount_kobo)}</DetailRow>
                <DetailRow label="Remaining refundable">
                  <span className={remaining === 0 ? "font-semibold text-danger-ink" : "font-semibold"}>
                    {formatKobo(remaining)}
                  </span>
                </DetailRow>
              </dl>
            </DetailBlock>
            <DetailBlock title="Why">
              <p className="text-body-sm text-ink">{refund.reason}</p>
              <p className="mt-1 text-[11px] text-ink-muted">
                Raised {formatDateTime(refund.requested_at)} by {refund.requested_by}
              </p>
            </DetailBlock>
          </>
        ) : null}
      </DetailSheet>

      <ActionDialog
        open={decision !== null}
        onOpenChange={(open) => {
          if (!open) setDecision(null);
        }}
        title={decision === "approve" ? "Approve this refund" : "Reject this refund"}
        record={
          refund
            ? `${refund.payment_reference} · ${formatKobo(refund.amount_kobo)} requested · ${formatKobo(remaining)} left`
            : ""
        }
        consequence={
          decision === "approve"
            ? "Approving sends the amount to Paystack now. The customer is told within minutes and the provider's payout is reduced."
            : "The request is closed and the requester is told why. No money moves."
        }
        confirmLabel={decision === "approve" ? "Approve and refund" : "Reject request"}
        tone={decision === "approve" ? "primary" : "destructive"}
        extra={
          decision === "approve" && refund ? (
            <div className="flex flex-col gap-1">
              <Input
                label="Refund amount (₦)"
                inputMode="decimal"
                value={amountNaira}
                onChange={(event) => setAmountNaira(event.target.value)}
                error={
                  over
                    ? `That is more than the ${formatKobo(remaining)} left on ${refund.payment_reference}.`
                    : null
                }
                hint={`Remaining refundable: ${formatKobo(remaining)}. Part refunds are allowed.`}
              />
              {over ? (
                <p className="text-[12px] text-danger-ink">
                  A refund cannot exceed the original payment. Reduce the amount to {formatKobo(remaining)} or less.
                </p>
              ) : null}
            </div>
          ) : undefined
        }
        isPending={decide.isPending}
        error={decide.error?.message ?? (over ? `You cannot refund ₦${amountKobo / 100} — only ₦${remaining / 100} is left on this payment.` : null)}
        onConfirm={({ reason }) => {
          if (!refund || !decision) return;
          decide.mutate(
            { id: refund.id, decision, amount_kobo: decision === "approve" ? amountKobo : undefined, reason },
            {
              onSuccess: () => {
                toast.success(decision === "approve" ? "Refund approved" : "Refund rejected", {
                  description: `${refund.payment_reference} · ${decision === "approve" ? formatKobo(amountKobo) : "no money moved"}.`,
                });
                setDecision(null);
                setRefund(null);
              },
              onError: (error) => toast.error("The refund did not go through", { description: error.message }),
            },
          );
        }}
      />
    </AdminSection>
  );
}

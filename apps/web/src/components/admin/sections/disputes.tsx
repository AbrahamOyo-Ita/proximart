"use client";

import { useState } from "react";
import {
  Badge,
  Button,
  Input,
  Select,
  Textarea,
  toast,
} from "@proximart/ui";
import { ImageIcon, Lock, MessageSquare, ReceiptText, ShieldCheck } from "lucide-react";
import type { DisputeCase } from "@proximart/shared";
import {
  useAccessDisputeMessages,
  useAssignDispute,
  useDecideDispute,
  useDispute,
  useDisputes,
  usePermissions,
  useStaffDirectory,
} from "@/features/admin/queries";
import { AdminDataTable, useAdminTableParams, type AdminColumn } from "@/components/admin/data-table";
import { AdminSection } from "@/components/admin/section";
import { DetailBlock, DetailRow, DetailSheet } from "@/components/admin/detail-sheet";
import { ActionDialog, MIN_REASON } from "@/components/admin/action-dialog";
import { StatusBadge } from "@/components/admin/status";
import { SlaBadge } from "@/components/admin/sla";
import { formatKobo } from "@/components/detail/price-lines";
import { formatDateTime } from "@/lib/dates";

const OUTCOMES = [
  {
    value: "refund_full",
    label: "Refund the customer in full",
    template:
      "Provider did not deliver what was booked and the messages show no attempt to fix it. Refunding the customer in full and closing the case.",
  },
  {
    value: "refund_partial",
    label: "Partial refund to the customer",
    template:
      "Part of the work was delivered, part was not. Splitting the payment so the provider is paid for the work done.",
  },
  {
    value: "release_to_provider",
    label: "Release the payment to the provider",
    template:
      "Evidence shows the work was delivered as agreed and the customer's complaint is not supported. Releasing the payment.",
  },
  {
    value: "no_action",
    label: "Close with no money moved",
    template:
      "The complaint is about communication, not delivery, and both parties have since spoken. Closing with no money moved.",
  },
];

function DisputesTable({ onOpen, city }: { onOpen: (row: DisputeCase) => void; city: DisputeCase["city"] | null }) {
  const [params, setParams] = useAdminTableParams({ sort: "sla_due_at", direction: "asc", limit: 25 });
  const query = useDisputes({ ...params, city: city ?? params.city });

  const columns: AdminColumn<DisputeCase>[] = [
    {
      key: "reference",
      header: "Case",
      sortable: true,
      csv: (row) => row.reference,
      render: (row) => (
        <span className="flex flex-col">
          <span className="font-medium tabular-nums text-ink">{row.reference}</span>
          <span className="text-[11px] text-ink-muted">{row.id}</span>
        </span>
      ),
    },
    { key: "subject", header: "Subject", render: (row) => <span className="block max-w-[260px] truncate">{row.subject}</span> },
    {
      key: "amount_kobo",
      header: "Amount",
      align: "right",
      sortable: true,
      csv: (row) => String(Math.round(row.amount_kobo / 100)),
      render: (row) => formatKobo(row.amount_kobo),
    },
    { key: "city", header: "City", render: (row) => <span className="capitalize">{row.city}</span> },
    {
      key: "assigned_to",
      header: "Owner",
      render: (row) => row.assigned_to ?? <span className="text-ink-muted">Unassigned</span>,
    },
    {
      key: "sla_due_at",
      header: "SLA",
      sortable: true,
      csv: (row) => row.sla_due_at,
      render: (row) => <SlaBadge dueAt={row.sla_due_at} />,
    },
    { key: "status", header: "Status", render: (row) => <StatusBadge status={row.status} /> },
  ];

  return (
    <AdminDataTable
      viewKey="disputes"
      columns={columns}
      params={params}
      onParamsChange={setParams}
      query={query}
      onRowClick={onOpen}
      searchPlaceholder="Search cases by reference or subject"
      emptyTitle="No resolution cases"
      emptyBody="Cases open from a customer complaint. Overdue cases sort first."
      exportFilename="proximart-disputes"
      filters={[
        {
          key: "status",
          label: "Status",
          options: [
            { value: "open", label: "Open" },
            { value: "awaiting_evidence", label: "Awaiting evidence" },
            { value: "decision_due", label: "Decision due" },
            { value: "decided", label: "Decided" },
            { value: "appealed", label: "Appealed" },
          ],
        },
      ]}
    />
  );
}

function DisputeWorkspace({ id, onClose }: { id: string | null; onClose: () => void }) {
  const detail = useDispute(id);
  const { allows } = usePermissions();
  const staff = useStaffDirectory();
  const assign = useAssignDispute();
  const access = useAccessDisputeMessages();
  const decide = useDecideDispute();
  const [askAccess, setAskAccess] = useState(false);
  const [messages, setMessages] = useState<DisputeCase["messages"] | null>(null);
  const [accessReason, setAccessReason] = useState<string | null>(null);
  const [outcome, setOutcome] = useState("refund_full");
  const [note, setNote] = useState("");
  const [amountNaira, setAmountNaira] = useState("");
  const [composing, setComposing] = useState(false);

  const record = detail.data ?? null;
  const canDecide = allows("disputes.decide");
  const canSeeMessages = allows("disputes.view_messages");
  const chosen = OUTCOMES.find((entry) => entry.value === outcome);
  const noteOk = note.trim().length >= MIN_REASON;

  return (
    <DetailSheet
      open={Boolean(id)}
      onOpenChange={(open) => {
        if (!open) {
          onClose();
          setMessages(null);
          setAccessReason(null);
          setComposing(false);
        }
      }}
      title={record?.reference ?? "Resolution case"}
      subtitle={record ? `${record.subject} · ${formatKobo(record.amount_kobo)} · ${record.city}` : undefined}
      footer={
        record && canDecide ? (
          <Button size="sm" onClick={() => setComposing(true)}>
            {record.status === "appealed" ? "Decide the appeal" : record.decision ? "Re-decide this case" : "Compose a decision"}
          </Button>
        ) : record ? (
          <p className="text-[12px] text-ink-muted">
            Your role can read this case. Decisions are made by Resolution, Admin or Super Admin.
          </p>
        ) : null
      }
    >
      {!record ? (
        <p className="text-body-sm text-ink-muted">Loading the case…</p>
      ) : (
        <>
          <div className="flex flex-wrap items-center gap-2">
            <StatusBadge status={record.status} />
            <SlaBadge dueAt={record.sla_due_at} />
            <span className="ml-auto text-[11px] text-ink-muted">
              Opened {formatDateTime(record.opened_at)}
            </span>
          </div>

          <DetailBlock title="Assignment">
            <div className="flex flex-wrap items-center gap-2">
              <Select
                size="sm"
                label="Assigned to"
                options={[
                  { value: "unassigned", label: "Unassigned" },
                  ...staff
                    .filter((member) => ["resolution", "admin", "super_admin"].includes(member.role))
                    .map((member) => ({ value: member.name, label: `${member.name} · ${member.role.replaceAll("_", " ")}` })),
                ]}
                value={record.assigned_to ?? "unassigned"}
                onValueChange={(value) => {
                  if (!allows("disputes.assign")) return;
                  assign.mutate(
                    { id: record.id, assignee: value === "unassigned" ? null : value },
                    {
                      onSuccess: () => toast.success("Case reassigned", { description: `${record.reference} → ${value}` }),
                      onError: (error) => toast.error("Could not reassign", { description: error.message }),
                    },
                  );
                }}
                disabled={!allows("disputes.assign")}
                containerClassName="w-full max-w-[260px]"
              />
              {!allows("disputes.assign") ? (
                <span className="text-[11px] text-ink-muted">Only Resolution and above can reassign.</span>
              ) : null}
            </div>
          </DetailBlock>

          <DetailBlock title="Timeline">
            <ol className="flex flex-col gap-1.5 border-l border-line pl-3">
              <li className="relative text-[12px]">
                <span aria-hidden="true" className="absolute top-1.5 -left-[19px] size-2 rounded-full bg-brand" />
                <p className="font-medium text-ink">Case opened</p>
                <p className="text-ink-muted">{formatDateTime(record.opened_at)}</p>
              </li>
              <li className="relative text-[12px]">
                <span aria-hidden="true" className="absolute top-1.5 -left-[19px] size-2 rounded-full bg-warning" />
                <p className="font-medium text-ink">Decision due</p>
                <p className="text-ink-muted">{formatDateTime(record.sla_due_at)}</p>
              </li>
              {record.decision ? (
                <li className="relative text-[12px]">
                  <span aria-hidden="true" className="absolute top-1.5 -left-[19px] size-2 rounded-full bg-success" />
                  <p className="font-medium text-ink">Decided · {record.decision.outcome.replaceAll("_", " ")}</p>
                  <p className="text-ink-muted">{formatDateTime(record.decision.at)}</p>
                </li>
              ) : null}
              {record.appeal ? (
                <li className="relative text-[12px]">
                  <span aria-hidden="true" className="absolute top-1.5 -left-[19px] size-2 rounded-full bg-danger" />
                  <p className="font-medium text-ink">Appealed</p>
                  <p className="text-ink-muted">{formatDateTime(record.appeal.at)}</p>
                </li>
              ) : null}
            </ol>
          </DetailBlock>

          <div className="grid gap-3 sm:grid-cols-2">
            <DetailBlock title="Customer says">
              <p className="rounded-md border border-line bg-surface-muted px-2 py-1.5 text-[12px] text-ink">
                {record.customer_statement}
              </p>
              <p className="mt-1 text-[11px] text-ink-muted">{record.customer_name}</p>
            </DetailBlock>
            <DetailBlock title="Provider says">
              <p className="rounded-md border border-line bg-surface-muted px-2 py-1.5 text-[12px] text-ink">
                {record.provider_statement}
              </p>
              <p className="mt-1 text-[11px] text-ink-muted">{record.provider_name}</p>
            </DetailBlock>
          </div>

          <DetailBlock title="Evidence">
            <ul className="grid grid-cols-2 gap-2">
              {record.evidence.map((item) => (
                <li key={item.id} className="rounded-md border border-line p-2">
                  <div className="mb-1 flex items-center gap-1.5 text-[11px] text-ink-muted">
                    {item.kind === "photo" ? (
                      <ImageIcon aria-hidden="true" className="size-3.5" />
                    ) : item.kind === "receipt" ? (
                      <ReceiptText aria-hidden="true" className="size-3.5" />
                    ) : (
                      <MessageSquare aria-hidden="true" className="size-3.5" />
                    )}
                    {item.kind}
                  </div>
                  <p className="text-[12px] font-medium text-ink">{item.label}</p>
                  {item.url ? (
                    <p className="truncate text-[11px] text-ink-muted">{item.url}</p>
                  ) : (
                    <p className="text-[11px] text-ink-muted">No image attached</p>
                  )}
                </li>
              ))}
            </ul>
          </DetailBlock>

          <DetailBlock
            title="Linked messages"
            actions={
              messages ? (
                <Badge tone="warning" size="sm">
                  Access logged
                </Badge>
              ) : null
            }
          >
            {!canSeeMessages ? (
              <div className="flex items-start gap-2 rounded-md border border-line bg-surface-muted px-2 py-2 text-[12px] text-ink-muted">
                <Lock aria-hidden="true" className="mt-0.5 size-3.5 shrink-0" />
                <p>Messages between the two parties are only visible to Resolution, Admin and Super Admin.</p>
              </div>
            ) : messages ? (
              <>
                <p className="mb-1.5 rounded-md border border-warning bg-warning-soft px-2 py-1.5 text-[11px] text-warning-ink">
                  This view is logged. Reason: {accessReason}
                </p>
                <ul className="flex flex-col gap-1.5">
                  {messages.map((message, index) => (
                    <li key={`${message.at}-${index}`} className="rounded-md border border-line px-2 py-1.5">
                      <p className="text-[11px] font-medium text-ink">
                        {message.from} · {formatDateTime(message.at)}
                      </p>
                      <p className="text-[12px] text-ink">{message.body}</p>
                    </li>
                  ))}
                </ul>
              </>
            ) : (
              <div className="flex flex-col items-start gap-2 rounded-md border border-line bg-surface-muted px-2 py-2">
                <p className="flex items-start gap-2 text-[12px] text-ink-muted">
                  <Lock aria-hidden="true" className="mt-0.5 size-3.5 shrink-0" />
                  Private messages stay hidden until you give a reason. The reason and your name are written to the audit
                  log.
                </p>
                <Button variant="outline" size="sm" onClick={() => setAskAccess(true)}>
                  Enter a reason to view
                </Button>
              </div>
            )}
          </DetailBlock>

          {record.decision ? (
            <DetailBlock title="Decision">
              <p className="rounded-md border border-line px-2 py-1.5 text-[12px] text-ink">{record.decision.note}</p>
              <dl className="mt-1">
                <DetailRow label="Outcome">{record.decision.outcome.replaceAll("_", " ")}</DetailRow>
                <DetailRow label="Amount">{formatKobo(record.decision.amount_kobo)}</DetailRow>
                <DetailRow label="Decided">{formatDateTime(record.decision.at)}</DetailRow>
              </dl>
            </DetailBlock>
          ) : null}

          {record.appeal ? (
            <DetailBlock title="Appeal">
              <p className="rounded-md border border-warning bg-warning-soft px-2 py-1.5 text-[12px] text-warning-ink">
                {record.appeal.body}
              </p>
              <p className="mt-1 text-[11px] text-ink-muted">Filed {formatDateTime(record.appeal.at)}</p>
              {canDecide ? (
                <Button variant="outline" size="sm" className="mt-2" onClick={() => setComposing(true)}>
                  Decide the appeal
                </Button>
              ) : null}
            </DetailBlock>
          ) : null}

          <p className="flex items-center gap-1.5 text-[11px] text-ink-muted">
            <ShieldCheck aria-hidden="true" className="size-3.5" />
            The outcome is applied to the payment ledger; the server sends both parties the decision.
          </p>
        </>
      )}

      <ActionDialog
        open={askAccess}
        onOpenChange={setAskAccess}
        title="View private messages"
        record={record ? `${record.reference} · ${record.customer_name} ↔ ${record.provider_name}` : ""}
        consequence="Messages can contain addresses and phone numbers. Your reason is logged and the case is flagged for review."
        confirmLabel="Show messages"
        tone="primary"
        reasonLabel="Why do you need to read the messages?"
        isPending={access.isPending}
        error={access.error?.message ?? null}
        onConfirm={({ reason }) => {
          if (!record) return;
          access.mutate(
            { id: record.id, reason },
            {
              onSuccess: (data) => {
                setMessages(data.messages);
                setAccessReason(data.reason);
                setAskAccess(false);
                toast.success("Messages unlocked", {
                  description: "The access reason is in the audit log. Close the panel to hide them again.",
                });
              },
              onError: (error) => toast.error("Messages did not unlock", { description: error.message }),
            },
          );
        }}
      />

      <ActionDialog
        open={composing}
        onOpenChange={setComposing}
        title="Compose a decision"
        record={record ? `${record.reference} · ${formatKobo(record.amount_kobo)} · ${record.status}` : ""}
        consequence="The outcome moves money and notifies both parties. Write it as a sentence a customer could read."
        confirmLabel="Apply outcome"
        tone="primary"
        templates={OUTCOMES.map((entry) => ({ label: entry.label, text: entry.template }))}
        isPending={decide.isPending}
        error={decide.error?.message ?? null}
        extra={
          <div className="flex flex-col gap-2">
            <Select
              size="sm"
              label="Outcome"
              options={OUTCOMES.map((entry) => ({ value: entry.value, label: entry.label }))}
              value={outcome}
              onValueChange={(value) => {
                setOutcome(value);
                if (!note) setNote(OUTCOMES.find((entry) => entry.value === value)?.template ?? "");
              }}
            />
            {outcome === "refund_partial" ? (
              <Input
                label="Amount to refund (₦)"
                inputMode="decimal"
                value={amountNaira}
                onChange={(event) => setAmountNaira(event.target.value)}
                hint="Part refunds are allowed; the rest is released to the provider."
              />
            ) : null}
            <Textarea
              label="Decision note"
              rows={3}
              value={note}
              onChange={(event) => setNote(event.target.value)}
              hint={`${note.trim().length}/${MIN_REASON} characters minimum`}
              error={note.length > 0 && !noteOk ? "Add more detail — both parties will read this." : null}
            />
          </div>
        }
        onConfirm={({ reason }) => {
          if (!record) return;
          const amount =
            outcome === "refund_full"
              ? record.amount_kobo
              : outcome === "refund_partial"
                ? Math.round(Number(amountNaira || "0") * 100)
                : 0;
          if (outcome === "refund_partial" && amount <= 0) {
            toast.error("Add an amount", { description: "A partial refund needs a naira amount above zero." });
            return;
          }
          decide.mutate(
            { id: record.id, outcome, note: reason, amount_kobo: amount },
            {
              onSuccess: () => {
                toast.success("Outcome applied", {
                  description: `${record.reference} · ${chosen?.label ?? outcome} · both parties notified.`,
                });
                setComposing(false);
                setNote("");
                setAmountNaira("");
                onClose();
              },
              onError: (error) => toast.error("The outcome did not apply", { description: error.message }),
            },
          );
        }}
      />
    </DetailSheet>
  );
}

export function DisputesSection() {
  const { scopeCity } = usePermissions();
  const [selected, setSelected] = useState<string | null>(null);

  return (
    <AdminSection
      title="Resolution centre"
      description="One workspace per case: both statements, the evidence, the private messages once a reason is given, and a decision that moves the money."
    >
      <DisputesTable onOpen={(row) => setSelected(row.id)} city={scopeCity} />
      <DisputeWorkspace id={selected} onClose={() => setSelected(null)} />
    </AdminSection>
  );
}

"use client";

import { useState } from "react";
import { Badge, Button, Textarea, toast } from "@proximart/ui";
import { Lock, Send } from "lucide-react";
import type { SupportTicket } from "@proximart/shared";
import {
  useAddTicketNote,
  usePermissions,
  useReplyTicket,
  useSetTicketStatus,
  useTicket,
  useTickets,
} from "@/features/admin/queries";
import { AdminDataTable, useAdminTableParams, type AdminColumn } from "@/components/admin/data-table";
import { AdminSection } from "@/components/admin/section";
import { DetailBlock, DetailRow, DetailSheet } from "@/components/admin/detail-sheet";
import { StatusBadge } from "@/components/admin/status";
import { SlaBadge } from "@/components/admin/sla";
import { formatDateTime } from "@/lib/dates";

const CHANNEL_LABELS: Record<SupportTicket["channel"], string> = {
  in_app: "In-app",
  whatsapp: "WhatsApp",
  email: "Email",
  phone: "Phone",
};

function TicketsTable({ onOpen, city }: { onOpen: (row: SupportTicket) => void; city: SupportTicket["city"] | null }) {
  const [params, setParams] = useAdminTableParams({ sort: "sla_due_at", direction: "asc", limit: 25 });
  const query = useTickets({ ...params, city: city ?? params.city });

  const columns: AdminColumn<SupportTicket>[] = [
    {
      key: "reference",
      header: "Ticket",
      sortable: true,
      csv: (row) => row.reference,
      render: (row) => (
        <span className="flex flex-col">
          <span className="font-medium tabular-nums text-ink">{row.reference}</span>
          <span className="text-[11px] text-ink-muted">{row.id}</span>
        </span>
      ),
    },
    { key: "subject", header: "Subject", sortable: true, render: (row) => <span className="block max-w-[280px] truncate">{row.subject}</span> },
    { key: "requester", header: "Requester", render: (row) => row.requester },
    {
      key: "channel",
      header: "Channel",
      csv: (row) => CHANNEL_LABELS[row.channel],
      render: (row) => <Badge tone="outline" size="sm">{CHANNEL_LABELS[row.channel]}</Badge>,
    },
    {
      key: "priority",
      header: "Priority",
      csv: (row) => row.priority,
      render: (row) => (
        <Badge tone={row.priority === "urgent" ? "danger" : row.priority === "high" ? "warning" : "neutral"} size="sm">
          {row.priority}
        </Badge>
      ),
    },
    { key: "sla_due_at", header: "SLA", sortable: true, render: (row) => <SlaBadge dueAt={row.sla_due_at} /> },
    { key: "status", header: "Status", render: (row) => <StatusBadge status={row.status} /> },
  ];

  return (
    <AdminDataTable
      viewKey="support"
      columns={columns}
      params={params}
      onParamsChange={setParams}
      query={query}
      onRowClick={onOpen}
      searchPlaceholder="Search tickets or requesters"
      emptyTitle="No tickets match"
      emptyBody="Change the status filter, or search by a reference like SUP-1200."
      exportFilename="proximart-support-tickets"
      filters={[
        {
          key: "status",
          label: "Status",
          options: [
            { value: "new", label: "New" },
            { value: "open", label: "Open" },
            { value: "waiting_on_customer", label: "Waiting on customer" },
            { value: "resolved", label: "Resolved" },
          ],
        },
        {
          key: "channel",
          label: "Channel",
          options: Object.entries(CHANNEL_LABELS).map(([value, label]) => ({ value, label })),
        },
      ]}
    />
  );
}

export function SupportSection() {
  const { allows, scopeCity } = usePermissions();
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [reply, setReply] = useState("");
  const [note, setNote] = useState("");
  const ticket = useTicket(selectedId);
  const replyMutation = useReplyTicket();
  const noteMutation = useAddTicketNote();
  const statusMutation = useSetTicketStatus();
  const record = ticket.data ?? null;
  const canReply = allows("support.reply");
  const canNote = allows("support.notes");

  return (
    <AdminSection
      title="Support"
      description="The ticket queue by SLA, the thread in full, canned replies for the common cases and internal notes the customer never sees."
    >
      <TicketsTable onOpen={(row) => setSelectedId(row.id)} city={scopeCity} />

      <DetailSheet
        open={selectedId !== null}
        onOpenChange={(open) => {
          if (!open) {
            setSelectedId(null);
            setReply("");
            setNote("");
          }
        }}
        title={record?.subject ?? "Ticket"}
        subtitle={record ? `${record.reference} · ${record.requester} · ${CHANNEL_LABELS[record.channel]}` : undefined}
        footer={
          record ? (
            <div className="flex flex-wrap gap-2">
              {canReply && record.status !== "resolved" ? (
                <>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() =>
                      statusMutation.mutate(
                        { id: record.id, status: "waiting_on_customer" },
                        {
                          onSuccess: () => toast.success("Marked waiting on customer"),
                          onError: (error) => toast.error("Could not update", { description: error.message }),
                        },
                      )
                    }
                  >
                    Waiting on customer
                  </Button>
                  <Button
                    size="sm"
                    onClick={() =>
                      statusMutation.mutate(
                        { id: record.id, status: "resolved" },
                        {
                          onSuccess: () => {
                            toast.success("Ticket resolved", { description: `${record.reference} closed.` });
                            setSelectedId(null);
                          },
                          onError: (error) => toast.error("Could not resolve", { description: error.message }),
                        },
                      )
                    }
                  >
                    Resolve
                  </Button>
                </>
              ) : (
                <p className="text-[12px] text-ink-muted">
                  {record.status === "resolved" ? "This ticket is resolved." : "Your role can read tickets but not reply."}
                </p>
              )}
            </div>
          ) : null
        }
      >
        {!record ? (
          <p className="text-body-sm text-ink-muted">Loading the thread…</p>
        ) : (
          <>
            <div className="flex flex-wrap items-center gap-2">
              <StatusBadge status={record.status} />
              <Badge tone={record.priority === "urgent" ? "danger" : "warning"} size="sm">
                {record.priority}
              </Badge>
              <SlaBadge dueAt={record.sla_due_at} />
            </div>

            <DetailBlock title="Facts">
              <dl>
                <DetailRow label="Requester">{record.requester}</DetailRow>
                <DetailRow label="City">{record.city}</DetailRow>
                <DetailRow label="Assigned">{record.assigned_to ?? "Unassigned"}</DetailRow>
                <DetailRow label="Opened">{formatDateTime(record.created_at)}</DetailRow>
              </dl>
            </DetailBlock>

            <DetailBlock title="Thread">
              <ul className="flex flex-col gap-2">
                {record.messages.map((message) => (
                  <li
                    key={message.id}
                    className={
                      message.internal
                        ? "rounded-md border border-warning bg-warning-soft px-2 py-1.5"
                        : message.from === "staff"
                          ? "ml-4 rounded-md border border-line bg-teal-50 px-2 py-1.5"
                          : "mr-4 rounded-md border border-line bg-surface-muted px-2 py-1.5"
                    }
                  >
                    <p className="flex items-center gap-1 text-[11px] font-medium text-ink-muted">
                      {message.internal ? <Lock aria-hidden="true" className="size-3" /> : null}
                      {message.from === "staff" ? "Staff" : message.from === "system" ? "System" : record.requester}
                      {message.internal ? " · internal note" : ""} · {formatDateTime(message.at)}
                    </p>
                    <p className="text-[13px] text-ink">{message.body}</p>
                  </li>
                ))}
              </ul>
            </DetailBlock>

            {canReply ? (
              <DetailBlock title="Reply">
                <div className="flex flex-wrap gap-1.5">
                  {record.canned_replies.map((canned) => (
                    <button
                      key={canned.id}
                      type="button"
                      onClick={() => setReply(canned.body)}
                      className="rounded-full border border-line px-2 py-0.5 text-[11px] text-ink hover:border-line-strong hover:bg-surface-muted focus-visible:focus-ring focus-visible:outline-none"
                    >
                      {canned.title}
                    </button>
                  ))}
                </div>
                <Textarea
                  className="mt-2"
                  label="Message to the customer"
                  rows={3}
                  value={reply}
                  onChange={(event) => setReply(event.target.value)}
                />
                <Button
                  size="sm"
                  className="mt-1"
                  leftIcon={<Send className="size-3.5" />}
                  isLoading={replyMutation.isPending}
                  disabled={reply.trim().length < 2}
                  onClick={() =>
                    replyMutation.mutate(
                      { id: record.id, body: reply.trim() },
                      {
                        onSuccess: () => {
                          toast.success("Reply sent", { description: `${record.reference} · customer notified.` });
                          setReply("");
                        },
                        onError: (error) => toast.error("Reply did not send", { description: error.message }),
                      },
                    )
                  }
                >
                  Send reply
                </Button>
              </DetailBlock>
            ) : null}

            {canNote ? (
              <DetailBlock title="Internal note">
                <Textarea
                  label="Note for staff"
                  rows={2}
                  value={note}
                  onChange={(event) => setNote(event.target.value)}
                  hint="Never shown to the customer. Kept on the ticket."
                />
                <Button
                  size="sm"
                  variant="outline"
                  className="mt-1"
                  isLoading={noteMutation.isPending}
                  disabled={note.trim().length < 2}
                  onClick={() =>
                    noteMutation.mutate(
                      { id: record.id, body: note.trim() },
                      {
                        onSuccess: () => {
                          toast.success("Note saved", { description: "Internal only." });
                          setNote("");
                        },
                        onError: (error) => toast.error("Note did not save", { description: error.message }),
                      },
                    )
                  }
                >
                  Save note
                </Button>
              </DetailBlock>
            ) : null}
          </>
        )}
      </DetailSheet>
    </AdminSection>
  );
}

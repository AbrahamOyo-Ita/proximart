"use client";

import { useState } from "react";
import { Badge, Button, toast } from "@proximart/ui";
import type { FraudReport } from "@proximart/shared";
import { useDecideReport, useFraudReports, usePermissions } from "@/features/admin/queries";
import { AdminDataTable, useAdminTableParams, type AdminColumn } from "@/components/admin/data-table";
import { AdminSection } from "@/components/admin/section";
import { DetailBlock, DetailRow, DetailSheet } from "@/components/admin/detail-sheet";
import { ActionDialog } from "@/components/admin/action-dialog";
import { StatusBadge } from "@/components/admin/status";
import { AgeLabel } from "@/components/admin/sla";
import { formatDateTime } from "@/lib/dates";

const KIND_LABELS: Record<FraudReport["kind"], string> = {
  fraud: "Fraud",
  abuse: "Abuse",
  spam: "Spam",
  impersonation: "Impersonation",
};

function ReportsTable({ onOpen, city }: { onOpen: (row: FraudReport) => void; city: FraudReport["city"] | null }) {
  const [params, setParams] = useAdminTableParams({ sort: "created_at", direction: "desc", limit: 25 });
  const query = useFraudReports({ ...params, city: city ?? params.city });

  const columns: AdminColumn<FraudReport>[] = [
    { key: "reference_id", header: "Report", csv: (row) => row.id, render: (row) => <span className="font-medium tabular-nums">{row.id}</span> },
    {
      key: "kind",
      header: "Kind",
      csv: (row) => KIND_LABELS[row.kind],
      render: (row) => <Badge tone="outline" size="sm">{KIND_LABELS[row.kind]}</Badge>,
    },
    { key: "subject", header: "Subject", render: (row) => <span className="block max-w-[260px] truncate">{row.subject}</span> },
    { key: "reporter", header: "Reporter", render: (row) => row.reporter },
    { key: "city", header: "City", render: (row) => <span className="capitalize">{row.city}</span> },
    { key: "created_at", header: "Age", sortable: true, render: (row) => <AgeLabel since={row.created_at} /> },
    { key: "status", header: "Status", render: (row) => <StatusBadge status={row.status} /> },
  ];

  return (
    <AdminDataTable
      viewKey="reports"
      columns={columns}
      params={params}
      onParamsChange={setParams}
      query={query}
      onRowClick={onOpen}
      searchPlaceholder="Search reports, subjects or reporters"
      emptyTitle="No fraud or abuse reports"
      emptyBody="Reports arrive from customers, providers and automated checks."
      exportFilename="proximart-fraud-reports"
      filters={[
        {
          key: "kind",
          label: "Kind",
          options: Object.entries(KIND_LABELS).map(([value, label]) => ({ value, label })),
        },
        {
          key: "status",
          label: "Status",
          options: [
            { value: "new", label: "New" },
            { value: "investigating", label: "Investigating" },
            { value: "actioned", label: "Actioned" },
            { value: "dismissed", label: "Dismissed" },
          ],
        },
      ]}
    />
  );
}

export function ReportsSection() {
  const { allows, scopeCity } = usePermissions();
  const [selected, setSelected] = useState<FraudReport | null>(null);
  const [next, setNext] = useState<FraudReport["status"] | null>(null);
  const decide = useDecideReport();
  const canDecide = allows("reports.decide");

  return (
    <AdminSection
      title="Reports and fraud flags"
      description="What people report, what the checks catch, and what was done about it. Every disposition is written down."
    >
      <ReportsTable onOpen={setSelected} city={scopeCity} />

      <DetailSheet
        open={selected !== null}
        onOpenChange={(open) => {
          if (!open) setSelected(null);
        }}
        title={selected ? `${KIND_LABELS[selected.kind]}: ${selected.subject}` : "Report"}
        subtitle={selected ? `${selected.id} · reported by ${selected.reporter}` : undefined}
        footer={
          selected && canDecide && selected.status !== "actioned" && selected.status !== "dismissed" ? (
            <div className="flex flex-wrap gap-2">
              <Button variant="outline" size="sm" onClick={() => setNext("investigating")}>
                Start investigating
              </Button>
              <Button variant="outline" size="sm" onClick={() => setNext("dismissed")}>
                Dismiss
              </Button>
              <Button variant="destructive" size="sm" onClick={() => setNext("actioned")}>
                Mark actioned
              </Button>
            </div>
          ) : selected ? (
            <p className="text-[12px] text-ink-muted">
              {selected.status === "actioned" || selected.status === "dismissed"
                ? "This report is closed."
                : "Only a Moderator, City Manager, Admin or Super Admin can decide."}
            </p>
          ) : null
        }
      >
        {selected ? (
          <>
            <div className="flex items-center gap-2">
              <StatusBadge status={selected.status} />
              <Badge tone="outline" size="sm">{KIND_LABELS[selected.kind]}</Badge>
              <AgeLabel since={selected.created_at} className="ml-auto text-[12px] text-ink-muted" />
            </div>
            <DetailBlock title="What was reported">
              <p className="rounded-md border border-line bg-surface-muted px-3 py-2 text-body-sm text-ink">
                {selected.detail}
              </p>
            </DetailBlock>
            <DetailBlock title="Report">
              <dl>
                <DetailRow label="Reporter">{selected.reporter}</DetailRow>
                <DetailRow label="City">{selected.city}</DetailRow>
                <DetailRow label="Linked account">{selected.linked_user ?? "None linked"}</DetailRow>
                <DetailRow label="Received">{formatDateTime(selected.created_at)}</DetailRow>
              </dl>
            </DetailBlock>
            {selected.linked_user ? (
              <p className="rounded-md border border-line px-3 py-2 text-[12px] text-ink-muted">
                Account {selected.linked_user} is linked to this report. Open Users to see its flags, sessions and history
                before acting.
              </p>
            ) : null}
          </>
        ) : null}
      </DetailSheet>

      <ActionDialog
        open={next !== null}
        onOpenChange={(open) => {
          if (!open) setNext(null);
        }}
        title={
          next === "actioned" ? "Mark this report actioned" : next === "dismissed" ? "Dismiss this report" : "Start investigating"
        }
        record={selected ? `${selected.id} · ${KIND_LABELS[selected.kind]} · ${selected.subject}` : ""}
        consequence={
          next === "actioned"
            ? "Use this only when something was actually done — a restriction, a removal or a refund. Name the action in the reason."
            : next === "dismissed"
              ? "The report closes with no action. The reporter is told a human reviewed it."
              : "The report is marked as being looked at, which stops it ageing out of the queue."
        }
        confirmLabel={next === "actioned" ? "Mark actioned" : next === "dismissed" ? "Dismiss" : "Start investigating"}
        tone={next === "actioned" ? "destructive" : "primary"}
        isPending={decide.isPending}
        error={decide.error?.message ?? null}
        onConfirm={({ reason }) => {
          if (!selected || !next) return;
          decide.mutate(
            { id: selected.id, status: next, reason },
            {
              onSuccess: () => {
                toast.success("Report updated", { description: `${selected.id} is now ${next}.` });
                setNext(null);
                setSelected(null);
              },
              onError: (error) => toast.error("The update did not save", { description: error.message }),
            },
          );
        }}
      />
    </AdminSection>
  );
}

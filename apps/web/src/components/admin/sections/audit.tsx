"use client";

import { useState } from "react";
import { Badge } from "@proximart/ui";
import type { AuditEntry } from "@proximart/shared";
import { useAuditLog, usePermissions } from "@/features/admin/queries";
import { AdminDataTable, useAdminTableParams, type AdminColumn } from "@/components/admin/data-table";
import { AdminSection } from "@/components/admin/section";
import { DetailBlock, DetailRow, DetailSheet } from "@/components/admin/detail-sheet";
import { formatDateTime } from "@/lib/dates";

function Diff({ before, after }: { before: Record<string, unknown>; after: Record<string, unknown> }) {
  const keys = [...new Set([...Object.keys(before), ...Object.keys(after)])];
  if (keys.length === 0) return <p className="text-[12px] text-ink-muted">No field changes recorded.</p>;
  return (
    <ul className="flex flex-col gap-1">
      {keys.map((key) => {
        const from = before[key];
        const to = after[key];
        const same = JSON.stringify(from) === JSON.stringify(to);
        return (
          <li key={key} className="rounded-md border border-line px-2 py-1.5 text-[12px]">
            <p className="font-medium text-ink">{key}</p>
            <p className={same ? "text-ink-muted" : "text-ink"}>
              <span className="text-danger-ink line-through">{from === undefined ? "—" : JSON.stringify(from)}</span>
              {" → "}
              <span className="text-success-ink">{to === undefined ? "—" : JSON.stringify(to)}</span>
            </p>
          </li>
        );
      })}
    </ul>
  );
}

export function AuditSection() {
  const { allows } = usePermissions();
  const [params, setParams] = useAdminTableParams({ sort: "at", direction: "desc", limit: 25 });
  const query = useAuditLog(params);
  const [selected, setSelected] = useState<AuditEntry | null>(null);

  const columns: AdminColumn<AuditEntry>[] = [
    {
      key: "at",
      header: "When",
      sortable: true,
      csv: (row) => row.at,
      render: (row) => <span className="text-ink-muted">{formatDateTime(row.at)}</span>,
    },
    {
      key: "actor",
      header: "Actor",
      sortable: true,
      csv: (row) => row.actor,
      render: (row) => (
        <span className="flex flex-col">
          <span className="font-medium text-ink">{row.actor}</span>
          <span className="text-[11px] text-ink-muted capitalize">{row.role.replaceAll("_", " ")}</span>
        </span>
      ),
    },
    {
      key: "action",
      header: "Action",
      sortable: true,
      csv: (row) => row.action,
      render: (row) => (
        <Badge tone="outline" size="sm">
          {row.action}
        </Badge>
      ),
    },
    {
      key: "record_label",
      header: "Record",
      render: (row) => (
        <span className="flex flex-col">
          <span className="truncate text-ink">{row.record_label}</span>
          <span className="text-[11px] text-ink-muted">{row.record_type}</span>
        </span>
      ),
    },
    {
      key: "reason",
      header: "Reason",
      render: (row) => <span className="block max-w-[320px] truncate text-ink-muted">{row.reason}</span>,
    },
    { key: "ip", header: "IP", render: (row) => <span className="tabular-nums text-ink-muted">{row.ip}</span> },
  ];

  if (!allows("audit.view")) {
    return (
      <AdminSection title="Audit logs" description="Read-only history of every sensitive action.">
        <p className="rounded-md border border-line bg-surface-muted px-3 py-2 text-body-sm text-ink-muted">
          Audit logs are visible to Admin and Super Admin only.
        </p>
      </AdminSection>
    );
  }

  return (
    <AdminSection
      title="Audit logs"
      description="Who did what, to which record, why, and from where. This log is append-only: there is no edit or delete anywhere in the console."
    >
      <AdminDataTable
        viewKey="audit"
        columns={columns}
        params={params}
        onParamsChange={setParams}
        query={query}
        onRowClick={setSelected}
        searchPlaceholder="Search actor, action, record or reason"
        emptyTitle="No audit entries match"
        emptyBody="Every sensitive action writes here. Search a case number or a staff name."
        exportFilename="proximart-audit-log"
        filters={[
          {
            key: "record_type",
            label: "Record",
            options: [
              { value: "user", label: "User" },
              { value: "verification_case", label: "Verification case" },
              { value: "listing", label: "Listing" },
              { value: "refund_request", label: "Refund" },
              { value: "dispute", label: "Dispute" },
              { value: "feature_flag", label: "Feature flag" },
            ],
          },
          {
            key: "role",
            label: "Role",
            options: [
              { value: "support", label: "Support" },
              { value: "verification", label: "Verification" },
              { value: "moderator", label: "Moderator" },
              { value: "finance", label: "Finance" },
              { value: "resolution", label: "Resolution" },
              { value: "city_manager", label: "City Manager" },
              { value: "admin", label: "Admin" },
              { value: "super_admin", label: "Super Admin" },
            ],
          },
        ]}
      />

      <DetailSheet
        open={selected !== null}
        onOpenChange={(open) => {
          if (!open) setSelected(null);
        }}
        title={selected?.action ?? "Audit entry"}
        subtitle={selected ? `${selected.actor} · ${formatDateTime(selected.at)} · ${selected.ip}` : undefined}
      >
        {selected ? (
          <>
            <div className="flex flex-wrap items-center gap-2">
              <Badge tone="outline">{selected.record_type}</Badge>
              <Badge tone="brand">{selected.role.replaceAll("_", " ")}</Badge>
              <span className="ml-auto text-[11px] text-ink-muted">{selected.id}</span>
            </div>
            <DetailBlock title="Record">
              <p className="text-body-sm font-medium text-ink">{selected.record_label}</p>
            </DetailBlock>
            <DetailBlock title="Reason given">
              <p className="rounded-md border border-line bg-surface-muted px-3 py-2 text-body-sm text-ink">
                {selected.reason}
              </p>
            </DetailBlock>
            <DetailBlock title="Before → after">
              <Diff before={selected.before} after={selected.after} />
            </DetailBlock>
            <DetailBlock title="Who">
              <dl>
                <DetailRow label="Actor">{selected.actor}</DetailRow>
                <DetailRow label="Role">{selected.role.replaceAll("_", " ")}</DetailRow>
                <DetailRow label="IP">{selected.ip}</DetailRow>
                <DetailRow label="Logged">{formatDateTime(selected.at)}</DetailRow>
              </dl>
            </DetailBlock>
            <p className="text-[11px] text-ink-muted">
              This entry cannot be edited or deleted from the console. Corrections are new entries that reference this
              one.
            </p>
          </>
        ) : null}
      </DetailSheet>
    </AdminSection>
  );
}

"use client";

import { useState } from "react";
import { Badge, Button, Input, Select, toast } from "@proximart/ui";
import type { IntegrityEvent } from "@proximart/shared";
import { formatIntegrityScore } from "@proximart/shared";
import {
  useAddIntegrityEvent,
  useAdminUsers,
  useIntegrityEvents,
  usePermissions,
} from "@/features/admin/queries";
import { AdminDataTable, useAdminTableParams, type AdminColumn } from "@/components/admin/data-table";
import { AdminSection } from "@/components/admin/section";
import { ActionDialog } from "@/components/admin/action-dialog";
import { formatDateTime } from "@/lib/dates";

export function IntegritySection() {
  const { allows, scopeCity } = usePermissions();
  const [params, setParams] = useAdminTableParams({ sort: "at", direction: "desc", limit: 25 });
  const [userId, setUserId] = useState<string>("");
  const [open, setOpen] = useState(false);
  const [delta, setDelta] = useState("");
  const [decisionRef, setDecisionRef] = useState("");
  const [target, setTarget] = useState("");
  const users = useAdminUsers({ ...params, limit: 100, city: scopeCity });
  const events = useIntegrityEvents(userId || undefined);
  const add = useAddIntegrityEvent();
  const canAdd = allows("integrity.add_event");

  const userOptions = (users.data?.items ?? []).map((user) => ({
    value: user.id,
    label: `${user.name} · ${formatIntegrityScore(user.integrity_score)}`,
  }));

  const rows = (events.data ?? []).filter((event) => {
    if (params.query) {
      const query = params.query.toLowerCase();
      return event.user_name.toLowerCase().includes(query) || event.reason.toLowerCase().includes(query);
    }
    return true;
  });

  const columns: AdminColumn<IntegrityEvent>[] = [
    {
      key: "user_name",
      header: "User",
      sortable: true,
      csv: (row) => row.user_name,
      render: (row) => (
        <span className="flex flex-col">
          <span className="font-medium text-ink">{row.user_name}</span>
          <span className="text-[11px] text-ink-muted">{row.user_id}</span>
        </span>
      ),
    },
    {
      key: "delta",
      header: "Change",
      align: "right",
      sortable: true,
      csv: (row) => String(row.delta),
      render: (row) => (
        <span className={row.delta < 0 ? "font-semibold text-danger-ink" : "font-semibold text-success-ink"}>
          {row.delta > 0 ? "+" : ""}
          {row.delta}
        </span>
      ),
    },
    { key: "reason", header: "Reason", render: (row) => <span className="block max-w-[320px] truncate">{row.reason}</span> },
    {
      key: "decision_ref",
      header: "Linked decision",
      csv: (row) => row.decision_ref,
      render: (row) => (
        <Badge tone="outline" size="sm">
          {row.decision_ref}
        </Badge>
      ),
    },
    { key: "by", header: "By", render: (row) => row.by },
    {
      key: "at",
      header: "When",
      sortable: true,
      render: (row) => <span className="text-ink-muted">{formatDateTime(row.at)}</span>,
    },
  ];

  const filtered: IntegrityEvent[] = rows;

  return (
    <AdminSection
      title="Integrity Score"
      description="Every point gained or lost, with the decision that caused it. Events are never free-standing: each one must point at a case or report."
      actions={
        canAdd ? (
          <Button size="sm" onClick={() => setOpen(true)}>
            Add event
          </Button>
        ) : null
      }
    >
      <div className="flex flex-wrap items-center gap-2">
        <Select
          size="sm"
          label="Filter by user"
          options={[{ value: "", label: "All users" }, ...userOptions]}
          value={userId}
          onValueChange={setUserId}
          containerClassName="w-[260px]"
        />
        <p className="text-[11px] text-ink-muted">
          {filtered.length} event{filtered.length === 1 ? "" : "s"} in this view
        </p>
      </div>

      <AdminDataTable
        viewKey="integrity"
        columns={columns}
        params={params}
        onParamsChange={setParams}
        query={{ data: { items: filtered, total: filtered.length, next_cursor: null }, isPending: events.isPending, isError: events.isError, isFetching: events.isFetching, refetch: () => void events.refetch() }}
        onRowClick={() => undefined}
        searchPlaceholder="Search by user or reason"
        emptyTitle="No integrity events"
        emptyBody="Events appear when a dispute, report or review decision changes a score."
        exportFilename="proximart-integrity-events"
      />

      <ActionDialog
        open={open}
        onOpenChange={setOpen}
        title="Add an integrity event"
        record={target ? userOptions.find((option) => option.value === target)?.label ?? target : "Pick a user"}
        consequence="The score changes immediately and the user sees the event with its reason. An event without a linked decision is refused."
        confirmLabel="Add event"
        tone="primary"
        isPending={add.isPending}
        error={add.error?.message ?? null}
        extra={
          <div className="flex flex-col gap-2">
            <Select
              size="sm"
              label="User"
              options={userOptions}
              value={target}
              onValueChange={setTarget}
              placeholder="Choose a user"
            />
            <Input
              label="Points (can be negative)"
              inputMode="numeric"
              value={delta}
              onChange={(event) => setDelta(event.target.value)}
              hint="−20 for a confirmed no-show, +5 for a completed appeal, for example."
            />
            <Input
              label="Linked decision"
              value={decisionRef}
              onChange={(event) => setDecisionRef(event.target.value)}
              hint="A case number like RC-2201 or a report id like fr-002."
            />
          </div>
        }
        onConfirm={({ reason }) => {
          const value = Number(delta);
          if (!target || !Number.isFinite(value) || value === 0) {
            toast.error("Choose a user and a non-zero change");
            return;
          }
          if (!decisionRef.trim()) {
            toast.error("Link the decision", { description: "Integrity events must point at a case or a report." });
            return;
          }
          add.mutate(
            { user_id: target, delta: value, reason, decision_ref: decisionRef.trim() },
            {
              onSuccess: () => {
                toast.success("Integrity event added", {
                  description: `${value > 0 ? "+" : ""}${value} · linked to ${decisionRef}.`,
                });
                setOpen(false);
                setDelta("");
                setDecisionRef("");
                setTarget("");
              },
              onError: (error) => toast.error("Event did not save", { description: error.message }),
            },
          );
        }}
      />
    </AdminSection>
  );
}

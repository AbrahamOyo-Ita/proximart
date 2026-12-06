"use client";

import { useState } from "react";
import { Badge, Button, toast } from "@proximart/ui";
import { Phone } from "lucide-react";
import type { BusinessClaim } from "@proximart/shared";
import { useClaims, useDecideClaim, usePermissions } from "@/features/admin/queries";
import { AdminDataTable, useAdminTableParams, type AdminColumn } from "@/components/admin/data-table";
import { AdminSection } from "@/components/admin/section";
import { DetailBlock, DetailRow, DetailSheet } from "@/components/admin/detail-sheet";
import { ActionDialog } from "@/components/admin/action-dialog";
import { StatusBadge } from "@/components/admin/status";
import { AgeLabel } from "@/components/admin/sla";
import { formatDateTime } from "@/lib/dates";

function ClaimsTable({ onOpen, city }: { onOpen: (row: BusinessClaim) => void; city: BusinessClaim["city"] | null }) {
  const [params, setParams] = useAdminTableParams({ sort: "submitted_at", direction: "asc", limit: 25 });
  const query = useClaims({ ...params, city: city ?? params.city });

  const columns: AdminColumn<BusinessClaim>[] = [
    {
      key: "place_name",
      header: "Place",
      sortable: true,
      csv: (row) => row.place_name,
      render: (row) => (
        <span className="flex flex-col">
          <span className="font-medium text-ink">{row.place_name}</span>
          <span className="text-[11px] text-ink-muted">{row.place_slug}</span>
        </span>
      ),
    },
    { key: "claimant_name", header: "Claimant", sortable: true, render: (row) => row.claimant_name },
    {
      key: "phone",
      header: "Phone",
      render: (row) => (
        <span className="inline-flex items-center gap-1 tabular-nums">
          <Phone aria-hidden="true" className="size-3 text-ink-muted" />
          {row.phone}
        </span>
      ),
    },
    { key: "city", header: "City", render: (row) => <span className="capitalize">{row.city}</span> },
    {
      key: "call_verified",
      header: "Call",
      csv: (row) => (row.call_verified ? "verified" : "not called"),
      render: (row) => (
        <Badge tone={row.call_verified ? "success" : "warning"} size="sm">
          {row.call_verified ? "Owner confirmed" : "Not called"}
        </Badge>
      ),
    },
    {
      key: "submitted_at",
      header: "Waiting",
      sortable: true,
      render: (row) => <AgeLabel since={row.submitted_at} />,
    },
    { key: "status", header: "Status", render: (row) => <StatusBadge status={row.status} /> },
  ];

  return (
    <AdminDataTable
      viewKey="claims"
      columns={columns}
      params={params}
      onParamsChange={setParams}
      query={query}
      onRowClick={onOpen}
      searchPlaceholder="Search places or claimants"
      emptyTitle="No business claims waiting"
      emptyBody="Claims appear here when an owner asks to take over a listed place."
      exportFilename="proximart-business-claims"
      filters={[
        {
          key: "status",
          label: "Status",
          options: [
            { value: "pending", label: "Pending" },
            { value: "needs_call", label: "Needs call" },
            { value: "approved", label: "Approved" },
            { value: "rejected", label: "Rejected" },
          ],
        },
      ]}
    />
  );
}

export function ClaimsSection() {
  const { allows, scopeCity } = usePermissions();
  const [selected, setSelected] = useState<BusinessClaim | null>(null);
  const [decision, setDecision] = useState<"approve" | "reject" | null>(null);
  const [called, setCalled] = useState(false);
  const decide = useDecideClaim();
  const canDecide = allows("claims.decide");

  return (
    <AdminSection
      title="Business claims"
      description="Someone says they own a listed place. Check the evidence, ring the number, then decide — the call is part of the record."
    >
      <ClaimsTable
        onOpen={(row) => {
          setSelected(row);
          setCalled(row.call_verified);
        }}
        city={scopeCity}
      />

      <DetailSheet
        open={selected !== null}
        onOpenChange={(open) => {
          if (!open) setSelected(null);
        }}
        title={selected?.place_name ?? "Claim"}
        subtitle={selected ? `Claimed by ${selected.claimant_name} · ${selected.phone} · ${selected.city}` : undefined}
        footer={
          selected && selected.status === "pending" && canDecide ? (
            <div className="flex flex-col gap-2">
              {!called ? (
                <p className="text-[12px] text-warning-ink">
                  Call the number before approving. The checkbox below records that you did.
                </p>
              ) : null}
              <label className="flex min-h-11 items-center gap-2 text-[13px] text-ink">
                <input
                  type="checkbox"
                  checked={called}
                  onChange={(event) => setCalled(event.target.checked)}
                  className="size-4 accent-[var(--color-brand)]"
                />
                I called {selected.phone} and spoke to the owner
              </label>
              <div className="flex flex-wrap gap-2">
                <Button size="sm" variant="outline" onClick={() => setDecision("reject")}>
                  Reject claim
                </Button>
                <Button size="sm" disabled={!called} onClick={() => setDecision("approve")}>
                  Approve claim
                </Button>
              </div>
            </div>
          ) : (
            <p className="text-[12px] text-ink-muted">
              {selected?.status === "pending" ? "Your role can read claims but not decide them." : "This claim has been decided."}
            </p>
          )
        }
      >
        {!selected ? null : (
          <>
            <div className="flex items-center gap-2">
              <StatusBadge status={selected.status} />
              <AgeLabel since={selected.submitted_at} className="ml-auto text-[12px] text-ink-muted" />
            </div>
            <DetailBlock title="Evidence">
              <dl>
                {selected.evidence.map((item) => (
                  <DetailRow key={item.label} label={item.label}>
                    {item.value}
                  </DetailRow>
                ))}
                <DetailRow label="Submitted">{formatDateTime(selected.submitted_at)}</DetailRow>
              </dl>
            </DetailBlock>
            <DetailBlock title="Verify by phone">
              <div className="rounded-md border border-line bg-surface-muted px-3 py-2">
                <p className="text-[12px] text-ink-muted">Number on the claim</p>
                <a href={`tel:${selected.phone.replace(/\s/g, "")}`} className="text-body font-semibold text-brand hover:underline">
                  {selected.phone}
                </a>
                <p className="mt-1 text-[11px] text-ink-muted">
                  Ask them to name the place, the street and one recent listing. The place phone is not shown here on purpose.
                </p>
              </div>
            </DetailBlock>
            <DetailBlock title="Place">
              <dl>
                <DetailRow label="Name">{selected.place_name}</DetailRow>
                <DetailRow label="Slug">/{selected.place_slug}</DetailRow>
                <DetailRow label="City">{selected.city}</DetailRow>
              </dl>
            </DetailBlock>
          </>
        )}
      </DetailSheet>

      <ActionDialog
        open={decision !== null}
        onOpenChange={(open) => {
          if (!open) setDecision(null);
        }}
        title={decision === "approve" ? "Approve this claim" : "Reject this claim"}
        record={selected ? `${selected.place_name} · ${selected.claimant_name} · ${selected.id}` : ""}
        consequence={
          decision === "approve"
            ? "The claimant becomes the verified owner of the place: they can edit it, reply to reviews and see its messages."
            : "The place stays unclaimed. The claimant is told no and can submit better evidence later."
        }
        confirmLabel={decision === "approve" ? "Approve claim" : "Reject claim"}
        tone={decision === "approve" ? "primary" : "destructive"}
        templates={
          decision === "approve"
            ? [
                {
                  label: "Owner confirmed on call",
                  text: "Called the number on the claim; the owner named the place and one recent listing correctly. Evidence matches.",
                },
              ]
            : [
                {
                  label: "Could not reach",
                  text: "Called twice over two days, no answer and no callback. Asked the claimant for a second number.",
                },
                {
                  label: "Evidence mismatch",
                  text: "CAC name does not match the claimant's name and the utility bill is for a different address.",
                },
              ]
        }
        isPending={decide.isPending}
        error={decide.error?.message ?? null}
        onConfirm={({ reason }) => {
          if (!selected || !decision) return;
          decide.mutate(
            { id: selected.id, decision, reason, call_verified: called },
            {
              onSuccess: () => {
                toast.success(decision === "approve" ? "Claim approved" : "Claim rejected", {
                  description: `${selected.place_name} · call ${called ? "recorded" : "not recorded"}.`,
                });
                setDecision(null);
                setSelected(null);
              },
              onError: (error) => toast.error("The decision did not save", { description: error.message }),
            },
          );
        }}
      />
    </AdminSection>
  );
}

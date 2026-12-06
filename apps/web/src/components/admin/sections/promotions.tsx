"use client";

import { useState } from "react";
import { Badge, Button, toast } from "@proximart/ui";
import type { PromotionSubmission } from "@proximart/shared";
import { useDecidePromotion, usePermissions, usePromotions } from "@/features/admin/queries";
import { AdminDataTable, useAdminTableParams, type AdminColumn } from "@/components/admin/data-table";
import { AdminSection } from "@/components/admin/section";
import { DetailBlock, DetailRow, DetailSheet } from "@/components/admin/detail-sheet";
import { ActionDialog } from "@/components/admin/action-dialog";
import { StatusBadge } from "@/components/admin/status";
import { formatDate } from "@/lib/dates";

function PromotionsTable({
  onOpen,
  city,
}: {
  onOpen: (row: PromotionSubmission) => void;
  city: PromotionSubmission["city"] | null;
}) {
  const [params, setParams] = useAdminTableParams({ limit: 25 });
  const query = usePromotions({ ...params, city: city ?? params.city });

  const columns: AdminColumn<PromotionSubmission>[] = [
    {
      key: "title",
      header: "Deal",
      sortable: true,
      csv: (row) => row.title,
      render: (row) => (
        <span className="flex flex-col">
          <span className="font-medium text-ink">{row.title}</span>
          <span className="text-[11px] text-ink-muted">{row.store_name}</span>
        </span>
      ),
    },
    {
      key: "discount_percent",
      header: "Discount",
      align: "right",
      sortable: true,
      csv: (row) => `${row.discount_percent}%`,
      render: (row) => <span className="tabular-nums">{row.discount_percent}%</span>,
    },
    { key: "city", header: "City", render: (row) => <span className="capitalize">{row.city}</span> },
    {
      key: "starts_at",
      header: "Runs",
      render: (row) => (
        <span className="text-[12px] text-ink-muted">
          {formatDate(row.starts_at)} → {formatDate(row.ends_at)}
        </span>
      ),
    },
    { key: "status", header: "Status", render: (row) => <StatusBadge status={row.status} /> },
  ];

  return (
    <AdminDataTable
      viewKey="promotions"
      columns={columns}
      params={params}
      onParamsChange={setParams}
      query={query}
      onRowClick={onOpen}
      searchPlaceholder="Search deals or stores"
      emptyTitle="No promotion submissions"
      emptyBody="Deals submitted by vendors appear here for approval before they go live."
      exportFilename="proximart-promotions"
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

export function PromotionsSection() {
  const { allows, scopeCity } = usePermissions();
  const [selected, setSelected] = useState<PromotionSubmission | null>(null);
  const [decision, setDecision] = useState<"approve" | "reject" | null>(null);
  const decide = useDecidePromotion();
  const canDecide = allows("promotions.approve");

  return (
    <AdminSection
      title="Promotions and deals"
      description="Vendor-submitted discounts. Approving puts the deal on the Home rail and the storefront until its end date."
    >
      <PromotionsTable onOpen={setSelected} city={scopeCity} />

      <DetailSheet
        open={selected !== null}
        onOpenChange={(open) => {
          if (!open) setSelected(null);
        }}
        title={selected?.title ?? "Promotion"}
        subtitle={selected ? `${selected.store_name} · ${selected.city}` : undefined}
        footer={
          selected && selected.status === "pending" && canDecide ? (
            <div className="flex gap-2">
              <Button variant="outline" size="sm" onClick={() => setDecision("reject")}>
                Reject
              </Button>
              <Button size="sm" onClick={() => setDecision("approve")}>
                Approve
              </Button>
            </div>
          ) : selected ? (
            <p className="text-[12px] text-ink-muted">
              {selected.status === "pending" ? "Only a Moderator or above can approve." : `Status: ${selected.status}`}
            </p>
          ) : null
        }
      >
        {selected ? (
          <>
            <div className="flex items-center gap-2">
              <StatusBadge status={selected.status} />
              <Badge tone="brand" size="sm">
                {selected.discount_percent}% off
              </Badge>
            </div>
            <DetailBlock title="Details">
              <dl>
                <DetailRow label="Store">{selected.store_name}</DetailRow>
                <DetailRow label="City">{selected.city}</DetailRow>
                <DetailRow label="Starts">{formatDate(selected.starts_at)}</DetailRow>
                <DetailRow label="Ends">{formatDate(selected.ends_at)}</DetailRow>
                <DetailRow label="Vendor note">{selected.note}</DetailRow>
              </dl>
            </DetailBlock>
          </>
        ) : null}
      </DetailSheet>

      <ActionDialog
        open={decision !== null}
        onOpenChange={(open) => {
          if (!open) setDecision(null);
        }}
        title={decision === "approve" ? "Approve this deal" : "Reject this deal"}
        record={selected ? `${selected.title} · ${selected.store_name} · ${selected.discount_percent}%` : ""}
        consequence={
          decision === "approve"
            ? "The deal shows on Home and the storefront until the end date, with the discount applied at checkout."
            : "The deal is not published. The vendor is told why and can fix the dates or depth of discount."
        }
        confirmLabel={decision === "approve" ? "Approve deal" : "Reject deal"}
        tone={decision === "approve" ? "primary" : "destructive"}
        templates={
          decision === "approve"
            ? [{ label: "Checks out", text: "Discount is credible for the stock and the dates do not overlap another deal from this store." }]
            : [
                { label: "Too deep", text: "A 90% discount on new stock is not plausible. Asked the vendor to correct it." },
                { label: "Dates overlap", text: "This overlaps an approved deal from the same store. Vendor should choose one." },
              ]
        }
        isPending={decide.isPending}
        error={decide.error?.message ?? null}
        onConfirm={({ reason }) => {
          if (!selected || !decision) return;
          decide.mutate(
            { id: selected.id, decision, reason },
            {
              onSuccess: () => {
                toast.success(decision === "approve" ? "Deal approved" : "Deal rejected", {
                  description: `${selected.title} · ${selected.store_name}.`,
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

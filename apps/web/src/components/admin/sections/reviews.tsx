"use client";

import { useState } from "react";
import { Badge, Button, RatingStars, toast } from "@proximart/ui";
import type { ReportedReview } from "@proximart/shared";
import { useDecideReview, usePermissions, useReportedReviews } from "@/features/admin/queries";
import { AdminDataTable, useAdminTableParams, type AdminColumn } from "@/components/admin/data-table";
import { AdminSection } from "@/components/admin/section";
import { DetailBlock, DetailRow, DetailSheet } from "@/components/admin/detail-sheet";
import { ActionDialog } from "@/components/admin/action-dialog";
import { StatusBadge } from "@/components/admin/status";
import { AgeLabel } from "@/components/admin/sla";
import { formatDateTime } from "@/lib/dates";

function ReviewsTable({ onOpen }: { onOpen: (row: ReportedReview) => void }) {
  const [params, setParams] = useAdminTableParams({ limit: 25 });
  // Reviews are about a provider, not a city; a City Manager sees reported reviews for both cities.
  const query = useReportedReviews(params);

  const columns: AdminColumn<ReportedReview>[] = [
    { key: "author", header: "Review by", sortable: true, csv: (row) => row.author, render: (row) => row.author },
    { key: "subject", header: "About", render: (row) => row.subject },
    {
      key: "rating",
      header: "Rating",
      sortable: true,
      csv: (row) => String(row.rating),
      render: (row) => <RatingStars value={row.rating} size="sm" showValue={false} />,
    },
    {
      key: "body",
      header: "Review",
      render: (row) => <span className="block max-w-[320px] truncate text-ink-muted">{row.body}</span>,
    },
    {
      key: "reports",
      header: "Reports",
      align: "right",
      sortable: true,
      csv: (row) => String(row.reports),
      render: (row) => <span className={row.reports > 1 ? "font-medium text-danger-ink" : ""}>{row.reports}</span>,
    },
    {
      key: "created_at",
      header: "Reported",
      sortable: true,
      render: (row) => <AgeLabel since={row.created_at} />,
    },
    { key: "status", header: "Status", render: (row) => <StatusBadge status={row.status} /> },
  ];

  return (
    <AdminDataTable
      viewKey="reviews"
      columns={columns}
      params={params}
      onParamsChange={setParams}
      query={query}
      onRowClick={onOpen}
      searchPlaceholder="Search reviews or reviewers"
      emptyTitle="No reported reviews"
      emptyBody="Reports land here from the customer app. Reviews stay visible until a Moderator decides."
      exportFilename="proximart-reported-reviews"
      filters={[
        {
          key: "status",
          label: "Status",
          options: [
            { value: "pending", label: "Pending" },
            { value: "kept", label: "Kept" },
            { value: "removed", label: "Removed" },
          ],
        },
      ]}
    />
  );
}

export function ReviewsSection() {
  const { allows } = usePermissions();
  const [selected, setSelected] = useState<ReportedReview | null>(null);
  const [decision, setDecision] = useState<"keep" | "remove" | null>(null);
  const decide = useDecideReview();

  return (
    <AdminSection
      title="Reviews"
      description="Reported reviews with the booking they came from. Removing a review is a decision about speech, so it needs a reason."
    >
      <ReviewsTable onOpen={setSelected} />

      <DetailSheet
        open={selected !== null}
        onOpenChange={(open) => {
          if (!open) setSelected(null);
        }}
        title={selected ? `Review by ${selected.author}` : "Review"}
        subtitle={selected ? `About ${selected.subject} · ${selected.created_at ? formatDateTime(selected.created_at) : ""}` : undefined}
        footer={
          selected ? (
            selected.status !== "pending" ? (
              <p className="text-[12px] text-ink-muted">Decided: {selected.status}</p>
            ) : allows("reviews.decide") ? (
              <div className="flex flex-wrap gap-2">
                <Button variant="outline" size="sm" onClick={() => setDecision("keep")}>
                  Keep review
                </Button>
                <Button variant="destructive" size="sm" onClick={() => setDecision("remove")}>
                  Remove review
                </Button>
              </div>
            ) : (
              <p className="text-[12px] text-ink-muted">Only a Moderator, Admin or Super Admin can decide.</p>
            )
          ) : null
        }
      >
        {selected ? (
          <>
            <div className="flex items-center gap-2">
              <StatusBadge status={selected.status} />
              <Badge tone="outline" size="sm">
                {selected.reports} report{selected.reports === 1 ? "" : "s"}
              </Badge>
              <span className="ml-auto">
                <RatingStars value={selected.rating} size="sm" />
              </span>
            </div>

            <blockquote className="rounded-md border border-line bg-surface-muted px-3 py-2 text-body-sm text-ink">
              “{selected.body}”
            </blockquote>

            <DetailBlock title="Report">
              <dl>
                <DetailRow label="Reported by">{selected.reported_by}</DetailRow>
                <DetailRow label="Reason">{selected.reason}</DetailRow>
                <DetailRow label="Booking">{selected.context_ref}</DetailRow>
                <DetailRow label="Reported">{formatDateTime(selected.created_at)}</DetailRow>
              </dl>
            </DetailBlock>

            <DetailBlock title="Context">
              <p className="rounded-md border border-line px-3 py-2 text-[12px] text-ink-muted">
                Linked to {selected.context_ref}. Open the booking to see delivery dates, messages and whether the two
                parties had a dispute before this review.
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
        title={decision === "remove" ? "Remove this review" : "Keep this review"}
        record={selected ? `${selected.author} → ${selected.subject} · ${selected.id}` : ""}
        consequence={
          decision === "remove"
            ? "The review disappears from the public page and the provider's rating recalculates. The author is told it was removed."
            : "The review stays public and the reporter is told a human looked at it. No score changes."
        }
        confirmLabel={decision === "remove" ? "Remove review" : "Keep review"}
        tone={decision === "remove" ? "destructive" : "primary"}
        templates={
          decision === "remove"
            ? [
                { label: "Abuse", text: "Contains threats and personal abuse unrelated to the work. Removed under the review policy." },
                { label: "Not a customer", text: "No booking, message or payment links this account to the provider. Competitor review removed." },
              ]
            : [
                { label: "Honest experience", text: "The review describes a real booking and a real experience. Negative, but within the policy." },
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
                toast.success(decision === "remove" ? "Review removed" : "Review kept", {
                  description: `${selected.author} → ${selected.subject}. Audit entry written.`,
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

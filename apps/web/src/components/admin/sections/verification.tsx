"use client";

import { useState } from "react";
import { Badge, Button, toast } from "@proximart/ui";
import { Eye, FileCheck2, Lock } from "lucide-react";
import type { VerificationCase } from "@proximart/shared";
import { formatIntegrityScore } from "@proximart/shared";
import {
  useDecideVerification,
  useLogDocumentView,
  usePermissions,
  useVerificationCase,
  useVerificationCases,
} from "@/features/admin/queries";
import { AdminDataTable, useAdminTableParams, type AdminColumn } from "@/components/admin/data-table";
import { AdminSection } from "@/components/admin/section";
import { DetailBlock, DetailRow, DetailSheet } from "@/components/admin/detail-sheet";
import { ActionDialog } from "@/components/admin/action-dialog";
import { StatusBadge } from "@/components/admin/status";
import { AgeLabel } from "@/components/admin/sla";
import { formatDateTime } from "@/lib/dates";

const TYPE_LABELS: Record<VerificationCase["type"], string> = {
  identity: "Identity",
  business: "Business",
  category: "Category skill",
  payout: "Payout account",
};

const DECISION_TEMPLATES = {
  approve: [
    {
      label: "Matches ID",
      text: "Name, photo and ID number match across the submitted document and the account phone. No signs of editing.",
    },
    {
      label: "Business documents agree",
      text: "CAC number and business name match the listing and the claimant's phone. Called the number and the owner confirmed.",
    },
  ],
  reject: [
    {
      label: "Document unreadable",
      text: "The uploaded image is too blurry to read the ID number. Asked the applicant to re-upload a clear photo.",
    },
    {
      label: "Name mismatch",
      text: "The name on the document does not match the verified account name. Applicant must update their legal name first.",
    },
  ],
};

function Queue({ onOpen, city }: { onOpen: (row: VerificationCase) => void; city: VerificationCase["city"] | null }) {
  const [params, setParams] = useAdminTableParams({ sort: "submitted_at", direction: "asc", limit: 25 });
  const query = useVerificationCases({ ...params, city: city ?? params.city });

  const columns: AdminColumn<VerificationCase>[] = [
    {
      key: "user_name",
      header: "Applicant",
      sortable: true,
      csv: (row) => row.user_name,
      render: (row) => (
        <span className="flex flex-col">
          <span className="font-medium text-ink">{row.user_name}</span>
          <span className="text-[11px] text-ink-muted">{row.id}</span>
        </span>
      ),
    },
    {
      key: "type",
      header: "Type",
      csv: (row) => TYPE_LABELS[row.type],
      render: (row) => <Badge tone="outline" size="sm">{TYPE_LABELS[row.type]}</Badge>,
    },
    {
      key: "city",
      header: "City",
      render: (row) => <span className="capitalize">{row.city}</span>,
    },
    {
      key: "submitted_at",
      header: "Waiting",
      sortable: true,
      csv: (row) => row.submitted_at,
      render: (row) => <AgeLabel since={row.submitted_at} />,
    },
    {
      key: "previous_rejections",
      header: "Prior rejections",
      align: "right",
      csv: (row) => String(row.profile.previous_rejections),
      render: (row) => (
        <span className={row.profile.previous_rejections > 0 ? "font-medium text-warning-ink" : ""}>
          {row.profile.previous_rejections}
        </span>
      ),
    },
    {
      key: "status",
      header: "Status",
      csv: (row) => row.status,
      render: (row) => <StatusBadge status={row.status} />,
    },
  ];

  return (
    <AdminDataTable
      viewKey="verification"
      columns={columns}
      params={params}
      onParamsChange={setParams}
      query={query}
      onRowClick={onOpen}
      searchPlaceholder="Search applicants"
      emptyTitle="The queue is clear"
      emptyBody="No verification requests match these filters. Fresh submissions appear here within a minute."
      exportFilename="proximart-verification-queue"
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
        {
          key: "type",
          label: "Type",
          options: Object.entries(TYPE_LABELS).map(([value, label]) => ({ value, label })),
        },
      ]}
    />
  );
}

export function VerificationSection() {
  const { allows, scopeCity } = usePermissions();
  const [selected, setSelected] = useState<string | null>(null);
  const [decision, setDecision] = useState<"approve" | "reject" | null>(null);
  const [documentTarget, setDocumentTarget] = useState<{ record: VerificationCase; documentId: string } | null>(null);
  const detail = useVerificationCase(selected);
  const decide = useDecideVerification();
  const logView = useLogDocumentView();
  const record = detail.data ?? null;

  const canViewDocument = allows("verification.view_document");
  const canDecide = allows("verification.decide");

  return (
    <AdminSection
      title="Verification"
      description="Identity, business, category and payout checks. A document is only opened with a typed reason, and every open is logged."
    >
      <Queue onOpen={(row) => setSelected(row.id)} city={scopeCity} />

      <DetailSheet
        open={Boolean(selected)}
        onOpenChange={(open) => {
          if (!open) setSelected(null);
        }}
        title={record?.user_name ?? "Verification request"}
        subtitle={record ? `${TYPE_LABELS[record.type]} · ${record.id} · submitted ${formatDateTime(record.submitted_at)}` : undefined}
        footer={
          record && record.status === "pending" && canDecide ? (
            <div className="flex flex-wrap gap-2">
              <Button size="sm" variant="outline" onClick={() => setDecision("reject")}>
                Reject
              </Button>
              <Button size="sm" onClick={() => setDecision("approve")}>
                Approve
              </Button>
            </div>
          ) : record ? (
            <p className="text-[12px] text-ink-muted">
              {record.status === "pending"
                ? "Your role can review this request but not decide it."
                : `Decided by ${record.decided_by ?? "—"} · ${record.decision_reason ?? "no reason recorded"}`}
            </p>
          ) : null
        }
      >
        {!record ? (
          <p className="text-body-sm text-ink-muted">Loading the request…</p>
        ) : (
          <>
            <div className="flex items-center gap-2">
              <StatusBadge status={record.status} />
              <AgeLabel since={record.submitted_at} className="ml-auto text-[12px] text-ink-muted" />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <DetailBlock title="Applicant">
                <dl>
                  <DetailRow label="Name">{record.user_name}</DetailRow>
                  <DetailRow label="Account">{record.user_id}</DetailRow>
                  <DetailRow label="City">{record.city}</DetailRow>
                  <DetailRow label="Joined">{formatDateTime(record.profile.joined_at)}</DetailRow>
                  <DetailRow label="Jobs completed">{record.profile.jobs_completed}</DetailRow>
                  <DetailRow label="Rating">{record.profile.rating.toFixed(1)} / 5</DetailRow>
                  <DetailRow label="Integrity">{formatIntegrityScore(record.profile.integrity_score)}</DetailRow>
                  <DetailRow label="Prior rejections">
                    <span className={record.profile.previous_rejections > 0 ? "text-warning-ink" : ""}>
                      {record.profile.previous_rejections}
                    </span>
                  </DetailRow>
                </dl>
              </DetailBlock>

              <DetailBlock title="Documents">
                <div className="mb-2 flex items-start gap-2 rounded-md border border-warning bg-warning-soft px-2 py-1.5 text-[11px] text-warning-ink">
                  <Lock aria-hidden="true" className="mt-0.5 size-3.5 shrink-0" />
                  <p>Opening a document needs a reason. Every view is written to the audit log with your name.</p>
                </div>
                <ul className="flex flex-col gap-1.5">
                  {record.documents.map((document) => (
                    <li key={document.id} className="rounded-md border border-line px-2 py-1.5">
                      <p className="flex items-center gap-1.5 text-[12px] font-medium text-ink">
                        <FileCheck2 aria-hidden="true" className="size-3.5" /> {document.label}
                      </p>
                      <p className="text-[11px] text-ink-muted">Number {document.masked_number}</p>
                      {canViewDocument ? (
                        <Button
                          variant="link"
                          size="sm"
                          className="mt-1 text-[12px]"
                          leftIcon={<Eye className="size-3.5" />}
                          onClick={() => setDocumentTarget({ record, documentId: document.id })}
                        >
                          View document
                        </Button>
                      ) : (
                        <p className="mt-1 text-[11px] text-ink-muted">Your role cannot open documents.</p>
                      )}
                    </li>
                  ))}
                </ul>
              </DetailBlock>
            </div>

            {record.decision_reason ? (
              <DetailBlock title="Decision">
                <p className="text-body-sm text-ink">
                  {record.decision_reason}
                  <span className="mt-1 block text-[11px] text-ink-muted">
                    {record.decided_by} · {record.decided_at ? formatDateTime(record.decided_at) : "—"}
                  </span>
                </p>
              </DetailBlock>
            ) : null}
          </>
        )}
      </DetailSheet>

      {/* View document: a reason first, then the logged banner. */}
      <ActionDialog
        open={documentTarget !== null}
        onOpenChange={(open) => {
          if (!open) setDocumentTarget(null);
        }}
        title="View a verification document"
        record={
          documentTarget
            ? `${documentTarget.record.user_name} · ${documentTarget.record.type} · ${documentTarget.record.id}`
            : ""
        }
        consequence="This opens identity material. Your name, the case and your reason are written to the audit log, and the applicant is not notified."
        confirmLabel="Open document"
        tone="primary"
        reasonLabel="Why are you opening this document?"
        reasonPlaceholder="e.g. Name on the ID does not match the account name; checking the photo before rejecting."
        isPending={logView.isPending}
        error={logView.error?.message ?? null}
        onConfirm={({ reason }) => {
          if (!documentTarget) return;
          logView.mutate(
            {
              case_id: documentTarget.record.id,
              document_id: documentTarget.documentId,
              reason,
            },
            {
              onSuccess: () => {
                toast.success("View logged", {
                  description: "The document was opened in the secure viewer; the reason is in the audit log.",
                });
              },
              onError: (error) => toast.error("The document did not open", { description: error.message }),
            },
          );
          setDocumentTarget(null);
        }}
      />

      <ActionDialog
        open={decision !== null}
        onOpenChange={(open) => {
          if (!open) setDecision(null);
        }}
        title={decision === "approve" ? "Approve verification" : "Reject verification"}
        record={record ? `${record.user_name} · ${TYPE_LABELS[record.type]} · ${record.id}` : ""}
        consequence={
          decision === "approve"
            ? "The badge becomes visible on their profile and they can take the work this unlock allows."
            : "They are told what to fix. The document set is kept on file and can be re-submitted."
        }
        confirmLabel={decision === "approve" ? "Approve" : "Reject"}
        tone={decision === "approve" ? "primary" : "destructive"}
        templates={decision ? DECISION_TEMPLATES[decision] : undefined}
        isPending={decide.isPending}
        error={decide.error?.message ?? null}
        onConfirm={({ reason }) => {
          if (!record || !decision) return;
          decide.mutate(
            { id: record.id, decision, reason },
            {
              onSuccess: () => {
                toast.success(decision === "approve" ? "Verification approved" : "Verification rejected", {
                  description: `${record.user_name} · reason saved to the audit log.`,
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

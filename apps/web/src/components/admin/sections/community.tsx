"use client";

import { useState } from "react";
import { Badge, Button, toast } from "@proximart/ui";
import type { CommunityPost } from "@proximart/shared";
import { useCommunityPosts, useModeratePost, usePermissions } from "@/features/admin/queries";
import { AdminDataTable, useAdminTableParams, type AdminColumn } from "@/components/admin/data-table";
import { AdminSection } from "@/components/admin/section";
import { DetailBlock, DetailRow, DetailSheet } from "@/components/admin/detail-sheet";
import { ActionDialog } from "@/components/admin/action-dialog";
import { StatusBadge } from "@/components/admin/status";
import { AgeLabel } from "@/components/admin/sla";
import { formatDateTime } from "@/lib/dates";

function PostsTable({
  onOpen,
  city,
}: {
  onOpen: (row: CommunityPost) => void;
  city: CommunityPost["city"] | null;
}) {
  const [params, setParams] = useAdminTableParams({ sort: "created_at", direction: "desc", limit: 25 });
  const query = useCommunityPosts({ ...params, city: city ?? params.city });

  const columns: AdminColumn<CommunityPost>[] = [
    { key: "author", header: "Author", sortable: true, csv: (row) => row.author, render: (row) => row.author },
    {
      key: "kind",
      header: "Kind",
      csv: (row) => (row.kind === "status" ? "Light Status" : "Post"),
      render: (row) => (
        <Badge tone={row.kind === "status" ? "lime" : "outline"} size="sm">
          {row.kind === "status" ? "Light Status" : "Post"}
        </Badge>
      ),
    },
    {
      key: "body",
      header: "Content",
      render: (row) => <span className="block max-w-[360px] truncate text-ink-muted">{row.body}</span>,
    },
    {
      key: "reports",
      header: "Reports",
      align: "right",
      sortable: true,
      csv: (row) => String(row.reports),
      render: (row) => <span className={row.reports > 0 ? "font-medium text-danger-ink" : ""}>{row.reports}</span>,
    },
    { key: "city", header: "City", render: (row) => <span className="capitalize">{row.city}</span> },
    { key: "created_at", header: "Age", sortable: true, render: (row) => <AgeLabel since={row.created_at} /> },
    { key: "status", header: "Status", render: (row) => <StatusBadge status={row.status} /> },
  ];

  return (
    <AdminDataTable
      viewKey="community"
      columns={columns}
      params={params}
      onParamsChange={setParams}
      query={query}
      onRowClick={onOpen}
      searchPlaceholder="Search posts, statuses or authors"
      emptyTitle="No community posts"
      emptyBody="Light Status disappears after 24 hours; reported items stay here until moderated."
      exportFilename="proximart-community"
      filters={[
        {
          key: "kind",
          label: "Kind",
          options: [
            { value: "post", label: "Post" },
            { value: "status", label: "Light Status" },
          ],
        },
        {
          key: "status",
          label: "Status",
          options: [
            { value: "visible", label: "Visible" },
            { value: "hidden", label: "Hidden" },
          ],
        },
      ]}
    />
  );
}

export function CommunitySection() {
  const { allows, scopeCity } = usePermissions();
  const [selected, setSelected] = useState<CommunityPost | null>(null);
  const [next, setNext] = useState<CommunityPost["status"] | null>(null);
  const moderate = useModeratePost();
  const canModerate = allows("community.moderate");

  return (
    <AdminSection
      title="Community posts and Light Status"
      description="Neighbourhood posts and 24-hour statuses. Hiding is reversible; reported abuse is the queue that matters."
    >
      <PostsTable onOpen={setSelected} city={scopeCity} />

      <DetailSheet
        open={selected !== null}
        onOpenChange={(open) => {
          if (!open) setSelected(null);
        }}
        title={selected ? `${selected.kind === "status" ? "Light Status" : "Post"} by ${selected.author}` : "Post"}
        subtitle={selected ? `${selected.id} · ${selected.city} · ${formatDateTime(selected.created_at)}` : undefined}
        footer={
          selected && canModerate ? (
            <Button
              size="sm"
              variant={selected.status === "visible" ? "destructive" : "outline"}
              onClick={() => setNext(selected.status === "visible" ? "hidden" : "visible")}
            >
              {selected.status === "visible" ? "Hide from the feed" : "Restore to the feed"}
            </Button>
          ) : selected ? (
            <p className="text-[12px] text-ink-muted">Only a Moderator, Admin or Super Admin can moderate community content.</p>
          ) : null
        }
      >
        {selected ? (
          <>
            <div className="flex items-center gap-2">
              <StatusBadge status={selected.status} />
              <Badge tone={selected.kind === "status" ? "lime" : "outline"} size="sm">
                {selected.kind === "status" ? "Light Status · 24h" : "Post"}
              </Badge>
              {selected.reports > 0 ? (
                <Badge tone="danger" size="sm">
                  {selected.reports} report{selected.reports === 1 ? "" : "s"}
                </Badge>
              ) : null}
            </div>
            <p className="rounded-md border border-line bg-surface-muted px-3 py-2 text-body-sm text-ink">
              {selected.body}
            </p>
            <DetailBlock title="Facts">
              <dl>
                <DetailRow label="Author">{selected.author}</DetailRow>
                <DetailRow label="City">{selected.city}</DetailRow>
                <DetailRow label="Posted">{formatDateTime(selected.created_at)}</DetailRow>
                <DetailRow label="Reports">{selected.reports}</DetailRow>
              </dl>
            </DetailBlock>
          </>
        ) : null}
      </DetailSheet>

      <ActionDialog
        open={next !== null}
        onOpenChange={(open) => {
          if (!open) setNext(null);
        }}
        title={next === "hidden" ? "Hide this from the feed" : "Restore this to the feed"}
        record={selected ? `${selected.author} · ${selected.city} · ${selected.id}` : ""}
        consequence={
          next === "hidden"
            ? "It disappears from Home and the neighbourhood feed. The author is told which policy was broken."
            : "It returns to the feed with its original timestamp."
        }
        confirmLabel={next === "hidden" ? "Hide post" : "Restore post"}
        tone={next === "hidden" ? "destructive" : "primary"}
        isPending={moderate.isPending}
        error={moderate.error?.message ?? null}
        onConfirm={({ reason }) => {
          if (!selected || !next) return;
          moderate.mutate(
            { id: selected.id, status: next, reason },
            {
              onSuccess: () => {
                toast.success(next === "hidden" ? "Post hidden" : "Post restored", { description: selected.id });
                setNext(null);
                setSelected(null);
              },
              onError: (error) => toast.error("The change did not save", { description: error.message }),
            },
          );
        }}
      />
    </AdminSection>
  );
}

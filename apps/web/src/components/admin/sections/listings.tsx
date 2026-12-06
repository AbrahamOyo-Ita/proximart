"use client";

import Image from "next/image";
import { useState } from "react";
import { Badge, Button, toast } from "@proximart/ui";
import type { AdminListing } from "@proximart/shared";
import {
  useAdminListings,
  usePermissions,
  useRemoveListing,
  useRestoreListing,
} from "@/features/admin/queries";
import { AdminDataTable, useAdminTableParams, type AdminColumn } from "@/components/admin/data-table";
import { AdminSection } from "@/components/admin/section";
import { DetailBlock, DetailRow, DetailSheet } from "@/components/admin/detail-sheet";
import { ActionDialog } from "@/components/admin/action-dialog";
import { StatusBadge } from "@/components/admin/status";
import { formatKobo } from "@/components/detail/price-lines";
import { formatDateTime } from "@/lib/dates";

const KIND_LABELS: Record<AdminListing["kind"], string> = {
  product: "Product",
  used: "Used item",
  rental: "Rental",
  space: "Space",
  place: "Place",
};

function ListingsTable({
  onOpen,
  city,
}: {
  onOpen: (row: AdminListing) => void;
  city: AdminListing["city"] | null;
}) {
  const [params, setParams] = useAdminTableParams({ sort: "created_at", direction: "desc", limit: 25 });
  const query = useAdminListings({ ...params, city: city ?? params.city });

  const columns: AdminColumn<AdminListing>[] = [
    {
      key: "title",
      header: "Listing",
      sortable: true,
      csv: (row) => row.title,
      render: (row) => (
        <span className="flex items-center gap-2">
          <span className="relative size-8 shrink-0 overflow-hidden rounded-sm bg-surface-muted">
            {row.images[0] ? (
              <Image src={row.images[0]} alt="" fill sizes="32px" className="object-cover" />
            ) : null}
          </span>
          <span className="min-w-0">
            <span className="block truncate font-medium text-ink">{row.title}</span>
            <span className="block truncate text-[11px] text-ink-muted">{row.id}</span>
          </span>
        </span>
      ),
    },
    { key: "seller_name", header: "Seller", sortable: true, render: (row) => row.seller_name },
    {
      key: "kind",
      header: "Type",
      csv: (row) => KIND_LABELS[row.kind],
      render: (row) => <Badge tone="outline" size="sm">{KIND_LABELS[row.kind]}</Badge>,
    },
    { key: "city", header: "City", render: (row) => <span className="capitalize">{row.city}</span> },
    {
      key: "price_kobo",
      header: "Price",
      align: "right",
      sortable: true,
      csv: (row) => String(Math.round(row.price_kobo / 100)),
      render: (row) => formatKobo(row.price_kobo),
    },
    {
      key: "reports",
      header: "Reports",
      align: "right",
      sortable: true,
      csv: (row) => String(row.reports),
      render: (row) => (
        <span className={row.reports > 0 ? "font-medium text-danger-ink" : "text-ink-muted"}>{row.reports}</span>
      ),
    },
    { key: "status", header: "Status", render: (row) => <StatusBadge status={row.status} /> },
  ];

  return (
    <AdminDataTable
      viewKey="listings"
      columns={columns}
      params={params}
      onParamsChange={setParams}
      query={query}
      onRowClick={onOpen}
      searchPlaceholder="Search listings or sellers"
      emptyTitle="No listings match"
      emptyBody="Try a different type or status. Removed listings stay readable here for the audit trail."
      exportFilename="proximart-listings"
      filters={[
        {
          key: "kind",
          label: "Type",
          options: Object.entries(KIND_LABELS).map(([value, label]) => ({ value, label })),
        },
        {
          key: "status",
          label: "Status",
          options: [
            { value: "live", label: "Live" },
            { value: "pending", label: "Pending review" },
            { value: "hidden", label: "Hidden" },
            { value: "removed", label: "Removed" },
          ],
        },
      ]}
    />
  );
}

export function ListingsSection() {
  const { allows, scopeCity } = usePermissions();
  const [selected, setSelected] = useState<AdminListing | null>(null);
  const [action, setAction] = useState<"remove" | "restore" | null>(null);
  const remove = useRemoveListing();
  const restore = useRestoreListing();
  const pending = remove.isPending || restore.isPending;

  return (
    <AdminSection
      title="Listings"
      description="Products, used items, rentals, spaces and places. Removing takes it off the app; restoring puts it back exactly where it was."
    >
      <ListingsTable onOpen={setSelected} city={scopeCity} />

      <DetailSheet
        open={selected !== null}
        onOpenChange={(open) => {
          if (!open) setSelected(null);
        }}
        title={selected?.title ?? "Listing"}
        subtitle={selected ? `${KIND_LABELS[selected.kind]} · ${selected.seller_name} · ${selected.city}` : undefined}
        footer={
          selected ? (
            <div className="flex flex-wrap gap-2">
              {selected.status !== "removed" && allows("listings.remove") ? (
                <Button variant="destructive" size="sm" onClick={() => setAction("remove")}>
                  Remove listing
                </Button>
              ) : null}
              {selected.status === "removed" && allows("listings.restore") ? (
                <Button variant="outline" size="sm" onClick={() => setAction("restore")}>
                  Restore listing
                </Button>
              ) : null}
              {selected.status !== "removed" && !allows("listings.remove") ? (
                <p className="text-[12px] text-ink-muted">Your role can inspect listings but not remove them.</p>
              ) : null}
              {selected.status === "removed" && !allows("listings.restore") ? (
                <p className="text-[12px] text-ink-muted">Only a Moderator, Admin or Super Admin can restore.</p>
              ) : null}
            </div>
          ) : null
        }
      >
        {selected ? (
          <>
            <div className="flex items-center gap-2">
              <StatusBadge status={selected.status} />
              <Badge tone="outline" size="sm">
                {KIND_LABELS[selected.kind]}
              </Badge>
              {selected.reports > 0 ? (
                <Badge tone="danger" size="sm">
                  {selected.reports} report{selected.reports === 1 ? "" : "s"}
                </Badge>
              ) : null}
            </div>

            <div className="grid grid-cols-2 gap-2">
              {selected.images.map((image, index) => (
                <div key={image} className="relative aspect-[4/3] overflow-hidden rounded-md border border-line">
                  <Image
                    src={image}
                    alt={`${selected.title} photo ${index + 1}`}
                    fill
                    sizes="(max-width: 768px) 45vw, 280px"
                    className="object-cover"
                  />
                </div>
              ))}
            </div>

            <DetailBlock title="Facts">
              <dl>
                <DetailRow label="Listing">{selected.id}</DetailRow>
                <DetailRow label="Seller">{selected.seller_name}</DetailRow>
                <DetailRow label="Seller ID">{selected.seller_id}</DetailRow>
                <DetailRow label="Price">{formatKobo(selected.price_kobo)}</DetailRow>
                <DetailRow label="City">{selected.city}</DetailRow>
                <DetailRow label="Created">{formatDateTime(selected.created_at)}</DetailRow>
                <DetailRow label="Removal reason">{selected.reason ?? "—"}</DetailRow>
              </dl>
            </DetailBlock>
          </>
        ) : null}
      </DetailSheet>

      <ActionDialog
        open={action !== null}
        onOpenChange={(open) => {
          if (!open) setAction(null);
        }}
        title={action === "remove" ? "Remove this listing" : "Restore this listing"}
        record={selected ? `${selected.title} · ${selected.seller_name} · ${selected.id}` : ""}
        consequence={
          action === "remove"
            ? "It disappears from search, the storefront and the Home feed. The seller sees a reason and can appeal in Support."
            : "It returns to the feed and search with the same photos and price. The seller is told it is back."
        }
        confirmLabel={action === "remove" ? "Remove listing" : "Restore listing"}
        tone={action === "remove" ? "destructive" : "primary"}
        templates={
          action === "remove"
            ? [
                { label: "Counterfeit", text: "Photos show a counterfeit branded item; the seller cannot show a supplier invoice." },
                { label: "Prohibited item", text: "The listing offers a restricted item that is not allowed on Proximart." },
                { label: "Misleading price", text: "The headline price is not the price at checkout; the description adds undisclosed charges." },
              ]
            : [
                { label: "Appeal upheld", text: "Seller supplied the supplier invoice and the item is genuine. Restoring the listing." },
              ]
        }
        isPending={pending}
        error={remove.error?.message ?? restore.error?.message ?? null}
        onConfirm={({ reason }) => {
          if (!selected || !action) return;
          const mutation = action === "remove" ? remove : restore;
          mutation.mutate(
            { id: selected.id, reason },
            {
              onSuccess: () => {
                toast.success(action === "remove" ? "Listing removed" : "Listing restored", {
                  description: `${selected.title} · the seller has been told.`,
                  ...(action === "remove"
                    ? {
                        action: {
                          label: "Undo",
                          onClick: () =>
                            restore.mutate({
                              id: selected.id,
                              reason: "Undo of a removal applied moments earlier from the listings table",
                            }),
                        },
                      }
                    : {}),
                });
                setAction(null);
                setSelected(null);
              },
              onError: (error) => toast.error("That did not go through", { description: error.message }),
            },
          );
        }}
      />
    </AdminSection>
  );
}

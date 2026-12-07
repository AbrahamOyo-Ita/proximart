"use client";

import { useState } from "react";
import { Badge, Button, toast } from "@proximart/ui";
import type { AdminUser } from "@proximart/shared";
import { formatIntegrityScore } from "@proximart/shared";
import {
  useAdminUser,
  useAdminUsers,
  usePermissions,
  useRecommendBan,
  useResetMfa,
  useUpdateUserStatus,
} from "@/features/admin/queries";
import { AdminDataTable, useAdminTableParams, type AdminColumn } from "@/components/admin/data-table";
import { AdminSection } from "@/components/admin/section";
import { DetailBlock, DetailRow, DetailSheet } from "@/components/admin/detail-sheet";
import { ActionDialog } from "@/components/admin/action-dialog";
import { StatusBadge } from "@/components/admin/status";
import { formatKobo } from "@/components/detail/price-lines";
import { formatDateTime, formatRelative } from "@/lib/dates";

type PendingAction = {
  kind: "restrict" | "suspend" | "reset_mfa" | "recommend_ban" | "ban" | "restore";
  user: Pick<AdminUser, "id" | "name" | "status">;
};

const COPY: Record<PendingAction["kind"], { title: string; consequence: string; confirm: string }> = {
  restrict: {
    title: "Restrict this account",
    consequence:
      "They stay signed in but cannot start new bookings, orders or listings. Existing jobs continue. Reversible.",
    confirm: "Restrict account",
  },
  suspend: {
    title: "Suspend temporarily",
    consequence:
      "They are signed out of all sessions and cannot sign in for 7 days. Existing payouts are held. Reversible.",
    confirm: "Suspend for 7 days",
  },
  reset_mfa: {
    title: "Reset MFA",
    consequence:
      "Their authenticator is removed and they must enrol again on next sign-in. They keep their account and data.",
    confirm: "Reset MFA",
  },
  recommend_ban: {
    title: "Recommend a permanent ban",
    consequence:
      "This attaches a recommendation to the account. Only an Admin or Super Admin can carry the ban out; this does not ban anyone.",
    confirm: "Recommend ban",
  },
  ban: {
    title: "Ban permanently",
    consequence:
      "The account is closed, sessions are ended, and the phone number cannot register again. This is not reversible from the console.",
    confirm: "Ban permanently",
  },
  restore: {
    title: "Restore to active",
    consequence: "Restrictions are lifted and the account can trade again immediately.",
    confirm: "Restore account",
  },
};

function UsersTable({
  onOpen,
  city,
}: {
  onOpen: (user: AdminUser) => void;
  city: AdminUser["city"] | null;
}) {
  const [params, setParams] = useAdminTableParams({ sort: "joined_at", direction: "desc", limit: 25 });
  const query = useAdminUsers({ ...params, city: city ?? params.city });
  const { allows } = usePermissions();
  const updateStatus = useUpdateUserStatus();
  const [bulk, setBulk] = useState<AdminUser[] | null>(null);

  const columns: AdminColumn<AdminUser>[] = [
    {
      key: "name",
      header: "User",
      sortable: true,
      csv: (row) => row.name,
      render: (row) => (
        <span className="flex flex-col">
          <span className="font-medium text-ink">{row.name}</span>
          <span className="text-[11px] text-ink-muted">
            {row.id} · joined {formatRelative(row.joined_at)}
          </span>
        </span>
      ),
    },
    {
      key: "phone",
      header: "Phone",
      csv: (row) => row.phone,
      render: (row) => (
        <span className="tabular-nums">
          {row.phone}
          {row.phone_verified ? <span className="ml-1 text-success-ink">✓</span> : null}
        </span>
      ),
    },
    { key: "city", header: "City", render: (row) => <span className="capitalize">{row.city}</span> },
    {
      key: "roles",
      header: "Roles",
      csv: (row) => row.roles.join(" | "),
      render: (row) => (
        <span className="flex flex-wrap gap-1">
          {row.roles.slice(0, 2).map((role) => (
            <Badge key={role} tone="outline" size="sm">
              {role.replaceAll("_", " ")}
            </Badge>
          ))}
          {row.roles.length > 2 ? <Badge size="sm">+{row.roles.length - 2}</Badge> : null}
        </span>
      ),
    },
    {
      key: "status",
      header: "Status",
      sortable: true,
      csv: (row) => row.status,
      render: (row) => <StatusBadge status={row.status} />,
    },
    {
      key: "integrity_score",
      header: "Integrity",
      sortable: true,
      align: "right",
      csv: (row) => (row.integrity_score === null ? "new" : String(row.integrity_score)),
      render: (row) => (
        <span className="tabular-nums">
          {row.integrity_score === null ? (
            <span className="text-ink-muted">New</span>
          ) : (
            <>
              {row.integrity_score}
              <span className="text-ink-muted">/100</span>
            </>
          )}
        </span>
      ),
    },
    {
      key: "spend_kobo",
      header: "Lifetime spend",
      sortable: true,
      align: "right",
      csv: (row) => String(row.spend_kobo / 100),
      render: (row) => formatKobo(row.spend_kobo),
    },
    {
      key: "last_seen_at",
      header: "Last seen",
      sortable: true,
      csv: (row) => row.last_seen_at,
      render: (row) => <span className="text-ink-muted">{formatRelative(row.last_seen_at)}</span>,
    },
  ];

  return (
    <>
      <AdminDataTable
        viewKey="users"
        columns={columns}
        params={params}
        onParamsChange={setParams}
        query={query}
        onRowClick={onOpen}
        searchPlaceholder="Search users by name, phone or email"
        emptyTitle="No users match these filters"
        emptyBody="Try a different status, or clear the search. City Managers only ever see their own city."
        exportFilename="proximart-users"
        filters={[
          {
            key: "status",
            label: "Status",
            options: [
              { value: "active", label: "Active" },
              { value: "restricted", label: "Restricted" },
              { value: "suspended", label: "Suspended" },
              { value: "banned", label: "Banned" },
            ],
          },
          {
            key: "roles",
            label: "Role",
            options: [
              { value: "customer", label: "Customer" },
              { value: "professional", label: "Professional" },
              { value: "vendor", label: "Vendor" },
              { value: "rental_owner", label: "Rental owner" },
              { value: "space_owner", label: "Space owner" },
              { value: "business_owner", label: "Business owner" },
            ],
          },
        ]}
        renderBulkActions={
          allows("users.restrict")
            ? (rows) => (
                <Button size="sm" variant="outline" onClick={() => setBulk(rows)}>
                  Restrict {rows.length} account{rows.length === 1 ? "" : "s"}
                </Button>
              )
            : undefined
        }
      />

      <ActionDialog
        open={bulk !== null}
        onOpenChange={(open) => {
          if (!open) setBulk(null);
        }}
        title={bulk && bulk.length === 1 ? "Restrict this account" : `Restrict ${bulk?.length ?? 0} accounts`}
        record={bulk?.map((row) => row.name).join(", ") ?? ""}
        consequence="Each account keeps its data and sessions but cannot start new bookings, orders or listings."
        confirmLabel="Restrict accounts"
        isPending={updateStatus.isPending}
        error={updateStatus.error ? updateStatus.error.message : null}
        onConfirm={({ reason }) => {
          const rows = bulk ?? [];
          for (const row of rows) updateStatus.mutate({ id: row.id, status: "restricted", reason });
          setBulk(null);
          toast.success(`${rows.length} account${rows.length === 1 ? "" : "s"} restricted`, {
            description: "Recorded in the audit log.",
          });
        }}
      />
    </>
  );
}

function UserDetail({
  userId,
  onClose,
  onAction,
}: {
  userId: string | null;
  onClose: () => void;
  onAction: (action: PendingAction) => void;
}) {
  const detail = useAdminUser(userId);
  const { allows } = usePermissions();
  const user = detail.data?.user;

  return (
    <DetailSheet
      open={Boolean(userId)}
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
      title={user?.name ?? "Loading user"}
      subtitle={user ? `${user.id} · ${user.phone} · ${user.city}` : undefined}
      footer={
        user ? (
          <div className="flex flex-wrap gap-2">
            {allows("users.reset_mfa") ? (
              <Button variant="outline" size="sm" onClick={() => onAction({ kind: "reset_mfa", user })}>
                Reset MFA
              </Button>
            ) : null}
            {allows("users.recommend_ban") && user.status !== "banned" ? (
              <Button variant="outline" size="sm" onClick={() => onAction({ kind: "recommend_ban", user })}>
                Recommend ban
              </Button>
            ) : null}
            {allows("users.ban") && user.status !== "banned" ? (
              <Button variant="destructive" size="sm" onClick={() => onAction({ kind: "ban", user })}>
                Ban permanently
              </Button>
            ) : null}
          </div>
        ) : null
      }
    >
      {detail.isPending ? (
        <p className="text-body-sm text-ink-muted">Loading the full account…</p>
      ) : !user ? (
        <p className="text-body-sm text-ink-muted">This account could not be loaded.</p>
      ) : (
        <>
          <section className="flex flex-col gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <StatusBadge status={user.status} />
              {user.roles.map((role) => (
                <Badge key={role} tone="outline" size="sm">
                  {role.replaceAll("_", " ")}
                </Badge>
              ))}
            </div>
            <dl>
              <DetailRow label="Email">{user.email ?? "Not provided"}</DetailRow>
              <DetailRow label="Integrity score">{formatIntegrityScore(user.integrity_score)}</DetailRow>
              <DetailRow label="Bookings / orders">
                {user.bookings} / {user.orders}
              </DetailRow>
              <DetailRow label="Lifetime spend">{formatKobo(user.spend_kobo)}</DetailRow>
              <DetailRow label="Last seen">{formatDateTime(user.last_seen_at)}</DetailRow>
            </dl>
          </section>

          <DetailBlock title="Verification">
            <ul className="flex flex-col gap-1 text-body-sm">
              <li className="flex items-center justify-between">
                <span>Phone</span>
                <Badge tone={user.phone_verified ? "success" : "warning"} size="sm">
                  {user.phone_verified ? "Verified" : "Unverified"}
                </Badge>
              </li>
              <li className="flex items-center justify-between">
                <span>Identity</span>
                <Badge tone={user.id_verified ? "success" : "warning"} size="sm">
                  {user.id_verified ? "Verified" : "Not verified"}
                </Badge>
              </li>
              <li className="flex items-center justify-between">
                <span>Business</span>
                <Badge tone={user.business_verified ? "success" : "neutral"} size="sm">
                  {user.business_verified ? "Verified" : "Not applicable"}
                </Badge>
              </li>
              <li className="flex items-center justify-between">
                <span>MFA</span>
                <Badge tone={user.mfa_enabled ? "success" : "danger"} size="sm">
                  {user.mfa_enabled ? "On" : "Off"}
                </Badge>
              </li>
            </ul>
          </DetailBlock>

          <DetailBlock title="Flags">
            {user.flags.length === 0 ? (
              <p className="text-[12px] text-ink-muted">No flags on this account.</p>
            ) : (
              <ul className="flex flex-wrap gap-1">
                {user.flags.map((flag) => (
                  <li key={flag}>
                    <Badge tone="warning" size="sm">
                      {flag.replaceAll("_", " ")}
                    </Badge>
                  </li>
                ))}
              </ul>
            )}
            {user.note ? <p className="mt-1 text-[12px] text-ink-muted">{user.note}</p> : null}
          </DetailBlock>

          <DetailBlock title="Sessions">
            <ul className="flex flex-col gap-1.5">
              {(detail.data?.sessions ?? []).map((session) => (
                <li key={session.id} className="rounded-md border border-line px-2 py-1.5 text-[12px]">
                  <p className="font-medium text-ink">
                    {session.device} · {session.city}
                  </p>
                  <p className="text-ink-muted">
                    {session.ip} · {session.active ? "Active now" : `Last active ${formatRelative(session.last_active_at)}`}
                    {session.mfa ? " · MFA" : " · no MFA"}
                  </p>
                </li>
              ))}
            </ul>
          </DetailBlock>

          <DetailBlock title="Recent activity">
            <ul className="flex flex-col gap-1.5">
              {(detail.data?.activity ?? []).slice(0, 8).map((entry) => (
                <li key={entry.id} className="text-[12px]">
                  <p className="font-medium text-ink">{entry.label}</p>
                  <p className="text-ink-muted">
                    {formatDateTime(entry.at)} · {entry.detail}
                  </p>
                </li>
              ))}
            </ul>
          </DetailBlock>

          {allows("users.restrict") || allows("users.suspend") ? (
            <DetailBlock title="Change access">
              <div className="flex flex-wrap gap-2">
                {user.status === "restricted" || user.status === "suspended" ? (
                  <Button variant="outline" size="sm" onClick={() => onAction({ kind: "restore", user })}>
                    Restore to active
                  </Button>
                ) : null}
                {allows("users.restrict") && user.status === "active" ? (
                  <Button variant="outline" size="sm" onClick={() => onAction({ kind: "restrict", user })}>
                    Restrict
                  </Button>
                ) : null}
                {allows("users.suspend") && user.status !== "suspended" && user.status !== "banned" ? (
                  <Button variant="outline" size="sm" onClick={() => onAction({ kind: "suspend", user })}>
                    Suspend for 7 days
                  </Button>
                ) : null}
              </div>
            </DetailBlock>
          ) : null}
        </>
      )}
    </DetailSheet>
  );
}

export function UsersSection() {
  const { scopeCity } = usePermissions();
  const [selected, setSelected] = useState<string | null>(null);
  const [action, setAction] = useState<PendingAction | null>(null);
  const updateStatus = useUpdateUserStatus();
  const resetMfa = useResetMfa();
  const recommendBan = useRecommendBan();

  const copy = action ? COPY[action.kind] : null;
  const pending = updateStatus.isPending || resetMfa.isPending || recommendBan.isPending;
  const error = updateStatus.error ?? resetMfa.error ?? recommendBan.error;

  const close = () => setAction(null);

  const confirm = ({ reason, typedName }: { reason: string; typedName?: string }) => {
    if (!action) return;
    const done = () => {
      toast.success(`${action.user.name}: ${copy?.confirm.toLowerCase()} recorded`, {
        description: "The audit log has the reason.",
      });
      close();
      setSelected(null);
    };
    const fail = (message: string) => toast.error("That action did not go through", { description: message });

    if (action.kind === "reset_mfa") {
      resetMfa.mutate(
        { id: action.user.id, reason },
        { onSuccess: done, onError: (err) => fail(err.message) },
      );
      return;
    }
    if (action.kind === "recommend_ban") {
      recommendBan.mutate(
        { id: action.user.id, reason },
        { onSuccess: done, onError: (err) => fail(err.message) },
      );
      return;
    }

    const status = action.kind === "ban" ? "banned" : action.kind === "suspend" ? "suspended" : action.kind === "restrict" ? "restricted" : "active";
    const auditReason =
      action.kind === "ban" && typedName ? `${reason} (typed confirmation: ${typedName})` : reason;

    updateStatus.mutate(
      { id: action.user.id, status, reason: auditReason },
      {
        onSuccess: () => {
          done();
          if (action.kind === "restrict") {
            toast.success(`${action.user.name} restricted`, {
              description: "Wrong call? Undo puts the account back to active.",
              action: {
                label: "Undo",
                onClick: () =>
                  updateStatus.mutate({
                    id: action.user.id,
                    status: "active",
                    reason: "Undo of a restrict applied moments earlier from the users table",
                  }),
              },
            });
          }
        },
        onError: (err) => fail(err.message),
      },
    );
  };

  return (
    <AdminSection
      title="Users"
      description="Every account in Calabar and Uyo, with the verification, integrity and access history that decides what they can do."
    >
      <UsersTable onOpen={(user) => setSelected(user.id)} city={scopeCity} />

      <UserDetail userId={selected} onClose={() => setSelected(null)} onAction={(next) => setAction(next)} />

      <ActionDialog
        open={action !== null}
        onOpenChange={(open) => {
          if (!open) close();
        }}
        title={copy?.title ?? ""}
        record={action ? `${action.user.name} · ${action.user.id} · currently ${action.user.status}` : ""}
        consequence={copy?.consequence ?? ""}
        confirmLabel={copy?.confirm ?? "Confirm"}
        requireTypedName={action?.kind === "ban" ? action.user.name : undefined}
        isPending={pending}
        error={action ? (error?.message ?? null) : null}
        onConfirm={confirm}
      />
    </AdminSection>
  );
}

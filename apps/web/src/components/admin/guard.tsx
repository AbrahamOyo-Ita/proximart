"use client";

import type { ReactNode } from "react";
import { ShieldAlert } from "lucide-react";
import { STAFF_ROLE_LABELS, type Permission } from "@proximart/shared";
import { usePermissions } from "@/features/admin/queries";

/**
 * A direct link is still a door.
 *
 * The sidebar hides what a role cannot use; this makes sure typing the URL does
 * not open it either. Nothing renders — not a disabled button, not a blurred
 * table.
 */
export function PermissionGate({ permission, children }: { permission: Permission; children: ReactNode }) {
  const { allows, role } = usePermissions();

  if (allows(permission)) return <>{children}</>;

  return (
    <div
      data-testid="permission-denied"
      role="alert"
      className="mx-auto flex max-w-lg flex-col items-start gap-3 rounded-lg border border-line bg-surface p-5"
    >
      <span className="flex size-9 items-center justify-center rounded-full bg-warning-soft text-warning-ink">
        <ShieldAlert aria-hidden="true" className="size-4" />
      </span>
      <div>
        <h1 className="text-h3 font-semibold text-ink">This area is not open to {STAFF_ROLE_LABELS[role]}</h1>
        <p className="mt-1 text-body-sm text-ink-muted">
          Access is decided by the staff permission table, not by the link. Ask an Admin if you need this for a case, or
          open the section your role does own.
        </p>
      </div>
    </div>
  );
}

"use client";

import { AuditSection } from "@/components/admin/sections/audit";
import { PermissionGate } from "@/components/admin/guard";

export default function AdminPage() {
  return (
    <PermissionGate permission="audit.view">
      <AuditSection />
    </PermissionGate>
  );
}

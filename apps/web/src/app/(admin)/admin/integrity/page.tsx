"use client";

import { IntegritySection } from "@/components/admin/sections/integrity";
import { PermissionGate } from "@/components/admin/guard";

export default function AdminPage() {
  return (
    <PermissionGate permission="integrity.view">
      <IntegritySection />
    </PermissionGate>
  );
}

"use client";

import { FreeTierSection } from "@/components/admin/sections/free-tier";
import { PermissionGate } from "@/components/admin/guard";

export default function AdminPage() {
  return (
    <PermissionGate permission="free_tier.view">
      <FreeTierSection />
    </PermissionGate>
  );
}

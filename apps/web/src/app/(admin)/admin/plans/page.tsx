"use client";

import { PlansSection } from "@/components/admin/sections/plans";
import { PermissionGate } from "@/components/admin/guard";

export default function AdminPage() {
  return (
    <PermissionGate permission="plans.edit">
      <PlansSection />
    </PermissionGate>
  );
}

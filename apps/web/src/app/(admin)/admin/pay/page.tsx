"use client";

import { PaySection } from "@/components/admin/sections/pay";
import { PermissionGate } from "@/components/admin/guard";

export default function AdminPage() {
  return (
    <PermissionGate permission="pay.view">
      <PaySection />
    </PermissionGate>
  );
}

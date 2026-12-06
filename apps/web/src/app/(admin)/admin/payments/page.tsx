"use client";

import { PaymentsSection } from "@/components/admin/sections/payments";
import { PermissionGate } from "@/components/admin/guard";

export default function AdminPage() {
  return (
    <PermissionGate permission="payments.view">
      <PaymentsSection />
    </PermissionGate>
  );
}

"use client";

import { CatalogSection } from "@/components/admin/sections/catalog";
import { PermissionGate } from "@/components/admin/guard";

export default function AdminPage() {
  return (
    <PermissionGate permission="catalog.edit">
      <CatalogSection />
    </PermissionGate>
  );
}

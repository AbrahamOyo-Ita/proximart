import { Suspense } from "react";
import { AdminShell } from "@/components/admin/shell";

/**
 * Admin lives outside the customer shell on purpose: different navigation,
 * different density, and no "Pay" tab to tap by accident.
 *
 * The console reads filters from the URL, so every page renders inside a
 * suspense boundary — the shell paints first, the queue fills in.
 */
export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <AdminShell>
      <Suspense fallback={<div className="h-72 animate-pulse rounded-lg bg-surface-muted" aria-hidden="true" />}>
        {children}
      </Suspense>
    </AdminShell>
  );
}

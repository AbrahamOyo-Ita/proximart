import { Logo } from "@/components/layout/logo";
import Link from "next/link";

/**
 * Admin lives outside the customer shell on purpose: different navigation,
 * different density, and no "Pay" tab to tap by accident.
 */
export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-dvh bg-canvas">
      <header className="border-b border-line bg-surface">
        <div className="pm-container flex h-[var(--header-height)] items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <Link href="/admin" aria-label="Proximart admin">
              <Logo />
            </Link>
            <span className="rounded-full bg-beige px-2 py-0.5 text-caption font-medium text-brand">
              Admin
            </span>
          </div>
          <Link
            href="/home"
            className="inline-flex h-11 items-center rounded-md border border-line-strong px-3 text-body-sm font-medium text-ink hover:bg-surface-muted"
          >
            Back to app
          </Link>
        </div>
      </header>
      <main id="main" className="pm-container py-6">
        {children}
      </main>
    </div>
  );
}

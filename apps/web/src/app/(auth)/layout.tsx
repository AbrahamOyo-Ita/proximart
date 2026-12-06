import { Logo } from "@/components/layout/logo";
import { BrandPanel } from "@/components/auth/brand-panel";
import Link from "next/link";

/**
 * Auth screens share one frame: the form on the left, a calm brand panel with
 * sample testimonials on the right from 1024px up, one column on phones. No
 * header nav, no footer links — nothing to click away by accident.
 */
export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="grid min-h-dvh bg-canvas lg:grid-cols-[minmax(0,1fr)_minmax(420px,46%)]">
      <div className="flex flex-col">
        <header className="flex h-[var(--header-height)] items-center justify-between px-4 sm:px-8">
          <Link
            href="/"
            aria-label="Proximart home"
            className="rounded-sm focus-visible:focus-ring focus-visible:outline-none"
          >
            <Logo />
          </Link>
          <Link
            href="/"
            className="inline-flex h-11 items-center rounded-sm px-2 text-body-sm font-medium text-ink-muted hover:text-ink focus-visible:focus-ring focus-visible:outline-none"
          >
            Back to Proximart
          </Link>
        </header>

        <main id="main" className="flex flex-1 items-start justify-center px-4 pt-2 pb-12 sm:px-8">
          <div className="w-full max-w-[440px]">{children}</div>
        </main>
      </div>

      <BrandPanel />
    </div>
  );
}

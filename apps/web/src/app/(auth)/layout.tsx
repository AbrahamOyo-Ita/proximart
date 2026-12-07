import { Logo } from "@/components/layout/logo";
import { BrandPanel } from "@/components/auth/brand-panel";
import Link from "next/link";

/**
 * Auth screens share one frame: the form on the left with room to breathe, a
 * deep-teal brand panel inset on the right from 1024px up, one column on
 * phones. No header nav, no footer links — nothing to click away by accident.
 */
export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="grid min-h-dvh bg-canvas lg:grid-cols-[minmax(0,1fr)_minmax(460px,48%)]">
      <div className="flex min-h-dvh flex-col">
        <header className="flex h-[var(--header-height)] items-center justify-between px-5 sm:px-10">
          <Link
            href="/"
            aria-label="Proximart home"
            className="rounded-sm focus-visible:focus-ring focus-visible:outline-none"
          >
            <Logo />
          </Link>
          <Link
            href="/"
            className="inline-flex h-11 items-center rounded-full px-3 text-body-sm font-medium text-ink-muted transition-colors duration-[var(--duration-fast)] hover:bg-surface-muted hover:text-ink focus-visible:focus-ring focus-visible:outline-none"
          >
            Back to Proximart
          </Link>
        </header>

        <main
          id="main"
          className="flex flex-1 items-start justify-center px-5 pt-6 pb-16 sm:items-center sm:px-10 sm:pt-0"
        >
          <div className="w-full max-w-[420px]">{children}</div>
        </main>

        <footer className="hidden px-10 pb-8 text-caption text-ink-muted sm:block">
          © Proximart · Calabar &amp; Uyo · Preview build, demo data only
        </footer>
      </div>

      <BrandPanel />
    </div>
  );
}

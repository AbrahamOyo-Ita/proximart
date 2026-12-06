import { Logo } from "@/components/layout/logo";
import Link from "next/link";

/**
 * Auth screens share one calm frame: brand at the top, a single card, a way back
 * to the public site. No header, no footer links, no distractions.
 */
export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-dvh flex-col bg-canvas">
      <header className="pm-container flex h-[var(--header-height)] items-center justify-between">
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
      <main id="main" className="flex flex-1 items-start justify-center px-4 py-6 sm:py-12">
        <div className="w-full max-w-[440px]">{children}</div>
      </main>
    </div>
  );
}

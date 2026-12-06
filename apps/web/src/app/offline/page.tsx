import { OfflineIllustration } from "@proximart/ui";
import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "You are offline",
  description: "Proximart works offline for pages you have already visited.",
};

/**
 * Precached offline page. Serwist serves this for any document navigation that
 * fails, so a dead network never shows the browser's own error screen.
 */
export default function OfflinePage() {
  return (
    <main
      id="main"
      className="flex min-h-dvh flex-col items-center justify-center gap-4 bg-canvas px-6 py-12 text-center"
    >
      <OfflineIllustration className="w-52" />
      <h1 className="text-h2 font-semibold text-ink">You are offline</h1>
      <p className="max-w-md text-body text-pretty text-ink-muted">
        Pages you have already opened still work. Anything that needs fresh data — new listings,
        prices, payments — will wait until you are back.
      </p>
      <Link
        href="/"
        className="inline-flex h-12 items-center rounded-md bg-brand px-5 text-body font-medium text-white hover:bg-teal-500 focus-visible:focus-ring-inverse focus-visible:outline-none"
      >
        Try again
      </Link>
      <p className="text-caption text-ink-muted">Nothing you did was lost.</p>
    </main>
  );
}

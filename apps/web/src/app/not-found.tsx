import { NoResultsIllustration } from "@proximart/ui";
import Link from "next/link";

export default function NotFound() {
  return (
    <main
      id="main"
      className="flex min-h-dvh flex-col items-center justify-center gap-4 bg-canvas px-6 py-12 text-center"
    >
      <NoResultsIllustration className="w-52" />
      <p className="text-caption font-medium tracking-wide text-ink-muted uppercase">404</p>
      <h1 className="text-h2 font-semibold text-ink">We could not find that page</h1>
      <p className="max-w-md text-body text-pretty text-ink-muted">
        The link may be old, or the listing may have been taken down. Everything on Proximart is one
        search away.
      </p>
      <div className="flex flex-wrap items-center justify-center gap-2">
        <Link
          href="/"
          className="inline-flex h-12 items-center rounded-md bg-brand px-5 text-body font-medium text-white hover:bg-teal-500 focus-visible:focus-ring-inverse focus-visible:outline-none"
        >
          Go home
        </Link>
        <Link
          href="/explore"
          className="inline-flex h-12 items-center rounded-md border border-line-strong bg-surface px-5 text-body font-medium text-ink hover:bg-surface-muted focus-visible:focus-ring focus-visible:outline-none"
        >
          Browse Proximart
        </Link>
      </div>
    </main>
  );
}

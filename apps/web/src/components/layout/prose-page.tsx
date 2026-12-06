import Link from "next/link";

/**
 * A calm reading page for help, terms and privacy. One column, 68ch, no
 * decoration — the content is the design.
 */
export function ProsePage({
  eyebrow,
  title,
  intro,
  updated,
  children,
}: {
  eyebrow: string;
  title: string;
  intro: string;
  updated?: string;
  children: React.ReactNode;
}) {
  return (
    <article className="pm-container py-8 md:py-12">
      <div className="mx-auto flex max-w-[68ch] flex-col gap-6">
        <header className="flex flex-col gap-2 border-b border-line pb-5">
          <p className="text-caption font-medium tracking-wide text-ink-muted uppercase">{eyebrow}</p>
          <h1 className="text-h1 font-semibold text-balance text-ink">{title}</h1>
          <p className="text-body-lg text-pretty text-ink-muted">{intro}</p>
          {updated ? <p className="text-caption text-ink-muted">Last updated {updated}</p> : null}
        </header>
        <div className="flex flex-col gap-5 text-body leading-relaxed text-ink-muted [&_a]:rounded-sm [&_a]:font-medium [&_a]:text-brand [&_a]:underline [&_a]:underline-offset-2 [&_a:focus-visible]:focus-ring [&_a:focus-visible]:outline-none [&_h2]:text-h3 [&_h2]:font-semibold [&_h2]:text-ink [&_li]:mt-1 [&_strong]:font-semibold [&_strong]:text-ink [&_ul]:list-disc [&_ul]:pl-5">
          {children}
        </div>
        <footer className="border-t border-line pt-4 text-caption text-ink-muted">
          Questions?{" "}
          <Link href="/help">Read the Help Centre</Link> or email{" "}
          <a href="mailto:support@proximart.ng">support@proximart.ng</a>.
        </footer>
      </div>
    </article>
  );
}

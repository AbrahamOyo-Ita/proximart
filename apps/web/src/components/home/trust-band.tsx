import { BadgeCheck, RefreshCcw, ShieldCheck, Wallet } from "lucide-react";
import type { ReactNode } from "react";

const PILLARS: { title: string; body: string; icon: ReactNode }[] = [
  {
    title: "Badges that say what was checked",
    body: "Phone, ID, business, category and field checks — each one explained. A badge means we verified a fact, not that we promise perfection.",
    icon: <BadgeCheck />,
  },
  {
    title: "An Integrity Score you can read",
    body: "0 to 100, built from completed jobs, verified reviews, response time and how disputes were resolved. Tap it any time to see the breakdown.",
    icon: <ShieldCheck />,
  },
  {
    title: "Pay inside Proximart",
    body: "Your money is held until the job is done or the item arrives. Pay outside the app and the Resolution Centre cannot help you.",
    icon: <Wallet />,
  },
  {
    title: "A Resolution Centre that answers",
    body: "Open a dispute with photos and messages attached. Most cases close in under 72 hours, with the money returned where fault is found.",
    icon: <RefreshCcw />,
  },
];

/** The trust story, on the beige band. This is the brand's core claim. */
export function TrustBand() {
  return (
    <section className="my-6 md:my-10" aria-labelledby="trust-heading">
      <div className="pm-container">
        <div className="rounded-xl bg-beige px-5 py-8 md:px-10 md:py-12">
          <div className="flex max-w-2xl flex-col gap-2">
            <span className="inline-flex w-fit items-center gap-1.5 rounded-full bg-surface px-2.5 py-1 text-caption font-medium text-brand">
              Trust is the product
            </span>
            <h2 id="trust-heading" className="text-h2 font-semibold text-balance text-ink">
              Anyone can post a listing. Not everyone can keep a score.
            </h2>
            <p className="text-body text-pretty text-ink-muted">
              Every account on Proximart carries a public history: what we verified, how jobs ended,
              and what happened when something went wrong.
            </p>
          </div>

          <ul className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {PILLARS.map((pillar) => (
              <li key={pillar.title} className="flex flex-col gap-2 rounded-lg bg-surface/70 p-4">
                <span
                  aria-hidden="true"
                  className="flex size-9 items-center justify-center rounded-md bg-brand text-white [&_svg]:size-4.5"
                >
                  {pillar.icon}
                </span>
                <h3 className="text-body-sm font-semibold text-ink">{pillar.title}</h3>
                <p className="text-caption leading-relaxed text-ink-muted">{pillar.body}</p>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}

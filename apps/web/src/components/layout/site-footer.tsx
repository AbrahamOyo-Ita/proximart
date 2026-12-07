import Link from "next/link";
import { ArrowRight, AtSign, Camera, MessageCircle } from "lucide-react";
import { Logo } from "./logo";

const COLUMNS: { title: string; links: { label: string; href: string }[] }[] = [
  {
    title: "Explore",
    links: [
      { label: "Professionals", href: "/explore?tab=professionals" },
      { label: "Stores", href: "/explore?tab=stores" },
      { label: "Buy & sell", href: "/explore?tab=used" },
      { label: "Rentals", href: "/explore?tab=rentals" },
      { label: "Spaces", href: "/explore?tab=spaces" },
    ],
  },
  {
    title: "Trust",
    links: [
      { label: "How we keep you safe", href: "/#safety" },
      { label: "Resolution Centre", href: "/help" },
      { label: "Help Centre", href: "/help" },
      { label: "Integrity Score", href: "/design#integrity" },
    ],
  },
  {
    title: "Earn",
    links: [
      { label: "Become a provider", href: "/sign-up?role=professional" },
      { label: "Open a store", href: "/sign-up?role=vendor" },
      { label: "Host a space", href: "/sign-up?role=host" },
      { label: "Sell an item", href: "/sign-up?role=seller" },
    ],
  },
  {
    title: "Company",
    links: [
      { label: "Terms of use", href: "/terms" },
      { label: "Privacy notice", href: "/privacy" },
      { label: "Design system", href: "/design" },
      { label: "Create an account", href: "/sign-up" },
    ],
  },
];

/**
 * The footer carries the promises people look for before they trust a
 * marketplace: who you can talk to, what happens when a job goes wrong, and how
 * to earn here. It opens with one large closing line, set like the hero.
 * Social channels are shown disabled with the reason — an icon that goes
 * nowhere would be worse than no icon.
 */
export function SiteFooter() {
  return (
    <footer className="pm-print-hide border-t border-line bg-canvas">
      <div className="pm-container pt-14 pb-10 md:pt-20">
        <div className="flex flex-col gap-6 border-b border-line pb-12 md:flex-row md:items-end md:justify-between md:pb-16">
          <p className="max-w-[18ch] text-display text-balance text-ink">
            Everything near you. <span className="text-ink-muted">Checked.</span>
          </p>
          <Link
            href="/sign-up"
            className="group inline-flex h-12 w-fit shrink-0 items-center gap-2 rounded-full bg-brand px-6 text-body font-medium text-white transition-colors duration-[var(--duration-fast)] hover:bg-teal-500 focus-visible:focus-ring-inverse focus-visible:outline-none active:bg-brand-pressed"
          >
            Create your account
            <ArrowRight
              aria-hidden="true"
              className="size-4 transition-transform duration-[var(--duration-fast)] group-hover:translate-x-0.5 motion-reduce:transform-none"
              strokeWidth={1.75}
            />
          </Link>
        </div>

        <div className="grid gap-10 pt-12 sm:grid-cols-2 md:grid-cols-[1.4fr_repeat(4,minmax(0,1fr))] md:gap-8">
          <div className="flex flex-col gap-4 sm:col-span-2 md:col-span-1">
            <Link
              href="/"
              className="w-fit rounded-sm focus-visible:focus-ring focus-visible:outline-none"
              aria-label="Proximart home"
            >
              <Logo />
            </Link>
            <p className="max-w-xs text-body-sm text-pretty text-ink-muted">
              One account for services, shopping, rentals, spaces and bills — built for Calabar and
              Uyo, one verified provider at a time.
            </p>
            <div className="flex flex-col gap-1 text-body-sm text-ink-muted">
              <p>Calabar, Cross River State</p>
              <p>Uyo, Akwa Ibom State</p>
              <p>More cities soon</p>
            </div>
          </div>

          {COLUMNS.map((column) => (
            <nav key={column.title} aria-label={column.title} className="flex flex-col gap-3">
              <h2 className="pm-eyebrow text-ink-muted">{column.title}</h2>
              <ul className="flex flex-col">
                {renderLinks(column)}
              </ul>
            </nav>
          ))}
        </div>

        <div className="mt-12 flex flex-col gap-4 border-t border-line pt-6 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-2">
            <span className="text-caption text-ink-muted">Follow</span>
            <ul className="flex items-center gap-1">
              {[Camera, AtSign, MessageCircle].map((Icon, index) => (
                <li key={index}>
                  <button
                    type="button"
                    disabled
                    aria-label="Social channels open at public launch"
                    title="Social channels open at public launch"
                    className="flex size-11 cursor-not-allowed items-center justify-center rounded-full text-ink-muted/50"
                  >
                    <Icon aria-hidden="true" className="size-4" strokeWidth={1.75} />
                  </button>
                </li>
              ))}
            </ul>
            <span className="text-caption text-ink-muted">Channels open at launch</span>
          </div>

          <div className="flex flex-col gap-1 text-caption text-ink-muted sm:items-end">
            <p>© Proximart. Prices in Naira (₦).</p>
            <p>Preview build: all listings are demo data and real payments are not enabled.</p>
          </div>
        </div>
      </div>
    </footer>
  );
}

function renderLinks(column: (typeof COLUMNS)[number]) {
  return column.links.map((link) => (
    <li key={`${column.title}-${link.href}-${link.label}`}>
      <Link
        href={link.href}
        className="inline-flex min-h-11 items-center rounded-sm text-body-sm text-ink transition-colors duration-[var(--duration-fast)] hover:text-brand focus-visible:focus-ring focus-visible:outline-none"
      >
        {link.label}
      </Link>
    </li>
  ));
}

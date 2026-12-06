import Link from "next/link";
import { AtSign, Camera, MessageCircle } from "lucide-react";
import { LogoMark } from "./logo";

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
 * to earn here. Social channels are shown disabled with the reason — an icon
 * that goes nowhere would be worse than no icon.
 */
export function SiteFooter() {
  return (
    <footer className="pm-print-hide mt-10 border-t border-line bg-surface">
      <div className="pm-container py-10">
        <div className="grid gap-8 md:grid-cols-[1.2fr_repeat(4,minmax(0,1fr))]">
          <div className="flex flex-col gap-3">
            <Link href="/" className="flex w-fit items-center gap-2.5" aria-label="Proximart home">
              <LogoMark />
              <span className="text-title font-bold tracking-tight text-brand">
                Proxi<span className="text-ink">mart</span>
              </span>
            </Link>
            <p className="max-w-xs text-body-sm text-pretty text-ink-muted">
              One account for services, shopping, rentals, spaces and bills — built for Calabar and
              Uyo, one verified provider at a time.
            </p>
            <div className="flex flex-col gap-1 text-caption text-ink-muted">
              <p>Calabar, Cross River State</p>
              <p>Uyo, Akwa Ibom State</p>
              <p className="text-ink-muted/80">More cities soon</p>
            </div>
          </div>

          {COLUMNS.map((column) => (
            <nav key={column.title} aria-label={column.title} className="flex flex-col gap-2">
              <h2 className="text-caption font-semibold tracking-wide text-ink uppercase">
                {column.title}
              </h2>
              <ul className="flex flex-col gap-1">
                {column.links.map((link) => (
                  <li key={`${column.title}-${link.href}-${link.label}`}>
                    <Link
                      href={link.href}
                      className="inline-flex min-h-9 items-center rounded-sm text-body-sm text-ink-muted hover:text-brand focus-visible:focus-ring focus-visible:outline-none"
                    >
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
          ))}
        </div>

        <div className="mt-8 flex flex-col gap-4 border-t border-line pt-6 sm:flex-row sm:items-center sm:justify-between">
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
                    className="flex size-9 cursor-not-allowed items-center justify-center rounded-full text-ink-muted/50"
                  >
                    <Icon aria-hidden="true" className="size-4" strokeWidth={1.75} />
                  </button>
                </li>
              ))}
            </ul>
            <span className="text-caption text-ink-muted/80">Channels open at launch</span>
          </div>

          <div className="flex flex-col gap-1 text-caption text-ink-muted sm:items-end">
            <p>© Proximart. Prices in Naira (₦).</p>
            <p className="text-ink-muted/80">
              Preview build: all listings are demo data and real payments are not enabled.
            </p>
          </div>
        </div>
      </div>
    </footer>
  );
}

import { LogoMark } from "./logo";
import Link from "next/link";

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
      { label: "Integrity Score", href: "/design#integrity" },
      { label: "Verification badges", href: "/design#verification" },
      { label: "Resolution Centre", href: "/account?tab=resolution" },
      { label: "Reviews policy", href: "/design#reviews" },
    ],
  },
  {
    title: "Cities",
    links: [
      { label: "Calabar", href: "/explore?city=calabar" },
      { label: "Uyo", href: "/explore?city=uyo" },
      { label: "Design system", href: "/design" },
    ],
  },
];

export function SiteFooter() {
  return (
    <footer className="mt-10 border-t border-line bg-surface">
      <div className="pm-container py-10">
        <div className="grid gap-8 md:grid-cols-[1.2fr_repeat(3,minmax(0,1fr))]">
          <div className="flex flex-col gap-3">
            <Link href="/" className="flex items-center gap-2.5" aria-label="Proximart home">
              <LogoMark />
              <span className="text-title font-bold tracking-tight text-brand">
                Proxi<span className="text-ink">mart</span>
              </span>
            </Link>
            <p className="max-w-xs text-body-sm text-ink-muted">
              One account for services, shopping, rentals, spaces and bills in Calabar and Uyo.
            </p>
            <p className="text-caption text-ink-muted">
              Calabar, Cross River State · Uyo, Akwa Ibom State
            </p>
          </div>

          {COLUMNS.map((column) => (
            <div key={column.title} className="flex flex-col gap-2">
              <h2 className="text-caption font-semibold tracking-wide text-ink uppercase">
                {column.title}
              </h2>
              <ul className="flex flex-col gap-1">
                {column.links.map((link) => (
                  <li key={link.href}>
                    <Link
                      href={link.href}
                      className="inline-flex min-h-9 items-center rounded-sm text-body-sm text-ink-muted hover:text-brand focus-visible:focus-ring focus-visible:outline-none"
                    >
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        <div className="mt-8 flex flex-col gap-2 border-t border-line pt-6 text-caption text-ink-muted sm:flex-row sm:items-center sm:justify-between">
          <p>© {new Date().getFullYear()} Proximart. Prices in Naira (₦).</p>
          <p>Preview build: all listings are demo data and real payments are not enabled.</p>
        </div>
      </div>
    </footer>
  );
}

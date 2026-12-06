import {
  ArrowUpRight,
  Building2,
  Camera,
  MapPin,
  Repeat2,
  Store,
  Wallet,
  Wrench,
} from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";

type Category = {
  label: string;
  description: string;
  href: string;
  icon: ReactNode;
  accent?: boolean;
};

const CATEGORIES: Category[] = [
  {
    label: "Book a professional",
    description: "Electricians, plumbers, cleaners, makeup artists",
    href: "/explore?tab=professionals",
    icon: <Wrench />,
  },
  {
    label: "Shop local stores",
    description: "Perfumes, fashion, shoes, electronics",
    href: "/explore?tab=stores",
    icon: <Store />,
  },
  {
    label: "Buy & sell used",
    description: "Pre-owned items from people near you",
    href: "/explore?tab=used",
    icon: <Repeat2 />,
  },
  {
    label: "Rent gear",
    description: "Cameras, lights, drones, generators",
    href: "/explore?tab=rentals",
    icon: <Camera />,
  },
  {
    label: "Book a space",
    description: "Short lets, event halls, studios",
    href: "/explore?tab=spaces",
    icon: <Building2 />,
  },
  {
    label: "Places nearby",
    description: "Hotels, lounges, pharmacies, hospitals",
    href: "/explore?tab=places",
    icon: <MapPin />,
  },
  {
    label: "Pay bills",
    description: "Airtime, data, light bill, TV",
    href: "/pay",
    icon: <Wallet />,
    accent: true,
  },
];

/**
 * The whole product in seven doors. Each tile is one link, a real 44px+ target,
 * and uses a lime marker on the one destination (Pay) we most want discovered.
 */
export function CategoryGrid() {
  return (
    <section className="pm-container py-4 md:py-8" aria-labelledby="categories-heading">
      <div className="mb-4 flex items-end justify-between gap-4">
        <div className="flex flex-col gap-1">
          <h2 id="categories-heading" className="text-h2 font-semibold text-ink">
            What do you need today?
          </h2>
          <p className="text-body-sm text-ink-muted">In Calabar and Uyo, six days a week.</p>
        </div>
      </div>

      <ul className="grid grid-cols-2 gap-2.5 sm:gap-3 lg:grid-cols-4">
        {CATEGORIES.map((category) => (
          <li key={category.href} className="min-w-0">
            <Link
              href={category.href}
              className="group flex h-full min-h-[112px] flex-col gap-3 rounded-lg border border-line bg-surface p-3.5 shadow-sm transition-[border-color,box-shadow,transform] duration-[var(--duration-base)] ease-out hover:-translate-y-0.5 hover:border-line-strong hover:shadow-md focus-visible:focus-ring focus-visible:outline-none motion-reduce:transform-none sm:p-4"
            >
              <span className="flex items-start justify-between gap-2">
                <span
                  aria-hidden="true"
                  className="flex size-10 items-center justify-center rounded-md bg-teal-50 text-brand [&_svg]:size-5"
                >
                  {category.icon}
                </span>
                <ArrowUpRight
                  aria-hidden="true"
                  className="size-4 text-ink-muted transition-transform duration-[var(--duration-fast)] group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                  strokeWidth={1.75}
                />
              </span>
              <span className="flex flex-col gap-0.5">
                <span className="text-body-sm font-semibold text-ink">{category.label}</span>
                <span className="text-caption leading-snug text-ink-muted">
                  {category.description}
                </span>
              </span>
              {category.accent ? (
                <span className="mt-auto text-[11px] font-medium text-accent">Instant top-up</span>
              ) : null}
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

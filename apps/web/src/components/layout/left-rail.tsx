"use client";

import { cn } from "@proximart/ui";
import { Heart, LifeBuoy, ShieldCheck } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Logo } from "./logo";
import { APP_NAV } from "./nav-items";
import { CitySwitcher } from "./city-switcher";
import { RoleSwitcher } from "@/components/workspace/role-switcher";

/**
 * Tablet and desktop navigation. The rail stays visible above 768px and the
 * page content is offset by its width, so the layout does not jump between
 * breakpoints.
 */
export function LeftRail() {
  const pathname = usePathname();

  return (
    <aside className="pm-print-hide fixed top-0 left-0 z-30 hidden h-dvh w-[var(--rail-width)] flex-col border-r border-line bg-surface md:flex">
      <div className="flex h-[var(--header-height)] items-center px-5">
        <Link
          href="/home"
          className="rounded-sm focus-visible:focus-ring focus-visible:outline-none"
          aria-label="Proximart home"
        >
          <Logo />
        </Link>
      </div>

      <div className="px-3 pb-2">
        <CitySwitcher />
      </div>

      <div className="px-3 pb-2">
        <RoleSwitcher />
      </div>

      <nav aria-label="Primary" className="flex-1 px-3 py-2">
        <ul className="flex flex-col gap-0.5">
          {APP_NAV.map((item) => {
            const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
            const Icon = item.icon;
            return (
              <li key={item.href}>
                <Link
                  href={item.href}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "flex min-h-11 items-center gap-3 rounded-md px-3 text-body font-medium",
                    "transition-colors duration-[var(--duration-fast)]",
                    "focus-visible:focus-ring focus-visible:outline-none",
                    active
                      ? "bg-teal-50 text-brand"
                      : "text-ink-muted hover:bg-surface-muted hover:text-ink",
                  )}
                >
                  <Icon aria-hidden="true" className="size-5" strokeWidth={active ? 2 : 1.75} />
                  {item.label}
                  {active ? (
                    <span aria-hidden="true" className="ml-auto h-5 w-1 rounded-full bg-lime-500" />
                  ) : null}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>

      <div className="flex flex-col gap-0.5 border-t border-line px-3 py-3">
        <Link
          href="/account?tab=saved"
          className="flex min-h-11 items-center gap-3 rounded-md px-3 text-body-sm text-ink-muted hover:bg-surface-muted hover:text-ink"
        >
          <Heart aria-hidden="true" className="size-5" strokeWidth={1.75} />
          Saved
        </Link>
        <Link
          href="/account?tab=resolution"
          className="flex min-h-11 items-center gap-3 rounded-md px-3 text-body-sm text-ink-muted hover:bg-surface-muted hover:text-ink"
        >
          <LifeBuoy aria-hidden="true" className="size-5" strokeWidth={1.75} />
          Resolution Centre
        </Link>
        <div className="mt-2 flex items-center gap-2 rounded-md bg-surface-muted px-3 py-2.5">
          <ShieldCheck
            aria-hidden="true"
            className="size-4 shrink-0 text-brand"
            strokeWidth={1.75}
          />
          <p className="text-caption leading-snug text-ink-muted">
            Pay inside Proximart to stay covered by the Resolution Centre.
          </p>
        </div>
      </div>
    </aside>
  );
}

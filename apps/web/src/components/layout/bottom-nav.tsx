"use client";

import { cn } from "@proximart/ui";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { APP_NAV } from "./nav-items";

/**
 * Phone tab bar. Five destinations, Pay raised in the centre because paying for
 * things is the most frequent action. The bar respects the iOS safe area and is
 * never hidden by the keyboard (it is fixed, not sticky).
 */
export function BottomNav() {
  const pathname = usePathname();

  return (
    <nav
      aria-label="Primary"
      className="pm-print-hide fixed inset-x-0 bottom-0 z-30 border-t border-line bg-surface pb-[env(safe-area-inset-bottom)] md:hidden"
    >
      <ul className="grid grid-cols-5">
        {APP_NAV.map((item) => {
          const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
          const Icon = item.icon;

          if (item.emphasis) {
            return (
              <li key={item.href} className="flex justify-center">
                <Link
                  href={item.href}
                  aria-current={active ? "page" : undefined}
                  className="-mt-5 flex w-full flex-col items-center gap-1 pb-1.5"
                >
                  <span
                    className={cn(
                      "flex size-14 items-center justify-center rounded-full border-4 border-surface shadow-md transition-colors",
                      active ? "bg-brand-pressed" : "bg-brand",
                    )}
                  >
                    <Icon aria-hidden="true" className="size-6 text-white" strokeWidth={1.75} />
                  </span>
                  <span
                    className={cn(
                      "text-caption font-medium",
                      active ? "text-brand" : "text-ink-muted",
                    )}
                  >
                    {item.label}
                  </span>
                </Link>
              </li>
            );
          }

          return (
            <li key={item.href}>
              <Link
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "flex min-h-[var(--tab-bar-height)] flex-col items-center justify-center gap-1 px-1",
                  "transition-colors duration-[var(--duration-fast)]",
                  active ? "text-brand" : "text-ink-muted hover:text-ink",
                )}
              >
                <span
                  className={cn(
                    "flex h-6 w-10 items-center justify-center rounded-full transition-colors",
                    active && "bg-teal-50",
                  )}
                >
                  <Icon aria-hidden="true" className="size-5" strokeWidth={active ? 2 : 1.75} />
                </span>
                <span className={cn("text-caption", active ? "font-semibold" : "font-medium")}>
                  {item.label}
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

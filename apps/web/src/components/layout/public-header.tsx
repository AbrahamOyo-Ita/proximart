"use client";

import { Kbd, cn } from "@proximart/ui";
import { Menu, Search as SearchIcon } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { CitySwitcher } from "./city-switcher";
import { Logo } from "./logo";
import { SearchOverlay } from "./search-overlay";
import { track } from "@/lib/analytics";

/**
 * Public header. Deliberately only four things: brand, location, search and
 * the two account actions. No Home / About / Services nav — the product is
 * entered through search and the categories on the page, not a menu bar.
 *
 * Phones: logo, search icon, Sign in. Everything else is behind the menu.
 */
export function PublicHeader({ className }: { className?: string }) {
  const [searchOpen, setSearchOpen] = useState(false);

  return (
    <>
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-[80] focus:rounded-sm focus:bg-surface focus:px-4 focus:py-2 focus:text-body focus:font-medium focus:text-brand focus:shadow-md"
      >
        Skip to content
      </a>

      <header className={cn("sticky top-0 z-40 border-b border-line bg-surface", className)}>
        <div className="pm-container flex h-[var(--header-height)] items-center gap-3">
          <Link
            href="/"
            className="rounded-sm focus-visible:focus-ring focus-visible:outline-none"
            aria-label="Proximart home"
          >
            <Logo />
          </Link>

          <div className="ml-2 hidden lg:block">
            <CitySwitcher />
          </div>

          <div className="ml-auto flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setSearchOpen(true);
                track({ name: "search_opened" });
              }}
              className={cn(
                "hidden h-11 items-center gap-2 rounded-full border border-line bg-surface-muted px-4 text-body-sm text-ink-muted md:flex",
                "w-56 justify-start hover:border-line-strong hover:bg-surface lg:w-72",
                "focus-visible:focus-ring focus-visible:outline-none",
              )}
            >
              <SearchIcon aria-hidden="true" className="size-4 shrink-0" strokeWidth={1.75} />
              <span className="flex-1 text-left">Search Proximart</span>
              <Kbd>⌘K</Kbd>
            </button>

            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              aria-label="Search Proximart"
              className="flex size-11 items-center justify-center rounded-full text-ink hover:bg-surface-muted focus-visible:focus-ring focus-visible:outline-none md:hidden"
            >
              <SearchIcon aria-hidden="true" className="size-5" strokeWidth={1.75} />
            </button>

            <a
              href="/sign-in"
              className={cn(
                "inline-flex h-11 items-center rounded-md px-3 text-body font-medium text-ink",
                "hover:bg-surface-muted focus-visible:focus-ring focus-visible:outline-none lg:px-4",
              )}
            >
              Sign in
            </a>
            <a
              href="/sign-up"
              className="hidden h-12 items-center rounded-md bg-brand px-5 text-body font-medium text-white shadow-sm hover:bg-teal-500 focus-visible:focus-ring-inverse focus-visible:outline-none active:bg-brand-pressed lg:inline-flex"
            >
              Create account
            </a>
          </div>
        </div>

        <div className="pm-container flex items-center gap-2 pb-2 lg:hidden">
          <CitySwitcher compact />
          <a
            href="/explore"
            className="flex h-11 items-center gap-1.5 rounded-full border border-line bg-surface px-3 text-body-sm text-ink hover:bg-surface-muted"
          >
            <Menu aria-hidden="true" className="size-4" strokeWidth={1.75} />
            Explore
          </a>
        </div>
      </header>

      <SearchOverlay open={searchOpen} onOpenChange={setSearchOpen} />
    </>
  );
}

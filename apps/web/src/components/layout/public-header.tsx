"use client";

import { Kbd, cn } from "@proximart/ui";
import { Search as SearchIcon } from "lucide-react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { CartButton } from "@/components/cart/cart-button";
import { CitySwitcher } from "./city-switcher";
import { Logo } from "./logo";
import { track } from "@/lib/analytics";

/** The palette is a separate chunk: nobody pays for it until they search. */
const SearchCommand = dynamic(
  () => import("@/components/search/search-command").then((mod) => mod.SearchCommand),
  { ssr: false },
);

/**
 * Public header — the marketplace header, not a website menu.
 *
 * Brand, city, search and the two account actions. Nothing else: Home, About and
 * Services live in the footer, where they belong.
 *
 * On the home page the header starts transparent over the hero and gains a
 * surface, hairline and shadow-sm after 24px of scroll. Every other public page
 * starts in the solid state so text never floats over content.
 */
export function PublicHeader({ className }: { className?: string }) {
  const pathname = usePathname();
  const isHome = pathname === "/";
  const [scrolled, setScrolled] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const solid = scrolled || !isHome;

  return (
    <>
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-[80] focus:rounded-sm focus:bg-surface focus:px-4 focus:py-2 focus:text-body focus:font-medium focus:text-brand focus:shadow-md"
      >
        Skip to content
      </a>

      <header
        data-solid={solid ? "true" : "false"}
        className={cn(
          "sticky top-0 z-40 border-b transition-[background-color,border-color,box-shadow] duration-[var(--duration-base)] ease-out",
          solid
            ? "border-line bg-surface shadow-sm"
            : "border-transparent bg-transparent",
          className,
        )}
      >
        <div className="pm-container flex h-[var(--header-height)] items-center gap-2 sm:gap-3">
          <Link
            href="/"
            className="shrink-0 rounded-sm focus-visible:focus-ring focus-visible:outline-none"
            aria-label="Proximart home"
          >
            <Logo />
          </Link>

          <div className="ml-1 hidden lg:block">
            <CitySwitcher />
          </div>

          <div className="ml-auto flex items-center gap-1.5 sm:gap-2">
            <button
              type="button"
              onClick={() => {
                setSearchOpen(true);
                track({ name: "search_opened" });
              }}
              onKeyDown={(event) => {
                if (event.key.length === 1 && !event.metaKey && !event.ctrlKey) {
                  event.preventDefault();
                  setSearchOpen(true);
                }
              }}
              className={cn(
                "hidden h-11 items-center gap-2 rounded-full border border-line bg-surface px-4 text-body-sm text-ink-muted md:flex",
                "w-52 justify-start hover:border-line-strong lg:w-64",
                "focus-visible:focus-ring focus-visible:outline-none",
              )}
            >
              <SearchIcon aria-hidden="true" className="size-4 shrink-0" strokeWidth={1.75} />
              <span className="flex-1 text-left">Search Proximart</span>
              <Kbd>⌘K</Kbd>
            </button>

            <button
              type="button"
              onClick={() => {
                setSearchOpen(true);
                track({ name: "search_opened" });
              }}
              aria-label="Search Proximart"
              className="flex size-11 items-center justify-center rounded-full text-ink hover:bg-surface-muted focus-visible:focus-ring focus-visible:outline-none md:hidden"
            >
              <SearchIcon aria-hidden="true" className="size-5" strokeWidth={1.75} />
            </button>

            <CartButton />

            <Link
              href="/sign-in"
              className={cn(
                "inline-flex h-10 items-center rounded-md px-3 text-body-sm font-medium text-ink sm:h-11 sm:text-body",
                "hover:bg-surface-muted focus-visible:focus-ring focus-visible:outline-none",
              )}
            >
              Sign in
            </Link>

            <Link
              href="/sign-up"
              className="hidden h-11 items-center rounded-md bg-brand px-4 text-body font-medium text-white shadow-sm hover:bg-teal-500 focus-visible:focus-ring-inverse focus-visible:outline-none active:bg-brand-pressed lg:inline-flex"
            >
              Create account
            </Link>
          </div>
        </div>
      </header>

      {searchOpen ? <SearchCommand open onOpenChange={setSearchOpen} /> : null}
    </>
  );
}

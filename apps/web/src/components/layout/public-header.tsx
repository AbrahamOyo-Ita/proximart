"use client";

import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
  cn,
} from "@proximart/ui";
import { ChevronRight, Menu, Search as SearchIcon } from "lucide-react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { CartButton } from "@/components/cart/cart-button";
import { Logo } from "./logo";
import { track } from "@/lib/analytics";

/** The palette is a separate chunk: nobody pays for it until they search. */
const SearchCommand = dynamic(
  () => import("@/components/search/search-command").then((mod) => mod.SearchCommand),
  { ssr: false },
);

const NAV = [
  { label: "Home", href: "/" },
  { label: "Services", href: "/#services" },
  { label: "About", href: "/#about" },
  { label: "Help", href: "/help" },
] as const;

/**
 * Public header.
 *
 * Brand on the left, four plain destinations in the middle, account actions on
 * the right — a website's header, because the public site is where people
 * decide whether to trust us. Search and the cart stay as icon buttons so the
 * marketplace is one tap away. Below `md` the links fold into a menu.
 *
 * ⌘K / Ctrl+K opens search from anywhere on a public page.
 */
export function PublicHeader({ className }: { className?: string }) {
  const pathname = usePathname();
  const router = useRouter();
  const [searchOpen, setSearchOpen] = useState(false);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setSearchOpen(true);
        track({ name: "search_opened" });
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const openSearch = () => {
    setSearchOpen(true);
    track({ name: "search_opened" });
  };

  return (
    <>
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-[80] focus:rounded-sm focus:bg-surface focus:px-4 focus:py-2 focus:text-body focus:font-medium focus:text-brand focus:shadow-md"
      >
        Skip to content
      </a>

      <header
        className={cn(
          "pm-print-hide sticky top-0 z-40 border-b border-line bg-surface/90 backdrop-blur-xl supports-[backdrop-filter]:bg-surface/75",
          className,
        )}
      >
        <div className="pm-container grid h-[var(--header-height)] grid-cols-[auto_1fr_auto] items-center gap-3">
          <Link
            href="/"
            className="shrink-0 rounded-sm focus-visible:focus-ring focus-visible:outline-none"
            aria-label="Proximart home"
          >
            <Logo />
          </Link>

          <nav aria-label="Main" className="hidden justify-self-center lg:block">
            <ul className="flex items-center gap-1">
              {NAV.map((item) => {
                const current = item.href === pathname;
                return (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      aria-current={current ? "page" : undefined}
                      className={cn(
                        "relative inline-flex h-11 items-center px-3 text-body-sm transition-colors duration-[var(--duration-fast)] focus-visible:focus-ring focus-visible:outline-none",
                        current ? "font-medium text-ink" : "text-ink-muted hover:text-ink",
                      )}
                    >
                      {item.label}
                      {current ? (
                        <span
                          aria-hidden="true"
                          className="absolute inset-x-3 -bottom-[15px] h-0.5 rounded-full bg-ink"
                        />
                      ) : null}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </nav>

          <div className="col-start-3 flex items-center gap-1 sm:gap-1.5">
            <button
              type="button"
              onClick={openSearch}
              aria-label="Search Proximart"
              title="Search (⌘K)"
              className="flex size-11 items-center justify-center rounded-full text-ink transition-colors hover:bg-surface-muted focus-visible:focus-ring focus-visible:outline-none"
            >
              <SearchIcon aria-hidden="true" className="size-5" strokeWidth={1.75} />
            </button>

            <CartButton />

            <Link
              href="/sign-in"
              className="hidden h-10 items-center whitespace-nowrap rounded-full border border-line-strong/40 px-4 text-body-sm font-medium text-ink transition-colors duration-[var(--duration-fast)] hover:border-ink focus-visible:focus-ring focus-visible:outline-none sm:inline-flex"
            >
              Sign in
            </Link>

            <Link
              href="/sign-up"
              className="group hidden h-10 items-center whitespace-nowrap gap-1 rounded-full bg-ink pr-3 pl-4 text-body-sm font-medium text-surface shadow-sm transition-colors duration-[var(--duration-fast)] hover:bg-brand focus-visible:focus-ring focus-visible:outline-none sm:inline-flex"
            >
              Join now
              <ChevronRight
                aria-hidden="true"
                className="size-4 transition-transform duration-[var(--duration-fast)] group-hover:translate-x-0.5 motion-reduce:transform-none"
                strokeWidth={2}
              />
            </Link>

            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button
                  type="button"
                  aria-label="Open menu"
                  className="flex size-11 items-center justify-center rounded-full text-ink hover:bg-surface-muted focus-visible:focus-ring focus-visible:outline-none lg:hidden"
                >
                  <Menu aria-hidden="true" className="size-5" strokeWidth={1.75} />
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent className="min-w-60 rounded-xl p-1.5">
                {NAV.map((item) => (
                  <DropdownMenuItem key={item.href} onSelect={() => router.push(item.href)}>
                    {item.label}
                  </DropdownMenuItem>
                ))}
                <DropdownMenuSeparator />
                <DropdownMenuItem onSelect={() => router.push("/sign-in")}>Sign in</DropdownMenuItem>
                <DropdownMenuItem onSelect={() => router.push("/sign-up")}>
                  Join now — it is free
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>
      </header>

      {searchOpen ? <SearchCommand open onOpenChange={setSearchOpen} /> : null}
    </>
  );
}

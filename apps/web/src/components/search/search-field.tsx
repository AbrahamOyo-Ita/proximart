"use client";

import { Kbd, cn } from "@proximart/ui";
import { Search } from "lucide-react";
import dynamic from "next/dynamic";
import { useState } from "react";
import { useRotatingPhrase } from "@/hooks/use-rotating-phrase";
import { track } from "@/lib/analytics";

const SearchCommand = dynamic(
  () => import("@/components/search/search-command").then((mod) => mod.SearchCommand),
  { ssr: false },
);

const PHRASES = [
  "Electrician near me",
  "Perfume vendor in Marian",
  "Camera for rent",
  "Short let in Uyo",
  "Pharmacy open now",
] as const;

/**
 * The large home search field. It is a button with a rotating invitation inside
 * it: click, tap, or simply start typing while it is focused and the command
 * palette takes over. The palette owns the real input, so there is exactly one
 * focusable text field at a time.
 */
export function HeroSearchField({ className }: { className?: string }) {
  const [open, setOpen] = useState(false);
  const phrase = useRotatingPhrase(PHRASES, 3000, open);

  const launch = () => {
    setOpen(true);
    track({ name: "search_opened" });
  };

  return (
    <>
      <button
        type="button"
        onClick={launch}
        onKeyDown={(event) => {
          // "Typing opens the overlay": any printable key gets out of the way.
          if (event.key.length === 1 && !event.metaKey && !event.ctrlKey && !event.altKey) {
            event.preventDefault();
            launch();
          }
        }}
        className={cn(
          "group flex h-14 w-full items-center gap-3 rounded-md border border-line-strong bg-surface px-4 text-left shadow-sm",
          "transition-[border-color,box-shadow] duration-[var(--duration-fast)] ease-out",
          "hover:border-ink-muted/60 hover:shadow-md focus-visible:focus-ring focus-visible:outline-none",
          className,
        )}
        aria-label={`Search Proximart. Try "${PHRASES[0]}"`}
      >
        <Search aria-hidden="true" className="size-5 shrink-0 text-brand" strokeWidth={1.75} />
        <span className="min-w-0 flex-1 truncate text-body text-ink-muted" aria-hidden="true">
          {phrase}
        </span>
        <span aria-hidden="true" className="hidden shrink-0 sm:block">
          <Kbd>⌘K</Kbd>
        </span>
        <span
          aria-hidden="true"
          className="hidden h-9 shrink-0 items-center rounded-sm bg-brand px-3 text-body-sm font-medium text-white sm:flex"
        >
          Search
        </span>
      </button>

      {open ? <SearchCommand open onOpenChange={setOpen} /> : null}
    </>
  );
}

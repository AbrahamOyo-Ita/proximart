"use client";

import { Dialog, DialogContent, DialogTitle, Kbd, SearchInput, cn } from "@proximart/ui";
import {
  Wrench,
  Store,
  Camera,
  Building2,
  MapPin,
  MessageSquareHeart,
  ArrowRight,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import { track } from "@/lib/analytics";

const QUICK_LINKS: { label: string; href: string; icon: ReactNode; hint: string }[] = [
  {
    label: "Book a professional",
    href: "/explore?tab=professionals",
    icon: <Wrench />,
    hint: "Electricians, plumbers, cleaners",
  },
  {
    label: "Shop local stores",
    href: "/explore?tab=stores",
    icon: <Store />,
    hint: "Perfumes, fashion, electronics",
  },
  {
    label: "Rent gear",
    href: "/explore?tab=rentals",
    icon: <Camera />,
    hint: "Cameras, lights, generators",
  },
  {
    label: "Book a space",
    href: "/explore?tab=spaces",
    icon: <Building2 />,
    hint: "Short lets, halls, studios",
  },
  {
    label: "Places nearby",
    href: "/explore?tab=places",
    icon: <MapPin />,
    hint: "Hotels, pharmacies, lounges",
  },
  {
    label: "Buy & sell used",
    href: "/explore?tab=used",
    icon: <MessageSquareHeart />,
    hint: "Pre-owned, from real people",
  },
];

/** Search is a dialog, not a page, so opening it never loses your place. */
export function SearchOverlay({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const router = useRouter();
  const [query, setQuery] = useState("");

  const handleOpenChange = (next: boolean) => {
    // Clearing on close keeps the next open state blank without an effect.
    if (!next) setQuery("");
    onOpenChange(next);
  };

  // ⌘K / Ctrl+K opens search from anywhere, as the Kbd hint promises.
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        onOpenChange(true);
        track({ name: "search_opened" });
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [onOpenChange]);

  const go = (href: string) => {
    handleOpenChange(false);
    router.push(href);
  };

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent size="md" className="top-[15%] translate-y-0" hideClose>
        <div className="border-b border-line px-4 py-4">
          <DialogTitle className="sr-only">Search Proximart</DialogTitle>
          <SearchInput
            autoFocus
            value={query}
            onChange={setQuery}
            placeholder="Search a trade, a store, a place…"
            label="Search Proximart"
            hideLabel
            shortcutHint="Esc"
            onSearch={(value) => {
              const trimmed = value.trim();
              if (trimmed) go(`/explore?q=${encodeURIComponent(trimmed)}`);
            }}
          />
        </div>

        <div className="max-h-[50vh] overflow-y-auto p-3">
          <p className="px-2 pb-2 text-caption font-medium tracking-wide text-ink-muted uppercase">
            {query ? "Search for" : "Jump to"}
          </p>
          <ul className="flex flex-col">
            {query ? (
              <li>
                <button
                  type="button"
                  onClick={() => go(`/explore?q=${encodeURIComponent(query.trim())}`)}
                  className="flex min-h-12 w-full items-center gap-3 rounded-md px-2 text-left hover:bg-surface-muted"
                >
                  <span className="flex size-8 items-center justify-center rounded-sm bg-teal-50 text-brand">
                    <ArrowRight aria-hidden="true" className="size-4" strokeWidth={1.75} />
                  </span>
                  <span className="flex-1 text-body text-ink">
                    Search for <span className="font-medium">“{query.trim()}”</span>
                  </span>
                  <Kbd>↵</Kbd>
                </button>
              </li>
            ) : null}

            {QUICK_LINKS.filter(
              (link) => !query || link.label.toLowerCase().includes(query.trim().toLowerCase()),
            ).map((link) => (
              <li key={link.href}>
                <button
                  type="button"
                  onClick={() => go(link.href)}
                  className="flex min-h-12 w-full items-center gap-3 rounded-md px-2 text-left hover:bg-surface-muted"
                >
                  <span className="flex size-8 items-center justify-center rounded-sm bg-surface-muted text-brand [&_svg]:size-4">
                    {link.icon}
                  </span>
                  <span className="flex flex-1 flex-col">
                    <span className="text-body text-ink">{link.label}</span>
                    <span className={cn("text-caption text-ink-muted")}>{link.hint}</span>
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </div>

        <div className="flex items-center justify-between gap-2 border-t border-line px-4 py-2 text-caption text-ink-muted">
          <span>Search covers Calabar and Uyo</span>
          <span className="flex items-center gap-1">
            <Kbd>Esc</Kbd> to close
          </span>
        </div>
      </DialogContent>
    </Dialog>
  );
}

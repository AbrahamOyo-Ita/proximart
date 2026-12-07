"use client";

import {
  Badge,
  Dialog,
  DialogContent,
  DialogTitle,
  EmptyState,
  Kbd,
  SearchInput,
  Skeleton,
  cn,
  toast,
} from "@proximart/ui";
import { ArrowUpRight, Clock, Sparkles } from "lucide-react";
import { useRouter } from "next/navigation";
import { useCallback, useMemo, useRef, useState } from "react";
import { useDebouncedValue } from "@/hooks/use-debounced-value";
import { useSearchSuggestions, type Suggestion } from "@/features/search/queries";
import { useUiStore } from "@/stores/ui-store";
import { clearRecentSearches, readRecentSearches, rememberSearch } from "@/lib/recent-searches";
import { searchHref } from "@/lib/routes";
import { track } from "@/lib/analytics";

/**
 * The command palette behind every search field in the product.
 *
 * Full-screen on phones, a floating panel from `sm` up. Recent searches are
 * read from the device, suggestions fan out to the six listing repositories
 * after a 200ms debounce, and the whole list is walkable with ↑ ↓ Home End.
 */
export function SearchCommand({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const router = useRouter();
  const citySlug = useUiStore((state) => state.citySlug);
  const [term, setTerm] = useState("");
  // Recent searches live on the device, so they are read when the palette is
  // open rather than mirrored into state by an effect.
  const [recentVersion, setRecentVersion] = useState(0);
  const recent = useMemo(
    () => (open ? readRecentSearches() : []),
    // eslint-disable-next-line react-hooks/exhaustive-deps -- recentVersion is the storage-generation counter
    [open, recentVersion],
  );
  const debounced = useDebouncedValue(term, 200);
  const listRef = useRef<HTMLDivElement>(null);

  const { groups, total, isFetching, isError } = useSearchSuggestions(debounced, citySlug, open);

  const close = useCallback(() => {
    onOpenChange(false);
    setTerm("");
  }, [onOpenChange]);

  const go = useCallback(
    (href: string, remember?: string) => {
      if (remember) {
        rememberSearch(remember);
        setRecentVersion((version) => version + 1);
      }
      close();
      router.push(href);
    },
    [close, router],
  );

  const submit = (value: string) => {
    const clean = value.trim();
    if (!clean) return;
    track({ name: "search_submitted", surface: "home", term_length: clean.length });
    go(searchHref(clean), clean);
  };

  const onListKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    if (!["ArrowDown", "ArrowUp", "Home", "End"].includes(event.key)) return;
    const rows = Array.from(
      listRef.current?.querySelectorAll<HTMLElement>("[data-search-row]") ?? [],
    );
    if (rows.length === 0) return;
    event.preventDefault();
    const currentIndex = rows.indexOf(document.activeElement as HTMLElement);
    const nextIndex =
      event.key === "Home"
        ? 0
        : event.key === "End"
          ? rows.length - 1
          : event.key === "ArrowDown"
            ? (currentIndex + 1) % rows.length
            : (currentIndex - 1 + rows.length) % rows.length;
    rows[nextIndex]?.focus();
  };

  const showRecent = term.trim().length < 2 && recent.length > 0;
  const showEmpty = term.trim().length >= 2 && !isFetching && total === 0;

  return (
    <Dialog open={open} onOpenChange={(next) => (next ? onOpenChange(true) : close())}>
      <DialogContent
        hideClose
        overlayClassName="bg-ink/25 backdrop-blur-[3px]"
        className={cn(
          // A panel from the left edge, full height, not a box in the middle.
          "pm-palette top-0 left-0 flex h-dvh max-h-none w-full max-w-none translate-x-0 translate-y-0 flex-col rounded-none border-0 p-0",
          "sm:w-[min(560px,92vw)] sm:max-w-none sm:border-r sm:border-line sm:rounded-r-[28px] sm:shadow-[0_0_90px_-24px_rgb(16_26_20/0.45)]",
        )}
      >
        <DialogTitle className="sr-only">Search Proximart</DialogTitle>

        <div className="flex items-center gap-2 px-4 pt-4 pb-3 sm:px-5">
          <div className="flex-1">
            <SearchInput
              autoFocus
              value={term}
              onChange={setTerm}
              onSearch={submit}
              placeholder="Search a trade, a store, a place…"
              label="Search Proximart"
              shortcutHint="Esc"
            />
          </div>
          <button
            type="button"
            onClick={close}
            className="flex h-11 shrink-0 items-center rounded-lg px-2.5 text-body-sm font-medium text-ink-muted transition-colors hover:text-ink focus-visible:focus-ring focus-visible:outline-none"
          >
            Cancel
          </button>
        </div>

        <div
          ref={listRef}
          onKeyDown={onListKeyDown}
          className="flex-1 overflow-y-auto overscroll-contain px-2.5 py-2 sm:px-3"
        >
          <button
            type="button"
            data-search-row
            disabled
            aria-disabled="true"
            className="flex w-full items-center gap-3 rounded-xl px-3 py-3 text-left"
          >
            <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-surface-muted text-brand">
              <Sparkles aria-hidden="true" className="size-4" strokeWidth={1.75} />
            </span>
            <span className="flex min-w-0 flex-1 flex-col">
              <span className="text-body-sm font-medium text-ink">Ask Proximart</span>
              <span className="text-caption text-ink-muted">
                Describe the job and get matched — no forms.
              </span>
            </span>
            <Badge tone="neutral" size="sm">
              Coming soon
            </Badge>
          </button>

          {showRecent ? (
            <section aria-labelledby="recent-searches" className="mt-1">
              <div className="flex items-center justify-between px-3 py-2">
                <h2
                  id="recent-searches"
                  className="text-caption font-semibold tracking-wide text-ink-muted uppercase"
                >
                  Recent searches
                </h2>
                <button
                  type="button"
                  data-search-row
                  onClick={() => {
                    clearRecentSearches();
                    setRecentVersion((version) => version + 1);
                  }}
                  className="rounded-sm px-2 py-1 text-caption font-medium text-ink-muted hover:text-ink focus-visible:focus-ring focus-visible:outline-none"
                >
                  Clear
                </button>
              </div>
              <ul className="flex flex-col">
                {recent.map((item) => (
                  <li key={item}>
                    <button
                      type="button"
                      data-search-row
                      onClick={() => go(searchHref(item), item)}
                      className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left transition-colors hover:bg-surface-muted focus-visible:focus-ring focus-visible:outline-none"
                    >
                      <Clock aria-hidden="true" className="size-4 text-ink-muted" strokeWidth={1.75} />
                      <span className="truncate text-body-sm text-ink">{item}</span>
                    </button>
                  </li>
                ))}
              </ul>
            </section>
          ) : null}

          {term.trim().length >= 2 ? (
            <>
              <div className="flex items-center justify-between px-3 pt-3 pb-1">
                <span className="text-caption font-semibold tracking-wide text-ink-muted uppercase">
                  {isFetching ? "Searching…" : total > 0 ? `${total} suggestions` : "Suggestions"}
                </span>
                <button
                  type="button"
                  data-search-row
                  onClick={() => submit(term)}
                  className="inline-flex items-center gap-1 rounded-sm px-2 py-1 text-caption font-medium text-brand hover:bg-teal-50 focus-visible:focus-ring focus-visible:outline-none"
                >
                  See all results
                  <ArrowUpRight aria-hidden="true" className="size-3.5" strokeWidth={1.75} />
                </button>
              </div>

              {isFetching && total === 0 ? (
                <div className="flex flex-col gap-1 px-3 py-2" aria-busy="true" aria-label="Searching">
                  {Array.from({ length: 4 }).map((_, index) => (
                    <div key={index} className="flex items-center gap-3 py-2">
                      <Skeleton className="size-9 rounded-md" />
                      <div className="flex flex-1 flex-col gap-1.5">
                        <Skeleton className="h-3.5 w-1/2" />
                        <Skeleton className="h-3 w-1/3" />
                      </div>
                    </div>
                  ))}
                </div>
              ) : isError ? (
                <div className="px-3 py-6 text-center">
                  <p className="text-body-sm text-ink">Search is not available right now.</p>
                  <p className="text-caption text-ink-muted">
                    Press Enter to try the full results page.
                  </p>
                </div>
              ) : showEmpty ? (
                <div className="px-2 py-4">
                  <EmptyState
                    size="sm"
                    illustration="no-results"
                    title="Nothing matched that"
                    body="Try a trade, a store name, or a place nearby."
                  />
                </div>
              ) : (
                groups.map((group) => (
                  <section key={group.label} aria-labelledby={`suggest-${group.label}`} className="mt-2">
                    <h2
                      id={`suggest-${group.label}`}
                      className="px-3 py-1 text-caption font-semibold tracking-wide text-ink-muted uppercase"
                    >
                      {group.label}
                    </h2>
                    <ul className="flex flex-col">
                      {group.items.map((item) => (
                        <li key={`${item.kind}-${item.id}`}>
                          <SuggestionRow item={item} onSelect={() => go(item.href, term)} />
                        </li>
                      ))}
                    </ul>
                  </section>
                ))
              )}
            </>
          ) : (
            <div className="px-3 pt-4 pb-2">
              <p className="text-caption text-ink-muted">
                Try “electrician”, “perfume”, “generator” or a place you know.
              </p>
            </div>
          )}
        </div>

        <div className="flex items-center justify-between gap-2 border-t border-line/70 px-4 py-2.5 pb-[max(0.625rem,env(safe-area-inset-bottom))] text-caption text-ink-muted sm:px-5">
          <span className="inline-flex items-center gap-1.5">
            <Kbd>↑</Kbd>
            <Kbd>↓</Kbd> to move
          </span>
          <span className="inline-flex items-center gap-1.5">
            <Kbd>Enter</Kbd> to search
            <Kbd>Esc</Kbd> to close
          </span>
        </div>
      </DialogContent>
    </Dialog>
  );
}

function SuggestionRow({ item, onSelect }: { item: Suggestion; onSelect: () => void }) {
  return (
    <button
      type="button"
      data-search-row
      onClick={onSelect}
      className="flex w-full items-center gap-3 rounded-xl px-3 py-2 text-left transition-colors hover:bg-surface-muted focus-visible:focus-ring focus-visible:outline-none"
    >
      <span className="size-9 shrink-0 overflow-hidden rounded-md border border-line bg-surface-muted">
        {item.imageUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={item.imageUrl}
            alt=""
            width={36}
            height={36}
            loading="lazy"
            decoding="async"
            className="size-full object-cover"
          />
        ) : null}
      </span>
      <span className="flex min-w-0 flex-1 flex-col">
        <span className="truncate text-body-sm font-medium text-ink">{item.title}</span>
        <span className="truncate text-caption text-ink-muted">{item.subtitle}</span>
      </span>
      <span className="text-caption capitalize text-ink-muted">{item.kind}</span>
    </button>
  );
}

/** Convenience for callers that want the palette's "no results" toast. */
export function announceSearchUnavailable() {
  toast.error("Search is unavailable", { description: "Check your connection and try again." });
}

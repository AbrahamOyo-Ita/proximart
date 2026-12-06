"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Dialog, DialogContent, Input, Kbd, Skeleton } from "@proximart/ui";
import { Search } from "lucide-react";
import { useGlobalSearch } from "@/features/admin/queries";

type Group = { label: string; rows: { id: string; label: string; detail: string; href: string }[] };

function flatten(groups: Group[]) {
  return groups.flatMap((group) => group.rows.map((row) => ({ ...row, group: group.label })));
}

/**
 * Cmd/Ctrl+K search across users, listings, payments and resolution cases.
 *
 * It is a jump-to, not a results page: choosing a row lands on the section with
 * the search already applied, so the list stays the place where work happens.
 */
export function GlobalSearch() {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const router = useRouter();
  const results = useGlobalSearch(query);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setOpen((current) => !current);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const groups: Group[] = [
    { label: "Users", rows: results.users },
    { label: "Listings", rows: results.listings },
    { label: "Payments", rows: results.payments },
    { label: "Resolution cases", rows: results.cases },
  ].filter((group) => group.rows.length > 0);
  const rows = flatten(groups);
  const nothing = query.trim().length > 1 && rows.length === 0;

  const go = (href: string) => {
    setOpen(false);
    setQuery("");
    router.push(href);
  };

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="flex h-9 min-w-0 items-center gap-2 rounded-md border border-line bg-surface-muted px-2.5 text-body-sm text-ink-muted hover:border-line-strong hover:text-ink focus-visible:focus-ring focus-visible:outline-none"
      >
        <Search aria-hidden="true" className="size-4 shrink-0" />
        <span className="hidden truncate sm:inline">Search users, listings, payments…</span>
        <span className="sm:hidden">Search</span>
        <Kbd className="ml-auto hidden shrink-0 sm:inline-flex">⌘K</Kbd>
      </button>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent size="md" className="top-24 translate-y-0 self-start" aria-describedby={undefined}>
          <div className="border-b border-line p-2">
            <Input
              autoFocus
              value={query}
              aria-label="Search the console"
              placeholder="Search users, listings, payment references, case numbers"
              onChange={(event) => {
                setQuery(event.target.value);
                setActive(0);
              }}
              onKeyDown={(event) => {
                if (event.key === "ArrowDown") {
                  event.preventDefault();
                  setActive((index) => Math.min(index + 1, rows.length - 1));
                }
                if (event.key === "ArrowUp") {
                  event.preventDefault();
                  setActive((index) => Math.max(index - 1, 0));
                }
                if (event.key === "Enter" && rows[active]) {
                  event.preventDefault();
                  go(rows[active].href);
                }
              }}
            />
          </div>

          <div className="max-h-[min(60dvh,480px)] overflow-y-auto p-2">
            {query.trim().length < 2 ? (
              <p className="px-2 py-6 text-center text-body-sm text-ink-muted">
                Type at least two characters. Try a name, a reference like PSK-880100, or RC-2201.
              </p>
            ) : null}

            {query.trim().length >= 2 && rows.length === 0 && !nothing ? (
              <div className="flex flex-col gap-2 p-2">
                <Skeleton className="h-10 w-full" />
                <Skeleton className="h-10 w-full" />
              </div>
            ) : null}

            {nothing ? (
              <p className="px-2 py-6 text-center text-body-sm text-ink-muted">
                Nothing matches “{query}”. Check the spelling or search by reference.
              </p>
            ) : null}

            {groups.map((group) => (
              <div key={group.label} className="pb-2">
                <p className="px-2 py-1 text-[11px] font-semibold tracking-wide text-ink-muted uppercase">
                  {group.label}
                </p>
                <ul>
                  {group.rows.map((row) => {
                    const index = rows.findIndex((entry) => entry.href === row.href);
                    return (
                      <li key={`${group.label}-${row.id}`}>
                        <button
                          type="button"
                          onMouseEnter={() => setActive(index)}
                          onClick={() => go(row.href)}
                          className={`flex w-full flex-col items-start rounded-md px-2 py-1.5 text-left ${
                            index === active ? "bg-teal-50" : "hover:bg-surface-muted"
                          }`}
                        >
                          <span className="truncate text-body-sm font-medium text-ink">{row.label}</span>
                          <span className="truncate text-[12px] text-ink-muted">{row.detail}</span>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              </div>
            ))}
          </div>

          <footer className="flex items-center gap-3 border-t border-line px-3 py-2 text-[11px] text-ink-muted">
            <span>
              <Kbd>↑</Kbd> <Kbd>↓</Kbd> to move
            </span>
            <span>
              <Kbd>Enter</Kbd> to open
            </span>
            <span>
              <Kbd>Esc</Kbd> to close
            </span>
            <Link href="/admin/users" className="ml-auto text-brand hover:underline" onClick={() => setOpen(false)}>
              All users
            </Link>
          </footer>
        </DialogContent>
      </Dialog>
    </>
  );
}

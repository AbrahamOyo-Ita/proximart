"use client";

import {
  Badge,
  Popover,
  PopoverContent,
  PopoverTrigger,
  cn,
} from "@proximart/ui";
import { Building2, Check, ChevronsUpDown, MapPin, Package, Store, UserRound, Wrench } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { WORKSPACES, type WorkspaceRole } from "@proximart/shared";
import { useSessionStore } from "@/stores/session-store";

const ICONS = {
  user: UserRound,
  wrench: Wrench,
  store: Store,
  package: Package,
  building: Building2,
  "map-pin": MapPin,
} as const;

/**
 * The role switcher.
 *
 * It lists only the workspaces this identity actually has — the demo sessions
 * carry different combinations on purpose, because "everyone can be everything"
 * is the failure mode that makes seller tools feel fake.
 */
export function useWorkspaceEntries() {
  const workspaces = useSessionStore((state) => state.workspaces);
  return workspaces.map((role) => WORKSPACES[role]);
}

/** The role a path belongs to, or null on customer screens. */
export function useActiveWorkspace(): WorkspaceRole | null {
  const pathname = usePathname();
  if (pathname.startsWith("/pro")) return "professional";
  if (pathname.startsWith("/store")) return "vendor";
  if (pathname.startsWith("/rentals-manage")) return "rental_owner";
  if (pathname.startsWith("/spaces-manage")) return "space_owner";
  if (pathname.startsWith("/business-manage")) return "business_owner";
  return null;
}

export function RoleSwitcher({ variant = "rail" }: { variant?: "rail" | "menu" }) {
  const entries = useWorkspaceEntries();
  const active = useActiveWorkspace();

  if (entries.length === 0) return null;

  const current = entries.find((entry) => entry.role === active) ?? entries[0]!;

  return (
    <Popover>
      <PopoverTrigger asChild>
        <button
          type="button"
          aria-label={`Switch workspace — currently ${current.label}`}
          className={cn(
            "flex w-full items-center gap-2 rounded-md border border-line bg-surface px-3 text-left",
            "hover:bg-surface-muted focus-visible:focus-ring focus-visible:outline-none",
            variant === "rail" ? "min-h-12" : "min-h-11",
          )}
        >
          <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-teal-50 text-brand">
            {(() => {
              const Icon = ICONS[current.icon];
              return <Icon aria-hidden="true" className="size-4" />;
            })()}
          </span>
          <span className="min-w-0 flex-1">
            <span className="block truncate text-body-sm font-semibold text-ink">{current.label}</span>
            <span className="block truncate text-caption text-ink-muted">{current.blurb}</span>
          </span>
          <ChevronsUpDown aria-hidden="true" className="size-4 shrink-0 text-ink-muted" />
        </button>
      </PopoverTrigger>

      <PopoverContent align="start" side="bottom" className="w-72 p-2">
        <p className="px-2 py-1.5 text-caption font-medium tracking-wide text-ink-muted uppercase">
          Your workspaces
        </p>
        <ul className="flex flex-col">
          {entries.map((entry) => {
            const Icon = ICONS[entry.icon];
            const selected = entry.role === active;
            return (
              <li key={entry.role}>
                <Link
                  href={entry.home}
                  aria-current={selected ? "true" : undefined}
                  className={cn(
                    "flex min-h-11 items-center gap-2.5 rounded-sm px-2 py-1.5",
                    "hover:bg-surface-muted focus-visible:focus-ring focus-visible:outline-none",
                    selected && "bg-teal-50",
                  )}
                >
                  <Icon aria-hidden="true" className="size-4 shrink-0 text-brand" />
                  <span className="min-w-0 flex-1">
                    <span className="block text-body-sm font-medium text-ink">{entry.label}</span>
                    <span className="block truncate text-caption text-ink-muted">{entry.blurb}</span>
                  </span>
                  {selected ? <Check aria-hidden="true" className="size-4 text-brand" /> : null}
                </Link>
              </li>
            );
          })}
        </ul>
        <p className="flex items-center gap-1.5 border-t border-line px-2 pt-2 pb-1 text-[11px] text-ink-muted">
          <Badge tone="neutral" size="sm">
            Demo
          </Badge>
          Only the roles on this account appear here.
        </p>
      </PopoverContent>
    </Popover>
  );
}

export function RoleSwitcherMenuItems() {
  const entries = useWorkspaceEntries();
  const active = useActiveWorkspace();
  if (entries.length <= 1) return null;
  return (
    <>
      {entries.map((entry) => {
        const Icon = ICONS[entry.icon];
        return (
          <Link
            key={entry.role}
            href={entry.home}
            className={cn(
              "flex min-h-11 items-center gap-2 rounded-sm px-3 text-body-sm",
              "hover:bg-surface-muted focus-visible:focus-ring focus-visible:outline-none",
              entry.role === active && "font-semibold text-brand",
            )}
          >
            <Icon aria-hidden="true" className="size-4" />
            {entry.label}
          </Link>
        );
      })}
    </>
  );
}

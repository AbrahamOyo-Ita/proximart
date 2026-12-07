"use client";

import {
  Avatar,
  Badge,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@proximart/ui";
import { LifeBuoy, LogOut, Settings, ShieldCheck, UserRound } from "lucide-react";
import Link from "next/link";
import { useSessionStore } from "@/stores/session-store";
import { sessionUserPreview } from "@proximart/shared";
import { RoleSwitcherMenuItems } from "@/components/workspace/role-switcher";

export function AccountMenu() {
  const user = useSessionStore((state) => state.user);
  const profile = useSessionStore((state) => state.profile);
  const role = useSessionStore((state) => state.role);
  const signOut = useSessionStore((state) => state.signOut);

  const name = user?.full_name ?? profile?.display_name ?? "Your account";

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          aria-label="Account menu"
          className="flex size-11 items-center justify-center rounded-full focus-visible:focus-ring focus-visible:outline-none"
        >
          <Avatar name={name} src={user?.avatar_url ?? null} size="md" />
        </button>
      </DropdownMenuTrigger>

      <DropdownMenuContent className="w-72">
        <div className="flex items-center gap-3 px-3 py-3">
          <Avatar name={name} size="md" />
          <div className="flex min-w-0 flex-col">
            <span className="truncate text-body font-semibold text-ink">{name}</span>
            <span className="truncate text-caption text-ink-muted">
              {sessionUserPreview[role].blurb}
            </span>
          </div>
        </div>

        <div className="px-3 pb-2">
          <Badge tone="brand" size="sm">
            <ShieldCheck aria-hidden="true" />
            {profile?.integrity_score == null ? "New provider" : `Integrity ${profile.integrity_score}`}
          </Badge>
        </div>

        <DropdownMenuSeparator />
        <DropdownMenuLabel>Switch workspace</DropdownMenuLabel>
        <RoleSwitcherMenuItems />

        <DropdownMenuSeparator />
        <DropdownMenuLabel>Account</DropdownMenuLabel>

        <DropdownMenuItem asChild>
          <Link href="/account" className="flex items-center gap-2">
            <UserRound aria-hidden="true" className="size-4" strokeWidth={1.75} />
            Profile and settings
          </Link>
        </DropdownMenuItem>
        <DropdownMenuItem asChild>
          <Link href="/account?tab=resolution" className="flex items-center gap-2">
            <LifeBuoy aria-hidden="true" className="size-4" strokeWidth={1.75} />
            Resolution Centre
          </Link>
        </DropdownMenuItem>
        <DropdownMenuItem asChild>
          <Link href="/account?tab=security" className="flex items-center gap-2">
            <Settings aria-hidden="true" className="size-4" strokeWidth={1.75} />
            Security and PIN
          </Link>
        </DropdownMenuItem>

        <DropdownMenuSeparator />
        <DropdownMenuItem destructive onSelect={() => signOut()} className="gap-2">
          <LogOut aria-hidden="true" className="size-4" strokeWidth={1.75} />
          Sign out
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

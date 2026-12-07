"use client";

import { MessageCircle } from "lucide-react";
import Link from "next/link";
import { CitySwitcher } from "./city-switcher";
import { NotificationBell } from "./notification-bell";
import { AccountMenu } from "./account-menu";
import { useConversations } from "@/features/activity/queries";

/**
 * App top bar: where you are, who is talking to you, and who you are. The chat
 * and bell badges both read live counts, and both are links to the Activity tab
 * with the right filter pre-selected.
 */
export function TopBar() {
  const conversations = useConversations();
  const unread = (conversations.data ?? []).reduce(
    (total, conversation) => total + conversation.unread_count,
    0,
  );

  return (
    <header className="pm-print-hide sticky top-0 z-30 border-b border-line bg-surface">
      <div className="flex h-[var(--header-height)] items-center gap-2 px-4 md:px-6">
        <div className="md:hidden">
          <CitySwitcher compact />
        </div>
        <div className="hidden md:block">
          <p className="text-body-sm text-ink-muted">Welcome back</p>
        </div>

        <div className="ml-auto flex items-center gap-1">
          <Link
            href="/activity?tab=messages"
            aria-label={unread > 0 ? `Messages, ${unread} unread` : "Messages"}
            className="relative flex size-11 items-center justify-center rounded-full text-ink hover:bg-surface-muted focus-visible:focus-ring focus-visible:outline-none"
          >
            <MessageCircle aria-hidden="true" className="size-5" strokeWidth={1.75} />
            {unread > 0 ? (
              <span className="absolute top-1.5 right-1.5 flex min-w-4 items-center justify-center rounded-full bg-accent px-1 text-caption leading-4 font-semibold text-ink">
                {unread > 9 ? "9+" : unread}
              </span>
            ) : null}
          </Link>

          <NotificationBell />
          <AccountMenu />
        </div>
      </div>
    </header>
  );
}

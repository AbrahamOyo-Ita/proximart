"use client";

import { Badge, Popover, PopoverContent, PopoverTrigger, Skeleton, cn } from "@proximart/ui";
import { Bell, BellRing } from "lucide-react";
import Link from "next/link";
import { useNotifications, useUnreadNotificationCount } from "@/features/activity/queries";
import { formatRelative } from "@/lib/dates";
import type { NotificationType } from "@proximart/shared";

const TONE: Record<NotificationType, string> = {
  booking: "bg-teal-50 text-brand",
  order: "bg-info-soft text-info-ink",
  message: "bg-teal-50 text-brand",
  payment: "bg-success-soft text-success-ink",
  review: "bg-lime-100 text-ink",
  promo: "bg-beige text-brand",
  trust: "bg-warning-soft text-warning-ink",
};

/**
 * Bell with an unread count and a preview popover. The count comes from the
 * same repository as the list, so the badge can never disagree with the panel.
 */
export function NotificationBell() {
  const unread = useUnreadNotificationCount();
  const notifications = useNotifications();
  const count = unread.data ?? 0;

  return (
    <Popover>
      <PopoverTrigger asChild>
        <button
          type="button"
          aria-label={count > 0 ? `Notifications, ${count} unread` : "Notifications"}
          className="relative flex size-11 items-center justify-center rounded-full text-ink hover:bg-surface-muted focus-visible:focus-ring focus-visible:outline-none"
        >
          {count > 0 ? (
            <BellRing aria-hidden="true" className="size-5" strokeWidth={1.75} />
          ) : (
            <Bell aria-hidden="true" className="size-5" strokeWidth={1.75} />
          )}
          {count > 0 ? (
            <span className="absolute top-1.5 right-1.5 flex min-w-4 items-center justify-center rounded-full bg-accent px-1 text-caption leading-4 font-semibold text-ink">
              {count > 9 ? "9+" : count}
            </span>
          ) : null}
        </button>
      </PopoverTrigger>

      <PopoverContent align="end" className="w-[min(360px,calc(100vw-24px))] p-0">
        <div className="flex items-center justify-between gap-2 border-b border-line px-4 py-3">
          <span className="text-body font-semibold text-ink">Notifications</span>
          {count > 0 ? (
            <Badge tone="accent" size="sm">
              {count} new
            </Badge>
          ) : null}
        </div>

        <div className="max-h-[60vh] overflow-y-auto">
          {notifications.isPending ? (
            <div className="flex flex-col gap-2 p-3">
              {Array.from({ length: 3 }).map((_, index) => (
                <div key={index} className="flex gap-2">
                  <Skeleton className="size-8 rounded-full" />
                  <div className="flex-1">
                    <Skeleton className="mb-1.5 h-3.5 w-1/2" />
                    <Skeleton className="h-3 w-full" />
                  </div>
                </div>
              ))}
            </div>
          ) : notifications.isError ? (
            <p className="px-4 py-6 text-center text-body-sm text-ink-muted">
              Notifications could not load. Pull to refresh or try again later.
            </p>
          ) : (notifications.data ?? []).length === 0 ? (
            <p className="px-4 py-8 text-center text-body-sm text-ink-muted">
              Nothing yet. Bookings, orders and messages will appear here.
            </p>
          ) : (
            <ul className="flex flex-col">
              {(notifications.data ?? []).slice(0, 6).map((item) => (
                <li key={item.id}>
                  <Link
                    href={item.href ?? "/activity"}
                    className={cn(
                      "flex min-h-14 items-start gap-3 border-b border-line px-4 py-3 last:border-0 hover:bg-surface-muted",
                      !item.read && "bg-teal-50/40",
                    )}
                  >
                    <span
                      aria-hidden="true"
                      className={cn(
                        "mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-full",
                        TONE[item.type],
                      )}
                    >
                      <Bell className="size-4" strokeWidth={1.75} />
                    </span>
                    <span className="flex flex-1 flex-col">
                      <span className="flex items-start justify-between gap-2">
                        <span
                          className={cn(
                            "text-body-sm",
                            item.read ? "text-ink" : "font-semibold text-ink",
                          )}
                        >
                          {item.title}
                        </span>
                        {!item.read ? (
                          <span
                            className="mt-1 size-2 shrink-0 rounded-full bg-accent"
                            aria-label="Unread"
                          />
                        ) : null}
                      </span>
                      <span className="line-clamp-2 text-caption text-ink-muted">{item.body}</span>
                      <span className="mt-0.5 text-caption text-ink-muted">
                        {formatRelative(item.created_at)}
                      </span>
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="border-t border-line p-2">
          <Link
            href="/activity?tab=notifications"
            className="flex h-10 items-center justify-center rounded-sm text-body-sm font-medium text-brand hover:bg-teal-50"
          >
            See all notifications
          </Link>
        </div>
      </PopoverContent>
    </Popover>
  );
}

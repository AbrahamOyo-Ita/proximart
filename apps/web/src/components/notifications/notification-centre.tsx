"use client";

import {
  Badge,
  Button,
  Card,
  Chip,
  EmptyState,
  ErrorState,
  Skeleton,
  Switch,
  cn,
  toast,
} from "@proximart/ui";
import { Bell, CheckCheck, Clock, Smartphone } from "lucide-react";
import Link from "next/link";
import { useMemo, useState } from "react";
import type { Notification } from "@proximart/shared";
import {
  useMarkAllNotificationsRead,
  useMarkNotificationRead,
  useNotificationFeed,
  useNotificationPreferences,
  useSaveNotificationPreferences,
} from "@/features/notifications/queries";
import { formatRelative } from "@/lib/dates";

const CATEGORIES: { value: string; label: string }[] = [
  { value: "bookings", label: "Bookings" },
  { value: "orders", label: "Orders" },
  { value: "payments", label: "Payments" },
  { value: "messages", label: "Messages" },
  { value: "trust", label: "Trust" },
  { value: "account", label: "Account" },
  { value: "promos", label: "Promos" },
];

const CHANNELS = [
  { key: "push", label: "Push", hint: "On this device" },
  { key: "sms", label: "SMS", hint: "Costs us, so we keep it rare" },
  { key: "email", label: "Email", hint: "Receipts and cases" },
  { key: "whatsapp", label: "WhatsApp", hint: "Only if you ask" },
] as const;

/** Today / This week / Earlier, because "3 days ago" is a worse heading than a day. */
function bucket(iso: string): "today" | "week" | "earlier" {
  const then = new Date(iso).getTime();
  const now = Date.now();
  const days = (now - then) / 86_400_000;
  if (days < 1) return "today";
  if (days < 7) return "week";
  return "earlier";
}

export function NotificationCentre() {
  const feed = useNotificationFeed();
  const prefs = useNotificationPreferences();
  const markOne = useMarkNotificationRead();
  const markAll = useMarkAllNotificationsRead();
  const savePrefs = useSaveNotificationPreferences();
  const [category, setCategory] = useState<string | null>(null);
  const [showSettings, setShowSettings] = useState(false);

  const grouped = useMemo(() => {
    const rows = (feed.data ?? []).filter((item) => !category || item.category === category);
    return {
      today: rows.filter((item) => bucket(item.created_at) === "today"),
      week: rows.filter((item) => bucket(item.created_at) === "week"),
      earlier: rows.filter((item) => bucket(item.created_at) === "earlier"),
    };
  }, [category, feed.data]);

  if (feed.isPending) {
    return (
      <div className="flex flex-col gap-2">
        {Array.from({ length: 4 }).map((_, index) => (
          <Skeleton key={index} className="h-16 w-full rounded-lg" />
        ))}
      </div>
    );
  }

  if (feed.isError) {
    return (
      <ErrorState
        title="Notifications could not load"
        description="Nothing is lost. Retry in a moment."
        onRetry={() => void feed.refetch()}
        isRetrying={feed.isFetching}
      />
    );
  }

  const unread = (feed.data ?? []).filter((item) => !item.read).length;

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center gap-2">
        <Chip selected={category === null} onClick={() => setCategory(null)}>
          All
        </Chip>
        {CATEGORIES.map((entry) => (
          <Chip key={entry.value} selected={category === entry.value} onClick={() => setCategory(entry.value)}>
            {entry.label}
          </Chip>
        ))}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-body-sm text-ink-muted" aria-live="polite">
          {unread === 0 ? "You are all caught up." : `${unread} unread`}
        </p>
        <div className="flex gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => markAll.mutate(undefined, { onSuccess: () => toast.success("All marked as read") })}
            isLoading={markAll.isPending}
            disabled={unread === 0}
          >
            <CheckCheck aria-hidden="true" className="size-4" />
            Mark all read
          </Button>
          <Button variant="ghost" size="sm" onClick={() => setShowSettings((value) => !value)}>
            <Bell aria-hidden="true" className="size-4" />
            Settings
          </Button>
        </div>
      </div>

      {showSettings ? (
        <Card className="flex flex-col gap-4 p-4">
          <div className="flex flex-col gap-2">
            <h2 className="text-body font-semibold text-ink">How we reach you</h2>
            {CHANNELS.map((channel) => (
              <label key={channel.key} className="flex items-center justify-between gap-3">
                <span>
                  <span className="block text-body-sm text-ink">{channel.label}</span>
                  <span className="block text-caption text-ink-muted">{channel.hint}</span>
                </span>
                <Switch
                  aria-label={`${channel.label} notifications`}
                  checked={prefs.data?.channels[channel.key] ?? false}
                  onCheckedChange={(checked) => {
                    if (!prefs.data) return;
                    savePrefs.mutate(
                      { ...prefs.data, channels: { ...prefs.data.channels, [channel.key]: checked } },
                      { onSuccess: () => toast.success("Saved") },
                    );
                  }}
                />
              </label>
            ))}
          </div>

          <div className="flex flex-col gap-2">
            <h2 className="text-body font-semibold text-ink">What we tell you about</h2>
            {CATEGORIES.map((entry) => (
              <label key={entry.value} className="flex items-center justify-between gap-3">
                <span className="text-body-sm text-ink">{entry.label}</span>
                <Switch
                  aria-label={`${entry.label} notifications`}
                  checked={prefs.data?.categories[entry.value] ?? true}
                  onCheckedChange={(checked) => {
                    if (!prefs.data) return;
                    savePrefs.mutate(
                      { ...prefs.data, categories: { ...prefs.data.categories, [entry.value]: checked } },
                      { onSuccess: () => toast.success("Saved") },
                    );
                  }}
                />
              </label>
            ))}
          </div>

          <div className="flex flex-col gap-2">
            <h2 className="flex items-center gap-1.5 text-body font-semibold text-ink">
              <Clock aria-hidden="true" className="size-4 text-brand" />
              Quiet hours
            </h2>
            <label className="flex items-center justify-between gap-3">
              <span className="text-body-sm text-ink">Do not disturb {prefs.data?.quiet_hours.from}–{prefs.data?.quiet_hours.to}</span>
              <Switch
                aria-label="Quiet hours"
                checked={prefs.data?.quiet_hours.enabled ?? false}
                onCheckedChange={(checked) => {
                  if (!prefs.data) return;
                  savePrefs.mutate(
                    { ...prefs.data, quiet_hours: { ...prefs.data.quiet_hours, enabled: checked } },
                    { onSuccess: () => toast.success("Saved") },
                  );
                }}
              />
            </label>
            <p className="text-caption text-ink-muted">
              A case, a payment or a safety message still gets through — those are not notifications,
              they are news you need.
            </p>
          </div>

          <div className="flex items-start gap-2 rounded-md bg-surface-muted p-3">
            <Smartphone aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-ink-muted" />
            <p className="text-caption text-ink-muted">
              <strong className="text-ink">On iPhone:</strong> add Proximart to your Home Screen (Share →
              Add to Home Screen) to get push notifications. Safari only allows them for installed apps.
            </p>
          </div>
        </Card>
      ) : null}

      {unread === 0 && (feed.data ?? []).length === 0 ? (
        <EmptyState
          illustration="no-messages"
          title="No notifications yet"
          body="Bookings, orders, payments and trust updates appear here — and only the ones you asked for."
        />
      ) : (
        <div className="flex flex-col gap-6">
          {(["today", "week", "earlier"] as const).map((key) =>
            grouped[key].length === 0 ? null : (
              <section key={key} aria-labelledby={`notif-${key}`} className="flex flex-col gap-2">
                <h2 id={`notif-${key}`} className="text-caption font-medium tracking-wide text-ink-muted uppercase">
                  {key === "today" ? "Today" : key === "week" ? "This week" : "Earlier"}
                </h2>
                <ul className="flex flex-col gap-2">
                  {grouped[key].map((notification) => (
                    <NotificationRow
                      key={notification.id}
                      notification={notification}
                      onRead={() => markOne.mutate(notification.id)}
                    />
                  ))}
                </ul>
              </section>
            ),
          )}
        </div>
      )}
    </div>
  );
}

function NotificationRow({
  notification,
  onRead,
}: {
  notification: Notification;
  onRead: () => void;
}) {
  const content = (
    <>
      <span className="flex items-center gap-2">
        <span className={cn("text-body-sm", notification.read ? "text-ink" : "font-semibold text-ink")}>
          {notification.title}
        </span>
        {!notification.read ? <Badge tone="info" size="sm">New</Badge> : null}
        <span className="ml-auto shrink-0 text-caption text-ink-muted">
          {formatRelative(notification.created_at)}
        </span>
      </span>
      <span className="block text-body-sm text-ink-muted">{notification.body}</span>
    </>
  );

  const className = cn(
    "flex w-full flex-col gap-0.5 rounded-lg border p-3 text-left",
    notification.read ? "border-line bg-surface" : "border-brand/30 bg-teal-50/50",
  );

  return (
    <li>
      {notification.href ? (
        <Link
          href={notification.href}
          onClick={onRead}
          className={cn(className, "hover:bg-surface-muted focus-visible:focus-ring")}
        >
          {content}
        </Link>
      ) : (
        <button type="button" onClick={onRead} className={cn(className, "hover:bg-surface-muted")}>
          {content}
        </button>
      )}
    </li>
  );
}

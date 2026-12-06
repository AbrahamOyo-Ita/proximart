"use client";

import {
  Avatar,
  Badge,
  Card,
  EmptyState,
  ErrorState,
  PriceTag,
  Skeleton,
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@proximart/ui";
import Link from "next/link";
import { useState } from "react";
import {
  useBookings,
  useConversations,
  useNotifications,
  useOrders,
  useServiceRequests,
  useQuotes,
} from "@/features/activity/queries";
import { formatDate, formatDay, formatRelative, formatTime } from "@/lib/dates";
import { formatNaira } from "@/lib/money";
import { useSessionStore } from "@/stores/session-store";

const TABS = [
  { value: "bookings", label: "Bookings" },
  { value: "orders", label: "Orders" },
  { value: "requests", label: "Requests" },
  { value: "messages", label: "Messages" },
  { value: "notifications", label: "Notifications" },
] as const;

type TabValue = (typeof TABS)[number]["value"];

/**
 * Activity: everything that happened to your money and your time, in one place.
 * Each tab is backed by a different repository, and each one carries its own
 * loading, empty and error states.
 */
export default function ActivityPage() {
  const [tab, setTab] = useState<TabValue>("bookings");
  const isAuthenticated = useSessionStore((state) => state.isAuthenticated);

  return (
    <div className="pm-container flex flex-col gap-4 py-5">
      <header className="flex flex-col gap-1">
        <h1 className="text-h2 font-semibold text-ink">Activity</h1>
        <p className="text-body-sm text-ink-muted">
          Bookings, orders, quote requests, messages and notifications.
        </p>
      </header>

      {!isAuthenticated ? (
        <EmptyState
          illustration="no-orders"
          title="Sign in to see your activity"
          body="Your bookings and receipts live in your account."
          action={
            <Link
              href="/sign-in"
              className="inline-flex h-11 items-center rounded-md bg-brand px-4 text-body-sm font-medium text-white hover:bg-teal-500"
            >
              Sign in
            </Link>
          }
        />
      ) : (
        <Tabs value={tab} onValueChange={(value) => setTab(value as TabValue)}>
          <TabsList
            aria-label="Activity sections"
            className="sticky top-[var(--header-height)] z-10 bg-canvas"
          >
            {TABS.map((item) => (
              <TabsTrigger key={item.value} value={item.value}>
                {item.label}
              </TabsTrigger>
            ))}
          </TabsList>

          <TabsContent value="bookings" className="pt-4">
            <BookingsTab />
          </TabsContent>
          <TabsContent value="orders" className="pt-4">
            <OrdersTab />
          </TabsContent>
          <TabsContent value="requests" className="pt-4">
            <RequestsTab />
          </TabsContent>
          <TabsContent value="messages" className="pt-4">
            <MessagesTab />
          </TabsContent>
          <TabsContent value="notifications" className="pt-4">
            <NotificationsTab />
          </TabsContent>
        </Tabs>
      )}
    </div>
  );
}

function BookingsTab() {
  const bookings = useBookings();

  if (bookings.isPending) return <ListSkeleton rows={3} />;

  if (bookings.isError) {
    return (
      <ErrorState
        title="Bookings could not load"
        description="Nothing has been cancelled. Try again in a moment."
        onRetry={() => void bookings.refetch()}
        isRetrying={bookings.isFetching}
      />
    );
  }

  if ((bookings.data ?? []).length === 0) {
    return (
      <EmptyState
        illustration="no-bookings"
        title="No bookings yet"
        body="When you book a professional, the schedule, price and chat all live here."
        action={
          <Link
            href="/explore?tab=professionals"
            className="inline-flex h-11 items-center rounded-md bg-brand px-4 text-body-sm font-medium text-white hover:bg-teal-500"
          >
            Book a professional
          </Link>
        }
      />
    );
  }

  return (
    <ul className="flex flex-col gap-3">
      {(bookings.data ?? []).map((booking) => (
        <li key={booking.id}>
          <Card className="flex flex-col gap-3">
            <div className="flex items-start justify-between gap-3">
              <div className="flex flex-col gap-0.5">
                <span className="text-caption text-ink-muted">{booking.reference}</span>
                <h2 className="text-body font-semibold text-ink">{booking.service_name}</h2>
                <p className="text-body-sm text-ink-muted">
                  with {booking.professional_name} · {booking.address}
                </p>
              </div>
              <StatusBadge status={booking.status} />
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line pt-3">
              <span className="text-body-sm text-ink">
                {formatDay(booking.scheduled_for)} · {formatTime(booking.scheduled_for)}
              </span>
              <PriceTag priceKobo={booking.amount_kobo} size="md" />
            </div>
          </Card>
        </li>
      ))}
    </ul>
  );
}

function OrdersTab() {
  const orders = useOrders();

  if (orders.isPending) return <ListSkeleton rows={2} />;

  if (orders.isError) {
    return (
      <ErrorState
        title="Orders could not load"
        description="Your orders are safe. This is a display problem, not a payment problem."
        onRetry={() => void orders.refetch()}
      />
    );
  }

  if ((orders.data ?? []).length === 0) {
    return (
      <EmptyState
        illustration="no-orders"
        title="No orders yet"
        body="Bought something from a local store? The receipt and delivery status appear here."
        action={
          <Link
            href="/explore?tab=stores"
            className="inline-flex h-11 items-center rounded-md bg-brand px-4 text-body-sm font-medium text-white hover:bg-teal-500"
          >
            Browse stores
          </Link>
        }
      />
    );
  }

  return (
    <ul className="flex flex-col gap-3">
      {(orders.data ?? []).map((order) => (
        <li key={order.id}>
          <Card className="flex flex-col gap-3">
            <div className="flex items-start justify-between gap-3">
              <div className="flex flex-col gap-0.5">
                <span className="text-caption text-ink-muted">{order.reference}</span>
                <h2 className="text-body font-semibold text-ink">{order.store_name}</h2>
                <p className="text-caption text-ink-muted">
                  Placed {formatDate(order.placed_at)}
                  {order.eta ? ` · ETA ${formatRelative(order.eta)}` : ""}
                </p>
              </div>
              <Badge tone={order.status === "delivered" ? "success" : "info"} size="sm">
                {order.status.replace(/_/g, " ")}
              </Badge>
            </div>

            <ul className="flex flex-col gap-2">
              {order.items.map((item) => (
                <li key={item.id} className="flex items-center gap-2.5">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={item.image_url}
                    alt=""
                    width={40}
                    height={40}
                    className="size-10 rounded-sm object-cover"
                  />
                  <span className="flex-1 text-body-sm text-ink">
                    {item.name} <span className="text-ink-muted">× {item.quantity}</span>
                  </span>
                  <span className="text-body-sm text-ink tabular">
                    {formatNaira(item.line_total_kobo)}
                  </span>
                </li>
              ))}
            </ul>

            <div className="flex items-center justify-between border-t border-line pt-2">
              <span className="text-caption text-ink-muted">
                Delivery {formatNaira(order.delivery_fee_kobo)}
              </span>
              <span className="text-body font-semibold text-ink tabular">
                {formatNaira(order.total_kobo)}
              </span>
            </div>
          </Card>
        </li>
      ))}
    </ul>
  );
}

function RequestsTab() {
  const requests = useServiceRequests();
  const first = (requests.data ?? [])[0];
  const quotes = useQuotes(first?.id ?? "");

  if (requests.isPending) return <ListSkeleton rows={2} />;

  if (requests.isError) {
    return (
      <ErrorState
        title="Requests could not load"
        onRetry={() => void requests.refetch()}
        isRetrying={requests.isFetching}
      />
    );
  }

  if (!first) {
    return (
      <EmptyState
        illustration="no-messages"
        title="No quote requests"
        body="Describe the job once, get quotes from verified professionals, then pick one."
      />
    );
  }

  return (
    <div className="flex flex-col gap-3">
      <Card className="flex flex-col gap-2">
        <div className="flex items-start justify-between gap-3">
          <h2 className="text-body font-semibold text-ink">{first.title}</h2>
          <Badge tone="brand" size="sm">
            {first.quote_count} quotes
          </Badge>
        </div>
        <p className="text-body-sm text-ink-muted">{first.description}</p>
        <p className="text-caption text-ink-muted">
          Budget {formatNaira(first.budget_min_kobo)} – {formatNaira(first.budget_max_kobo)} ·{" "}
          {first.preferred_date ? formatDate(first.preferred_date) : "flexible date"}
        </p>
      </Card>

      {quotes.isPending ? (
        <Skeleton className="h-24 w-full rounded-lg" />
      ) : quotes.isError ? (
        <ErrorState size="sm" title="Quotes did not load" onRetry={() => void quotes.refetch()} />
      ) : (quotes.data ?? []).length === 0 ? (
        <EmptyState
          size="sm"
          illustration="no-messages"
          title="No quotes yet"
          body="Professionals usually respond within a few hours."
        />
      ) : (
        <ul className="flex flex-col gap-2">
          {(quotes.data ?? []).map((quote) => (
            <li key={quote.id}>
              <Card className="flex flex-col gap-2">
                <div className="flex items-start justify-between gap-3">
                  <span className="text-body-sm font-semibold text-ink">
                    {quote.professional_name}
                  </span>
                  <PriceTag priceKobo={quote.amount_kobo} size="md" />
                </div>
                <p className="text-body-sm text-ink-muted">{quote.message}</p>
                <p className="text-caption text-ink-muted">
                  Valid until {formatDate(quote.valid_until)}
                </p>
              </Card>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function MessagesTab() {
  const conversations = useConversations();

  if (conversations.isPending) return <ListSkeleton rows={3} />;

  if (conversations.isError) {
    return (
      <ErrorState
        title="Messages could not load"
        description="Your chats are not lost. Try again."
        onRetry={() => void conversations.refetch()}
      />
    );
  }

  if ((conversations.data ?? []).length === 0) {
    return (
      <EmptyState
        illustration="no-messages"
        title="No messages"
        body="Chats with professionals and vendors appear here, with the job attached."
      />
    );
  }

  return (
    <ul className="flex flex-col gap-2">
      {(conversations.data ?? []).map((conversation) => (
        <li key={conversation.id}>
          <div className="flex items-start gap-3 rounded-lg border border-line bg-surface p-3 shadow-sm">
            <Avatar
              name={conversation.participant_name}
              src={conversation.participant_avatar_url || null}
              size="md"
              status={conversation.is_online ? "online" : "offline"}
            />
            <div className="flex min-w-0 flex-1 flex-col">
              <div className="flex items-center justify-between gap-2">
                <span className="truncate text-body-sm font-semibold text-ink">
                  {conversation.participant_name}
                </span>
                <span className="shrink-0 text-[11px] text-ink-muted">
                  {formatRelative(conversation.last_message_at)}
                </span>
              </div>
              <span className="truncate text-caption text-ink-muted">{conversation.subject}</span>
              <span className="mt-0.5 line-clamp-1 text-body-sm text-ink">
                {conversation.last_message}
              </span>
            </div>
            {conversation.unread_count > 0 ? (
              <span className="mt-1 flex min-w-5 items-center justify-center rounded-full bg-accent px-1 text-[11px] font-semibold text-ink">
                {conversation.unread_count}
              </span>
            ) : null}
          </div>
        </li>
      ))}
    </ul>
  );
}

function NotificationsTab() {
  const notifications = useNotifications();

  if (notifications.isPending) return <ListSkeleton rows={3} />;
  if (notifications.isError) {
    return (
      <ErrorState
        title="Notifications could not load"
        onRetry={() => void notifications.refetch()}
      />
    );
  }
  if ((notifications.data ?? []).length === 0) {
    return (
      <EmptyState
        illustration="no-messages"
        title="Nothing to catch up on"
        body="Bookings, orders, payments and reviews will show up here."
      />
    );
  }

  return (
    <ul className="flex flex-col gap-2">
      {(notifications.data ?? []).map((notification) => (
        <li
          key={notification.id}
          className="flex flex-col gap-0.5 rounded-lg border border-line bg-surface p-3 shadow-sm"
        >
          <div className="flex items-center justify-between gap-2">
            <span
              className={
                notification.read ? "text-body-sm text-ink" : "text-body-sm font-semibold text-ink"
              }
            >
              {notification.title}
            </span>
            <span className="text-[11px] text-ink-muted">
              {formatRelative(notification.created_at)}
            </span>
          </div>
          <p className="text-body-sm text-ink-muted">{notification.body}</p>
        </li>
      ))}
    </ul>
  );
}

function StatusBadge({ status }: { status: string }) {
  const tone =
    status === "completed" || status === "confirmed"
      ? "success"
      : status === "cancelled" || status === "disputed"
        ? "danger"
        : "warning";
  return (
    <Badge tone={tone} size="sm">
      {status.replace(/_/g, " ")}
    </Badge>
  );
}

function ListSkeleton({ rows }: { rows: number }) {
  return (
    <div className="flex flex-col gap-3" aria-busy="true" aria-label="Loading">
      {Array.from({ length: rows }).map((_, index) => (
        <div key={index} className="rounded-lg border border-line bg-surface p-4">
          <Skeleton className="mb-2 h-4 w-1/3" />
          <Skeleton className="mb-2 h-3 w-2/3" />
          <Skeleton className="h-3 w-1/2" />
        </div>
      ))}
    </div>
  );
}

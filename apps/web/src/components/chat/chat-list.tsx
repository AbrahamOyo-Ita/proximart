"use client";

import {
  Avatar,
  Badge,
  EmptyState,
  ErrorState,
  Input,
  Skeleton,
  cn,
} from "@proximart/ui";
import { Search } from "lucide-react";
import Link from "next/link";
import { useMemo, useState } from "react";
import { useConversations } from "@/features/activity/queries";
import { formatRelative } from "@/lib/dates";

const CONTEXT_LABEL: Record<string, string> = {
  quote: "Quote",
  booking: "Booking",
  order: "Order",
  rental: "Rental",
  space: "Space",
  store: "Shop",
};

/** Every conversation, with what it is about and how many messages are unread. */
export function ChatList() {
  const conversations = useConversations();
  const [term, setTerm] = useState("");

  const rows = useMemo(() => {
    const list = conversations.data ?? [];
    const needle = term.trim().toLowerCase();
    if (!needle) return list;
    return list.filter(
      (conversation) =>
        conversation.participant_name.toLowerCase().includes(needle) ||
        conversation.subject.toLowerCase().includes(needle) ||
        conversation.last_message.toLowerCase().includes(needle),
    );
  }, [conversations.data, term]);

  if (conversations.isPending) {
    return (
      <div className="flex flex-col gap-2">
        {Array.from({ length: 4 }).map((_, index) => (
          <Skeleton key={index} className="h-16 w-full rounded-lg" />
        ))}
      </div>
    );
  }

  if (conversations.isError) {
    return (
      <ErrorState
        title="Messages could not load"
        description="Your conversations are not lost. Retry in a moment."
        onRetry={() => void conversations.refetch()}
        isRetrying={conversations.isFetching}
      />
    );
  }

  return (
    <div className="flex flex-col gap-3">
      <Input
        type="search"
        label="Search messages"
        leadingIcon={<Search aria-hidden="true" />}
        value={term}
        onChange={(event) => setTerm(event.target.value)}
        placeholder="Name, job or shop"
      />

      {rows.length === 0 ? (
        <EmptyState
          illustration="no-messages"
          title={term ? "Nothing matches that" : "No messages yet"}
          body={
            term
              ? "Try a name, or clear the search."
              : "Chats open when you ask for a quote, book something, or message a shop. The job stays attached, so nobody has to repeat themselves."
          }
        />
      ) : (
        <ul className="flex flex-col gap-2">
          {rows.map((conversation) => (
            <li key={conversation.id}>
              <Link
                href={`/chat/${conversation.id}`}
                className={cn(
                  "flex items-start gap-3 rounded-lg border border-line bg-surface p-3",
                  "hover:bg-surface-muted focus-visible:focus-ring",
                )}
              >
                <Avatar
                  src={conversation.participant_avatar_url || null}
                  name={conversation.participant_name}
                  size="md"
                  status={conversation.is_online ? "online" : "offline"}
                />
                <span className="flex min-w-0 flex-1 flex-col">
                  <span className="flex items-center gap-2">
                    <span className="truncate text-body-sm font-semibold text-ink">
                      {conversation.participant_name}
                    </span>
                    {conversation.context_type ? (
                      <Badge tone="neutral" size="sm">
                        {CONTEXT_LABEL[conversation.context_type] ?? conversation.context_type}
                      </Badge>
                    ) : null}
                    <span className="ml-auto shrink-0 text-caption text-ink-muted">
                      {formatRelative(conversation.last_message_at)}
                    </span>
                  </span>
                  <span className="truncate text-caption text-ink-muted">
                    {conversation.context_label ?? conversation.subject}
                  </span>
                  <span className="mt-0.5 line-clamp-1 text-body-sm text-ink">
                    {conversation.last_message}
                  </span>
                </span>
                {conversation.unread_count > 0 ? (
                  <span
                    className="mt-1 flex min-w-5 items-center justify-center rounded-full bg-accent px-1.5 text-caption font-semibold text-ink"
                    aria-label={`${conversation.unread_count} unread`}
                  >
                    {conversation.unread_count}
                  </span>
                ) : null}
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

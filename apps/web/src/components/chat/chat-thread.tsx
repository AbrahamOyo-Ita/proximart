"use client";

import {
  Avatar,
  Button,
  EmptyState,
  ErrorState,
  IconButton,
  Skeleton,
  Textarea,
  cn,
  toast,
} from "@proximart/ui";
import {
  ArrowDown,
  ArrowLeft,
  Check,
  CheckCheck,
  Clock,
  ImagePlus,
  Mic,
  MoreVertical,
  Paperclip,
  Send,
  ShieldCheck,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import type { Message } from "@proximart/shared";
import {
  useConversation,
  useMarkConversationRead,
  useMessages,
  useSendMessage,
} from "@/features/activity/queries";

type Pending = { id: string; body: string; at: string };

function dayKey(iso: string): string {
  return new Date(iso).toDateString();
}

/**
 * One thread.
 *
 * Three things here are non-negotiable: a message that has not left the device
 * says so ("Waiting for network"), a message the other side has read says so
 * (two ticks), and the safety banner appears in every new conversation — not in
 * a help page nobody opens.
 */
export function ChatThread({ conversationId }: { conversationId: string }) {
  const router = useRouter();
  const conversation = useConversation(conversationId);
  const messages = useMessages(conversationId);
  const send = useSendMessage(conversationId);
  const markRead = useMarkConversationRead();

  const [draft, setDraft] = useState("");
  const [pending, setPending] = useState<Pending[]>([]);
  const [online, setOnline] = useState(true);
  const [nearBottom, setNearBottom] = useState(true);
  const scroller = useRef<HTMLDivElement | null>(null);
  const recorder = useRef<MediaRecorder | null>(null);
  const [recording, setRecording] = useState(false);

  // Online state drives the outbox, and the outbox is what the customer sees.
  useEffect(() => {
    const update = () => setOnline(navigator.onLine);
    update();
    window.addEventListener("online", update);
    window.addEventListener("offline", update);
    return () => {
      window.removeEventListener("online", update);
      window.removeEventListener("offline", update);
    };
  }, []);

  useEffect(() => {
    if (conversationId) markRead.mutate(conversationId);
    // Read receipts are per conversation, once per mount.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [conversationId]);

  // A message queued offline goes out the moment the network returns.
  useEffect(() => {
    if (!online || pending.length === 0) return;
    const [first, ...rest] = pending;
    if (!first) return;
    send.mutate(
      { body: first.body },
      {
        onSuccess: () => {
          setPending(rest);
          toast.success("Message sent", { description: "It was waiting for the network." });
        },
        onError: () => undefined,
      },
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [online, pending]);

  useEffect(() => {
    if (!nearBottom) return;
    const node = scroller.current;
    if (node) node.scrollTop = node.scrollHeight;
  }, [messages.data, pending, nearBottom]);

  const grouped = useMemo(() => {
    const rows = messages.data ?? [];
    const groups: { day: string; items: Message[] }[] = [];
    for (const message of rows) {
      const key = dayKey(message.sent_at);
      const last = groups[groups.length - 1];
      if (last && last.day === key) last.items.push(message);
      else groups.push({ day: key, items: [message] });
    }
    return groups;
  }, [messages.data]);

  const submit = () => {
    const body = draft.trim();
    if (!body) return;
    setDraft("");
    if (!online) {
      setPending((current) => [...current, { id: `p-${Date.now()}`, body, at: new Date().toISOString() }]);
      return;
    }
    send.mutate(
      { body },
      {
        onError: () =>
          setPending((current) => [...current, { id: `p-${Date.now()}`, body, at: new Date().toISOString() }]),
      },
    );
  };

  const toggleRecording = async () => {
    if (recorder.current) {
      recorder.current.stop();
      recorder.current = null;
      setRecording(false);
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const instance = new MediaRecorder(stream);
      instance.onstop = () => {
        stream.getTracks().forEach((track) => track.stop());
        send.mutate(
          { body: "Voice note", kind: "voice", duration_seconds: 12 },
          { onSuccess: () => toast.success("Voice note sent") },
        );
      };
      recorder.current = instance;
      setRecording(true);
      instance.start();
    } catch {
      toast.error("Microphone blocked", { description: "Allow it in settings, or type instead." });
    }
  };

  if (conversation.isPending || messages.isPending) {
    return (
      <div className="flex flex-col gap-2">
        <Skeleton className="h-12 w-40" />
        <Skeleton className="h-16 w-3/4" />
        <Skeleton className="ml-auto h-16 w-2/3" />
        <Skeleton className="h-16 w-1/2" />
      </div>
    );
  }

  if (conversation.isError || messages.isError) {
    return (
      <ErrorState
        title="This conversation did not load"
        description="Nothing has been lost. Retry in a moment."
        onRetry={() => {
          void conversation.refetch();
          void messages.refetch();
        }}
        isRetrying={messages.isFetching}
      />
    );
  }

  if (!conversation.data) {
    return (
      <EmptyState
        illustration="no-messages"
        title="Conversation not found"
        body="It may have been with a professional whose account is closed."
        action={<Button onClick={() => router.push("/chat")}>All messages</Button>}
      />
    );
  }

  const person = conversation.data;

  return (
    <div className="flex h-[calc(100dvh-var(--header-height)-5rem)] flex-col">
      <header className="flex items-center gap-2 border-b border-line pb-2">
        <IconButton aria-label="Back to messages" size="sm" onClick={() => router.push("/chat")}>
          <ArrowLeft aria-hidden="true" className="size-4" />
        </IconButton>
        <Avatar src={person.participant_avatar_url || null} name={person.participant_name} size="sm" />
        <div className="min-w-0 flex-1">
          <p className="truncate text-body-sm font-semibold text-ink">{person.participant_name}</p>
          <p className="truncate text-caption text-ink-muted">
            {person.context_label ?? person.subject}
            {person.is_online ? " · online" : ""}
          </p>
        </div>
        <IconButton aria-label="Conversation options" size="sm">
          <MoreVertical aria-hidden="true" className="size-4" />
        </IconButton>
      </header>

      {!online ? (
        <p className="mt-2 flex items-center gap-1.5 rounded-sm bg-warning-soft px-2 py-1 text-caption text-warning-ink">
          <Clock aria-hidden="true" className="size-3.5" />
          You are offline. Messages stay on this device and send when the network returns.
        </p>
      ) : null}

      <div
        ref={scroller}
        onScroll={(event) => {
          const node = event.currentTarget;
          setNearBottom(node.scrollHeight - node.scrollTop - node.clientHeight < 120);
        }}
        className="flex-1 overflow-y-auto py-3"
        aria-live="polite"
      >
        <div className="mb-3 flex items-start gap-2 rounded-md border border-line bg-teal-50/60 p-2">
          <ShieldCheck aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-brand" />
          <p className="text-caption text-ink">
            Keep payments inside Proximart. Anyone asking you to pay before viewing, or sending a bank
            account number in chat, is a warning sign.
          </p>
        </div>

        {grouped.length === 0 ? (
          <p className="py-8 text-center text-body-sm text-ink-muted">
            No messages yet. Say hello — they can see the job this chat is about.
          </p>
        ) : null}

        {grouped.map((group) => (
          <section key={group.day} aria-label={group.day}>
            <p className="my-2 text-center text-caption text-ink-muted">
              {new Date(group.day).toLocaleDateString("en-NG", {
                weekday: "long",
                day: "numeric",
                month: "short",
              })}
            </p>
            <ul className="flex flex-col gap-1.5">
              {group.items.map((message) => (
                <MessageBubble
                  key={message.id}
                  message={message}
                  otherPartyId={person.participant_id}
                />
              ))}
            </ul>
          </section>
        ))}

        {pending.map((message) => (
          <div key={message.id} className="mt-1.5 flex justify-end">
            <div className="max-w-[80%] rounded-lg rounded-br-sm border border-dashed border-line bg-surface-muted px-3 py-2">
              <p className="text-body-sm text-ink">{message.body}</p>
              <p className="mt-1 flex items-center justify-end gap-1 text-caption text-ink-muted">
                <Clock aria-hidden="true" className="size-3" />
                Waiting for network
              </p>
            </div>
          </div>
        ))}
      </div>

      {!nearBottom ? (
        <button
          type="button"
          onClick={() => {
            const node = scroller.current;
            if (node) node.scrollTop = node.scrollHeight;
            setNearBottom(true);
          }}
          className="mx-auto mb-2 inline-flex items-center gap-1 rounded-full bg-ink px-3 py-1.5 text-caption text-white"
        >
          <ArrowDown aria-hidden="true" className="size-3.5" />
          Newest
        </button>
      ) : null}

      <form
        className="flex items-end gap-2 border-t border-line pt-2"
        onSubmit={(event) => {
          event.preventDefault();
          submit();
        }}
      >
        <div className="flex gap-1">
          <IconButton aria-label="Attach a photo" size="sm">
            <ImagePlus aria-hidden="true" className="size-4" />
          </IconButton>
          <IconButton aria-label="Attach a file" size="sm">
            <Paperclip aria-hidden="true" className="size-4" />
          </IconButton>
          <IconButton
            aria-label={recording ? "Stop and send the voice note" : "Record a voice note"}
            size="sm"
            variant={recording ? "primary" : "ghost"}
            onClick={() => void toggleRecording()}
          >
            <Mic aria-hidden="true" className="size-4" />
          </IconButton>
        </div>
        <Textarea
          aria-label="Message"
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
          rows={1}
          placeholder="Write a message"
          className="min-h-11"
          onKeyDown={(event) => {
            if (event.key === "Enter" && !event.shiftKey) {
              event.preventDefault();
              submit();
            }
          }}
        />
        <Button type="submit" size="md" className="size-11 px-0" aria-label="Send message">
          <Send aria-hidden="true" className="size-4" />
        </Button>
      </form>
    </div>
  );
}

function MessageBubble({
  message,
  otherPartyId,
}: {
  message: Message;
  otherPartyId: string;
}) {
  // Anyone who is not the other party in this thread is you.
  const mine = message.sender_id !== otherPartyId && !message.from_support;
  return (
    <li id={message.id} className={cn("flex", mine ? "justify-end" : "justify-start")}>
      <div
        className={cn(
          "max-w-[80%] rounded-lg px-3 py-2",
          mine ? "rounded-br-sm bg-brand text-white" : "rounded-bl-sm border border-line bg-surface text-ink",
        )}
      >
        {message.kind === "voice" ? (
          <div className="flex items-center gap-2">
            <Mic aria-hidden="true" className="size-4" />
            <span className="flex h-6 items-end gap-0.5" aria-hidden="true">
              {[4, 9, 6, 12, 7, 10, 5, 8].map((height, index) => (
                <span
                  key={index}
                  className={cn("w-0.5 rounded-full", mine ? "bg-white/80" : "bg-brand/60")}
                  style={{ height }}
                />
              ))}
            </span>
            <span className="text-caption">{message.duration_seconds ?? 0}s</span>
          </div>
        ) : message.kind === "image" && message.attachments?.[0] ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={message.attachments[0].url}
            alt={message.attachments[0].name ?? "Photo"}
            className="max-h-56 rounded-sm object-cover"
          />
        ) : (
          <p className="text-body-sm whitespace-pre-wrap">{message.body}</p>
        )}
        <p
          className={cn(
            "mt-1 flex items-center justify-end gap-1 text-[11px]",
            mine ? "text-white/75" : "text-ink-muted",
          )}
        >
          {new Date(message.sent_at).toLocaleTimeString("en-NG", { hour: "2-digit", minute: "2-digit" })}
          {mine ? (
            message.read_at ? (
              <CheckCheck aria-label="Read" className="size-3" />
            ) : (
              <Check aria-label="Sent" className="size-3" />
            )
          ) : null}
        </p>
      </div>
    </li>
  );
}

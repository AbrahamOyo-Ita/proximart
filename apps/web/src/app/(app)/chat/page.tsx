import type { Metadata } from "next";
import { ChatList } from "@/components/chat/chat-list";

export const metadata: Metadata = { title: "Messages — Proximart", robots: { index: false } };

export default function ChatPage() {
  return (
    <div className="mx-auto w-full max-w-3xl px-4 py-5 sm:px-6">
      <header className="mb-4 flex flex-col gap-1">
        <h1 className="text-h2 font-semibold text-ink">Messages</h1>
        <p className="text-body-sm text-ink-muted">
          Everything about a job stays in one thread: the quote, the photos, the address and the receipt.
        </p>
      </header>
      <ChatList />
    </div>
  );
}

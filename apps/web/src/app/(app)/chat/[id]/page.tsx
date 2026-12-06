import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ChatThread } from "@/components/chat/chat-thread";

export const metadata: Metadata = { title: "Conversation — Proximart", robots: { index: false } };

export default async function ChatThreadPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!id) notFound();
  return (
    <div className="mx-auto w-full max-w-3xl px-4 sm:px-6">
      <ChatThread conversationId={id} />
    </div>
  );
}

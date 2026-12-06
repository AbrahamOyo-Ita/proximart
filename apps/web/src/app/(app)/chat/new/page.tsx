import type { Metadata } from "next";
import { redirect } from "next/navigation";

export const metadata: Metadata = { title: "New message — Proximart", robots: { index: false } };

/**
 * "Message this professional" lands here. In this build a new thread is opened
 * server-side once the database exists; until then the customer is taken to
 * their conversations rather than a dead end.
 */
export default async function NewChatPage() {
  redirect("/chat");
}

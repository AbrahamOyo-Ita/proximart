import type { Metadata } from "next";
import { AuthPage } from "@/components/auth/auth-page";

export const metadata: Metadata = {
  title: "Create account",
  description: "Create your Proximart account for Calabar and Uyo in under a minute.",
};

function safeNext(value: string | string[] | undefined): string | null {
  const raw = typeof value === "string" ? value : Array.isArray(value) ? value[0] : undefined;
  if (!raw || !raw.startsWith("/") || raw.startsWith("//")) return null;
  return raw.slice(0, 200);
}

export default async function SignUpPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  return <AuthPage mode="sign-up" next={safeNext(params.next)} />;
}

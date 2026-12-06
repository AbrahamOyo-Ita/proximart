import type { Metadata } from "next";
import { AuthPage } from "@/components/auth/auth-page";

export const metadata: Metadata = {
  title: "Sign in",
  description: "Sign in to Proximart with your phone number, email or Google.",
};

/** Only same-site paths are honoured, so ?next= cannot be used as an open redirect. */
function safeNext(value: string | string[] | undefined): string | null {
  const raw = typeof value === "string" ? value : Array.isArray(value) ? value[0] : undefined;
  if (!raw || !raw.startsWith("/") || raw.startsWith("//")) return null;
  return raw.slice(0, 200);
}

export default async function SignInPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  return <AuthPage mode="sign-in" next={safeNext(params.next)} />;
}

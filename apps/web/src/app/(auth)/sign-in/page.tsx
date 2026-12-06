import type { Metadata } from "next";
import Link from "next/link";
import { SignInForm } from "@/components/auth/sign-in-form";

export const metadata: Metadata = {
  title: "Sign in",
  description: "Sign in to Proximart with your Nigerian phone number.",
};

export default function SignInPage() {
  return (
    <div className="flex flex-col gap-4">
      <SignInForm />
      <p className="text-center text-body-sm text-ink-muted">
        New to Proximart?{" "}
        <Link
          href="/sign-up"
          className="rounded-sm font-medium text-brand hover:underline focus-visible:focus-ring focus-visible:outline-none"
        >
          Create an account
        </Link>
      </p>
    </div>
  );
}

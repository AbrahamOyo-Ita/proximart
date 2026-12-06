import type { Metadata } from "next";
import Link from "next/link";
import { SignUpForm } from "@/components/auth/sign-up-form";

export const metadata: Metadata = {
  title: "Create account",
  description: "Create your Proximart account for Calabar and Uyo.",
};

export default function SignUpPage() {
  return (
    <div className="flex flex-col gap-4">
      <SignUpForm />
      <p className="text-center text-body-sm text-ink-muted">
        Already have an account?{" "}
        <Link
          href="/sign-in"
          className="rounded-sm font-medium text-brand hover:underline focus-visible:focus-ring focus-visible:outline-none"
        >
          Sign in
        </Link>
      </p>
    </div>
  );
}

import type { Metadata } from "next";
import { RequestWizard } from "@/components/activity/request-wizard";

export const metadata: Metadata = {
  title: "New request — Proximart",
  robots: { index: false },
};

/**
 * `/activity/requests/new` — one question per screen. A provider name in the
 * query string narrows the audience to that person.
 */
export default async function NewRequestPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const name = typeof params.name === "string" ? params.name : undefined;

  return (
    <div className="mx-auto w-full max-w-2xl px-4 py-5 sm:px-6">
      <RequestWizard providerName={name} />
    </div>
  );
}

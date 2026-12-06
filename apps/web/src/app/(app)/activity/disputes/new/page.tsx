import type { Metadata } from "next";
import { DisputeForm } from "@/components/activity/dispute-flow";

export const metadata: Metadata = { title: "Open a case — Proximart", robots: { index: false } };

const KINDS = ["booking", "order", "rental", "space"] as const;
type Kind = (typeof KINDS)[number];

function parseKind(value: string | string[] | undefined): Kind {
  const raw = typeof value === "string" ? value : undefined;
  return KINDS.find((kind) => kind === raw) ?? "booking";
}

export default async function NewDisputePage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const kind = parseKind(params.kind);
  const id = typeof params.id === "string" ? params.id : "";
  return (
    <div className="mx-auto w-full max-w-2xl px-4 py-5 sm:px-6">
      <DisputeForm subjectKind={kind} subjectId={id} />
    </div>
  );
}

"use client";

import {
  Badge,
  Button,
  Card,
  Chip,
  EmptyState,
  ErrorState,
  Skeleton,
  Textarea,
  cn,
  toast,
} from "@proximart/ui";
import { ArrowLeft, ShieldCheck, Upload } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import {
  DISPUTE_ISSUE_LABELS,
  DISPUTE_OUTCOME_LABELS,
  DISPUTE_STATUS_LABELS,
  type DisputeIssue,
  type DisputeOutcome,
} from "@proximart/shared";
import { useAppealDispute, useCreateDispute, useDispute } from "@/features/activity/queries";
import { formatKobo } from "@/components/detail/price-lines";

const ISSUES = Object.entries(DISPUTE_ISSUE_LABELS) as [DisputeIssue, string][];
const OUTCOMES = Object.entries(DISPUTE_OUTCOME_LABELS) as [DisputeOutcome, string][];

/** Opening a case: what happened, what you want, and what you can show. */
export function DisputeForm({
  subjectKind,
  subjectId,
}: {
  subjectKind: "booking" | "order" | "rental" | "space";
  subjectId: string;
}) {
  const router = useRouter();
  const create = useCreateDispute();
  const [issue, setIssue] = useState<DisputeIssue | null>(null);
  const [outcome, setOutcome] = useState<DisputeOutcome | null>(null);
  const [description, setDescription] = useState("");
  const [evidence, setEvidence] = useState<string[]>([]);
  const [error, setError] = useState<string | null>(null);

  const addFiles = async (files: FileList | null) => {
    if (!files) return;
    const picked = [...files].slice(0, 4 - evidence.length);
    const encoded = await Promise.all(
      picked.map(
        (file) =>
          new Promise<string>((resolve, reject) => {
            const reader = new FileReader();
            reader.onload = () => resolve(String(reader.result));
            reader.onerror = () => reject(new Error("read failed"));
            reader.readAsDataURL(file);
          }),
      ),
    );
    setEvidence((current) => [...current, ...encoded].slice(0, 4));
  };

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setError(null);
    if (!issue || !outcome || description.trim().length < 20) {
      setError("Pick what went wrong, what you want, and describe it in at least 20 characters.");
      return;
    }
    try {
      const dispute = await create.mutateAsync({
        subject_kind: subjectKind,
        subject_id: subjectId,
        issue,
        description: description.trim(),
        desired_outcome: outcome,
        evidence,
      });
      toast.success("Case opened", {
        description: "Both sides get a chance to explain. Most cases close within 72 hours.",
      });
      router.push(`/activity/disputes/${dispute.id}`);
    } catch {
      setError("We could not open the case. Nothing changed — try again.");
    }
  };

  return (
    <form onSubmit={submit} className="flex flex-col gap-4">
      <button
        type="button"
        onClick={() => router.back()}
        className="inline-flex w-fit items-center gap-1.5 text-body-sm font-medium text-ink-muted hover:text-ink"
      >
        <ArrowLeft aria-hidden="true" className="size-4" />
        Back
      </button>

      <header className="flex flex-col gap-1">
        <h1 className="text-h2 font-semibold text-ink">Open a case</h1>
        <p className="text-body-sm text-ink-muted">
          This is not a complaint box. A person reads it, asks the other side, and decides.
        </p>
      </header>

      <fieldset className="flex flex-col gap-2">
        <legend className="mb-1 text-body font-semibold text-ink">What went wrong?</legend>
        <div className="flex flex-wrap gap-1.5">
          {ISSUES.map(([value, label]) => (
            <Chip key={value} selected={issue === value} onClick={() => setIssue(value)}>
              {label}
            </Chip>
          ))}
        </div>
      </fieldset>

      <fieldset className="flex flex-col gap-2">
        <legend className="mb-1 text-body font-semibold text-ink">What outcome do you want?</legend>
        <div className="flex flex-col gap-1.5">
          {OUTCOMES.map(([value, label]) => (
            <label
              key={value}
              className={cn(
                "flex min-h-12 items-center gap-2 rounded-md border px-3",
                outcome === value ? "border-brand bg-teal-50" : "border-line bg-surface",
              )}
            >
              <input
                type="radio"
                name="outcome"
                checked={outcome === value}
                onChange={() => setOutcome(value)}
                className="size-4 accent-brand"
              />
              <span className="text-body-sm text-ink">{label}</span>
            </label>
          ))}
        </div>
      </fieldset>

      <Textarea
        label="What happened?"
        hint="Dates, times, what was agreed and what actually happened. Plain words."
        value={description}
        onChange={(event) => setDescription(event.target.value)}
        rows={5}
        maxLength={1_200}
        required
      />

      <div className="flex flex-col gap-2">
        <p className="text-body font-semibold text-ink">Evidence</p>
        <label className="flex min-h-20 cursor-pointer items-center justify-center gap-2 rounded-md border-2 border-dashed border-line bg-surface p-4 text-body-sm text-ink-muted hover:border-brand">
          <Upload aria-hidden="true" className="size-4" />
          Add up to four photos
          <input
            type="file"
            accept="image/*"
            multiple
            className="sr-only"
            onChange={(event) => void addFiles(event.target.files)}
          />
        </label>
        {evidence.length > 0 ? (
          <ul className="flex gap-2">
            {evidence.map((photo, index) => (
              <li key={index} className="relative">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={photo} alt={`Evidence ${index + 1}`} className="size-20 rounded-sm object-cover" />
                <button
                  type="button"
                  aria-label={`Remove evidence ${index + 1}`}
                  className="absolute top-1 right-1 rounded-full bg-ink/70 px-1.5 text-caption text-white"
                  onClick={() => setEvidence((current) => current.filter((_, i) => i !== index))}
                >
                  ×
                </button>
              </li>
            ))}
          </ul>
        ) : null}
        <p className="text-caption text-ink-muted">
          Photos stay between you, the other side and the person deciding the case.
        </p>
      </div>

      {error ? (
        <p role="alert" className="rounded-md border border-danger/40 bg-danger-soft p-3 text-body-sm text-danger">
          {error}
        </p>
      ) : null}

      <Button type="submit" isLoading={create.isPending}>
        <ShieldCheck aria-hidden="true" className="size-4" />
        Submit case
      </Button>
    </form>
  );
}

/** A case page: timeline, the other side's answer, the decision, an appeal. */
export function DisputeDetail({ id }: { id: string }) {
  const router = useRouter();
  const dispute = useDispute(id);
  const appeal = useAppealDispute(id);
  const [appealBody, setAppealBody] = useState("");

  if (dispute.isPending) return <Skeleton className="h-64 w-full rounded-lg" />;
  if (dispute.isError) {
    return (
      <ErrorState
        title="We could not load this case"
        description="The case is still open. Retry to read it."
        onRetry={() => void dispute.refetch()}
        isRetrying={dispute.isFetching}
      />
    );
  }
  if (!dispute.data) {
    return (
      <EmptyState
        illustration="no-results"
        title="Case not found"
        body="Check your activity for the right reference."
        action={<Button onClick={() => router.push("/activity")}>Back to activity</Button>}
      />
    );
  }

  const data = dispute.data;

  return (
    <div className="flex flex-col gap-4">
      <button
        type="button"
        onClick={() => router.push("/activity")}
        className="inline-flex w-fit items-center gap-1.5 text-body-sm font-medium text-ink-muted hover:text-ink"
      >
        <ArrowLeft aria-hidden="true" className="size-4" />
        Activity
      </button>

      <header className="flex flex-col gap-1">
        <div className="flex flex-wrap items-center gap-2">
          <Badge tone={data.status === "resolved" ? "success" : "warning"} size="sm">
            {DISPUTE_STATUS_LABELS[data.status]}
          </Badge>
          <span className="text-caption text-ink-muted">{data.reference}</span>
        </div>
        <h1 className="text-h2 font-semibold text-ink">{data.subject_label}</h1>
        <p className="text-body-sm text-ink-muted">
          With {data.other_party_name} · {DISPUTE_ISSUE_LABELS[data.issue]}
        </p>
      </header>

      <Card className="flex flex-col gap-2 p-4">
        <p className="text-caption text-ink-muted">What you asked for</p>
        <p className="text-body font-medium text-ink">{DISPUTE_OUTCOME_LABELS[data.desired_outcome]}</p>
        {data.decision ? (
          <div className="rounded-md bg-surface-muted p-3">
            <p className="text-body-sm font-semibold text-ink">Decision: {data.decision.outcome}</p>
            <p className="text-body-sm text-ink-muted">{data.decision.note}</p>
            {data.decision.amount_kobo && data.decision.amount_kobo > 0 ? (
              <p className="mt-1 text-body-sm font-medium text-ink">
                {formatKobo(data.decision.amount_kobo)} refunded to your Proximart balance.
              </p>
            ) : null}
          </div>
        ) : null}
      </Card>

      <section aria-labelledby="case-timeline" className="flex flex-col gap-2">
        <h2 id="case-timeline" className="text-h3 font-semibold text-ink">
          What has happened
        </h2>
        <ol className="flex flex-col">
          {data.timeline.map((event, index) => (
            <li key={`${event.at}-${index}`} className="flex gap-3">
              <span className="flex flex-col items-center">
                <span className="mt-1 size-2.5 rounded-full bg-brand" aria-hidden="true" />
                {index < data.timeline.length - 1 ? (
                  <span className="w-px flex-1 bg-line" aria-hidden="true" />
                ) : null}
              </span>
              <span className="min-w-0 pb-4">
                <span className="block text-body-sm font-medium text-ink">{event.title}</span>
                <span className="block text-caption text-ink-muted">
                  {event.actor === "you" ? "You" : event.actor === "proximart" ? "Proximart" : "The other side"} ·{" "}
                  {new Date(event.at).toLocaleString("en-NG", {
                    day: "numeric",
                    month: "short",
                    hour: "2-digit",
                    minute: "2-digit",
                  })}
                </span>
                <span className="mt-1 block max-w-prose text-body-sm text-ink-muted">{event.body}</span>
              </span>
            </li>
          ))}
        </ol>
      </section>

      {data.can_appeal ? (
        <form
          className="flex flex-col gap-2 rounded-lg border border-line bg-surface p-4"
          onSubmit={(event) => {
            event.preventDefault();
            appeal.mutate(appealBody, {
              onSuccess: () => {
                toast.success("Appeal sent", { description: "A different person reads appeals." });
                setAppealBody("");
              },
            });
          }}
        >
          <h2 className="text-body font-semibold text-ink">Disagree with the decision?</h2>
          <Textarea
            label="Why"
            value={appealBody}
            onChange={(event) => setAppealBody(event.target.value)}
            rows={3}
            hint="Appeals go to someone who did not decide the first time."
          />
          <Button type="submit" variant="outline" isLoading={appeal.isPending} disabled={appealBody.trim().length < 10}>
            Appeal
          </Button>
        </form>
      ) : null}

      <div className="flex flex-wrap gap-2 border-t border-line pt-4">
        <Button variant="ghost" size="sm" onClick={() => router.push("/chat")}>
          Talk to the other side
        </Button>
        <Button variant="ghost" size="sm" onClick={() => router.push("/help")}>
          Read how cases work
        </Button>
      </div>
    </div>
  );
}

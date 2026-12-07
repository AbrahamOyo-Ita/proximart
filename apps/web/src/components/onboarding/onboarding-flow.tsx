"use client";

import { Button, ProgressBar, cn, toast } from "@proximart/ui";
import { ArrowRight, Check, ChevronLeft, LogOut } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { ONBOARDING_ROLE_LABELS, type OnboardingDraft, type OnboardingRole } from "@proximart/shared";
import { useCompleteDraft, useDiscardDraft, useOnboardingDraft, useSaveDraft } from "@/features/onboarding/queries";
import { draftKey, idb } from "@/lib/idb";
import { useSessionStore } from "@/stores/session-store";
import { FINISH_COPY, stepsForRole, type StepData } from "./config";

/**
 * The onboarding shell: one step on screen, everything saved.
 *
 * Three things are load-bearing here and worth naming:
 *  - every answer is written to the repository *and* IndexedDB 700ms after it
 *    changes, so a dead battery costs one sentence, not ten steps;
 *  - returning after a break offers a resume card instead of silently dropping
 *    the person into step six;
 *  - nothing on this route is a dead end: save-and-exit is always in the header.
 */
export function OnboardingFlow({ role }: { role: OnboardingRole }) {
  const draft = useOnboardingDraft(role);
  const discard = useDiscardDraft(role);
  const steps = stepsForRole(role);

  const [start, setStart] = useState<{ data: StepData; step: number } | null>(null);

  if (draft.isPending) {
    return <FlowSkeleton label="Getting your answers back…" />;
  }

  if (draft.isError) {
    return (
      <div className="mx-auto flex w-full max-w-[560px] flex-col gap-4 px-4 py-16">
        <h1 className="text-h2 font-semibold text-ink">We could not load your progress</h1>
        <p className="text-body-sm text-ink-muted">
          That is on us, not you. Nothing was lost on our side — try again.
        </p>
        <Button onClick={() => void draft.refetch()} className="self-start">
          Try again
        </Button>
      </div>
    );
  }

  const saved = draft.data ?? null;

  if (start) {
    return (
      <Steps
        key={`${saved?.updated_at ?? "new"}-${start.step}`}
        role={role}
        steps={steps}
        initial={start.data}
        initialStep={start.step}
      />
    );
  }

  if (saved && saved.completed_at) {
    return <Finished role={role} onEdit={() => setStart({ data: saved.data as StepData, step: 0 })} />;
  }

  if (saved && saved.step > 0) {
    return (
      <Resume
        role={role}
        draft={saved}
        total={steps.length}
        onContinue={() => setStart({ data: saved.data as StepData, step: saved.step })}
        onStartOver={async () => {
          await discard.mutateAsync();
          await idb.delete(draftKey(role));
          setStart({ data: {}, step: 0 });
        }}
      />
    );
  }

  return <Steps role={role} steps={steps} initial={(saved?.data as StepData) ?? {}} initialStep={0} />;
}

function FlowSkeleton({ label }: { label: string }) {
  return (
    <div className="mx-auto flex w-full max-w-[560px] flex-col gap-4 px-4 py-16" aria-busy="true">
      <ProgressBar value={0} indeterminate size="sm" hideValue />
      <div className="h-7 w-2/3 animate-pulse rounded-md bg-surface-muted" />
      <div className="h-4 w-full animate-pulse rounded-md bg-surface-muted" />
      <div className="h-32 w-full animate-pulse rounded-lg bg-surface-muted" />
      <p className="text-caption text-ink-muted">{label}</p>
    </div>
  );
}

function Resume({
  role,
  draft,
  total,
  onContinue,
  onStartOver,
}: {
  role: OnboardingRole;
  draft: OnboardingDraft;
  total: number;
  onContinue: () => void;
  onStartOver: () => void | Promise<void>;
}) {
  const when = new Date(draft.updated_at);
  const relative = Number.isNaN(when.getTime()) ? "earlier" : describeWhen(when);

  return (
    <div className="mx-auto flex w-full max-w-[560px] flex-col gap-6 px-4 py-12">
      <div className="flex flex-col gap-2">
        <p className="text-caption font-medium tracking-wide text-ink-muted uppercase">
          {ONBOARDING_ROLE_LABELS[role]} setup · unfinished
        </p>
        <h1 className="text-h1 text-pretty text-ink">Pick up where you stopped?</h1>
        <p className="text-body-sm text-pretty text-ink-muted">
          You were on step {draft.step + 1} of {total}, {relative}. Your answers are saved.
        </p>
      </div>

      <div className="flex flex-col gap-2 sm:flex-row">
        <Button size="lg" onClick={onContinue} rightIcon={<ArrowRight className="size-4" />}>
          Continue where I stopped
        </Button>
        <Button size="lg" variant="ghost" onClick={() => void onStartOver()}>
          Start again from the beginning
        </Button>
      </div>

      <p className="text-caption text-ink-muted">
        Starting again removes the answers from this device. Nothing is published yet.
      </p>
    </div>
  );
}

function describeWhen(date: Date): string {
  const minutes = Math.round((Date.now() - date.getTime()) / 60_000);
  if (minutes < 1) return "just now";
  if (minutes < 60) return `${minutes} minutes ago`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return hours === 1 ? "an hour ago" : `${hours} hours ago`;
  const days = Math.round(hours / 24);
  return days === 1 ? "yesterday" : `${days} days ago`;
}

function Steps({
  role,
  steps,
  initial,
  initialStep,
}: {
  role: OnboardingRole;
  steps: ReturnType<typeof stepsForRole>;
  initial: StepData;
  initialStep: number;
}) {
  const router = useRouter();
  const user = useSessionStore((state) => state.user);
  const profile = useSessionStore((state) => state.profile);
  const save = useSaveDraft(role);
  const complete = useCompleteDraft(role);

  const [stepIndex, setStepIndex] = useState(() => Math.min(initialStep, steps.length - 1));
  const [data, setData] = useState<StepData>(() => ({
    display_name: user?.full_name ?? "",
    phone: user?.phone ?? "",
    city: profile ? "calabar" : null,
    ...initial,
  }));
  const [error, setError] = useState<string | null>(null);
  const [saveState, setSaveState] = useState<"idle" | "saving" | "saved">("idle");
  const [finishing, setFinishing] = useState(false);
  const headingRef = useRef<HTMLHeadingElement>(null);

  const step = steps[stepIndex]!;
  const isLast = stepIndex === steps.length - 1;

  const patch = useCallback((next: StepData) => {
    setData((current) => ({ ...current, ...next }));
    setError(null);
  }, []);

  // Autosave: both copies, debounced, and never on the first render.
  const dirty = useRef(false);
  useEffect(() => {
    if (!dirty.current) {
      dirty.current = true;
      return;
    }
    setSaveState("saving");
    const timer = window.setTimeout(() => {
      const snapshot = { data, step: stepIndex, updated_at: new Date().toISOString() };
      void idb.set(draftKey(role), snapshot);
      save.mutate(
        { step: stepIndex, data },
        { onSuccess: () => setSaveState("saved") },
      );
    }, 700);
    return () => window.clearTimeout(timer);
    // `save` is a stable mutation object; including it would loop.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data, stepIndex, role]);

  const goTo = (next: number) => {
    setStepIndex(next);
    setError(null);
    setFinishing(false);
    window.requestAnimationFrame(() => {
      window.scrollTo({ top: 0, behavior: "smooth" });
      headingRef.current?.focus();
    });
  };

  const next = async () => {
    const problem = step.validate?.(data) ?? null;
    if (problem) {
      setError(problem);
      return;
    }
    if (!isLast) {
      goTo(stepIndex + 1);
      return;
    }
    setFinishing(true);
    try {
      await complete.mutateAsync(data);
      await idb.delete(draftKey(role));
      toast.success("Published", { description: "Your answers are saved. Here is what happens next." });
      router.refresh();
    } catch {
      setError("We could not publish that just now. Your answers are saved — try once more.");
      setFinishing(false);
    }
  };

  const saveAndExit = async () => {
    try {
      await save.mutateAsync({ step: stepIndex, data });
      await idb.set(draftKey(role), {
        data,
        step: stepIndex,
        updated_at: new Date().toISOString(),
      });
    } finally {
      router.push("/home");
    }
  };

  const completed = complete.isSuccess;

  if (completed) {
    return <Finished role={role} onEdit={() => goTo(0)} />;
  }

  return (
    <div className="flex min-h-dvh flex-col">
      <header className="sticky top-0 z-10 border-b border-line bg-canvas/85 backdrop-blur-xl supports-[backdrop-filter]:bg-canvas/70">
        <div className="mx-auto flex w-full max-w-[720px] items-center justify-between gap-3 px-4 py-3">
          <button
            type="button"
            onClick={() => (stepIndex === 0 ? void saveAndExit() : goTo(stepIndex - 1))}
            className="inline-flex min-h-11 items-center gap-1 rounded-full pr-3 pl-1 text-body-sm font-medium text-ink-muted transition-colors duration-[var(--duration-fast)] hover:text-ink focus-visible:focus-ring focus-visible:outline-none"
          >
            <ChevronLeft aria-hidden="true" className="size-4" strokeWidth={1.75} />
            {stepIndex === 0 ? "Back to Proximart" : "Back"}
          </button>

          <p aria-live="polite" className="text-caption font-medium text-ink-muted tabular">
            {saveState === "saving" ? "Saving…" : saveState === "saved" ? "Saved" : `Step ${stepIndex + 1} of ${steps.length}`}
          </p>

          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => void saveAndExit()}
            leftIcon={<LogOut aria-hidden="true" className="size-4" />}
          >
            Save and exit
          </Button>
        </div>
        <ProgressBar
          value={stepIndex + 1}
          max={steps.length}
          size="sm"
          hideValue
          className="rounded-none"
        />
      </header>

      <main className="mx-auto flex w-full max-w-[720px] flex-1 flex-col gap-8 px-5 pt-10 pb-32 sm:pt-16">
        <div className="flex flex-col gap-3">
          <p className="pm-eyebrow text-ink-muted tabular" aria-hidden="true">
            <span className="size-1.5 rounded-full bg-lime" />
            {String(stepIndex + 1).padStart(2, "0")} / {String(steps.length).padStart(2, "0")}
          </p>
          <h1
            ref={headingRef}
            tabIndex={-1}
            className="text-h1 text-pretty text-ink outline-none"
          >
            {step.title}
          </h1>
          {step.description ? (
            <p className="max-w-[56ch] text-body text-pretty text-ink-muted">{step.description}</p>
          ) : null}
        </div>

        <div>{step.render({ data, patch })}</div>

        <p
          aria-live="assertive"
          className={cn(
            "text-body-sm text-danger-ink",
            error ? "rounded-md border border-danger/30 bg-danger-soft px-3 py-2" : "sr-only",
          )}
        >
          {error ?? ""}
        </p>
      </main>

      <div className="sticky bottom-0 border-t border-line bg-canvas/85 backdrop-blur-xl supports-[backdrop-filter]:bg-canvas/70">
        <div className="mx-auto flex w-full max-w-[720px] items-center justify-between gap-3 px-4 py-3 pb-[max(12px,env(safe-area-inset-bottom))]">
          <p className="hidden text-caption text-ink-muted sm:block">
            Saved on this device. Nothing is public until you publish.
          </p>
          <div className="flex w-full gap-2 sm:w-auto">
            {stepIndex > 0 ? (
              <Button
                type="button"
                variant="outline"
                size="lg"
                onClick={() => goTo(stepIndex - 1)}
                className="flex-1 sm:flex-none"
              >
                Back
              </Button>
            ) : null}
            <Button
              type="button"
              size="lg"
              onClick={() => void next()}
              isLoading={finishing}
              loadingText="Publishing…"
              className="flex-1 sm:flex-none"
              rightIcon={isLast ? <Check className="size-4" /> : <ArrowRight className="size-4" />}
            >
              {step.cta ?? (isLast ? "Publish" : "Continue")}
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}

function Finished({ role, onEdit }: { role: OnboardingRole; onEdit: () => void }) {
  const copy = FINISH_COPY[role];

  return (
    <div className="mx-auto flex w-full max-w-[620px] flex-col gap-6 px-4 py-16">
      <span
        aria-hidden="true"
        className="flex size-14 items-center justify-center rounded-full bg-teal-50 text-brand"
      >
        <Check className="size-7" strokeWidth={2.5} />
      </span>

      <div className="flex flex-col gap-2">
        <h1 className="text-display text-balance text-ink">{copy.title}</h1>
        <p className="text-body text-pretty text-ink-muted">{copy.lead}</p>
      </div>

      <ul className="flex flex-col gap-2">
        {copy.points.map((point) => (
          <li key={point} className="flex items-start gap-2 text-body-sm text-ink">
            <Check aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-success-ink" />
            <span className="text-ink-muted">{point}</span>
          </li>
        ))}
      </ul>

      <div className="flex flex-col gap-2 sm:flex-row">
        <Link
          href="/home"
          className="inline-flex min-h-12 items-center justify-center rounded-full bg-brand px-6 text-body font-medium text-white transition-colors duration-[var(--duration-fast)] hover:bg-teal-500 focus-visible:focus-ring-inverse focus-visible:outline-none"
        >
          Go to my home screen
        </Link>
        <Button variant="ghost" onClick={onEdit}>
          Change something
        </Button>
      </div>
    </div>
  );
}

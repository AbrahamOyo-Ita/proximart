"use client";

import {
  Badge,
  Button,
  Card,
  Chip,
  DatePicker,
  Input,
  ProgressBar,
  Textarea,
  cn,
  toast,
} from "@proximart/ui";
import { ArrowLeft, ArrowRight, Check, ImagePlus, Mic, ShieldCheck, Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  PROFESSIONAL_CATEGORY_LABELS,
  REQUEST_WIZARD_STEPS,
  type ProfessionalCategory,
  type RequestDraft,
  type RequestWizardStage,
} from "@proximart/shared";
import { useAreas } from "@/features/geo/queries";
import { useUiStore } from "@/stores/ui-store";
import { useCreateRequest } from "@/features/activity/queries";
import { getDraft, saveDraft, clearDraft } from "@/lib/request-draft";

const STAGES = REQUEST_WIZARD_STEPS.map((step) => step.stage);

const TRADES = Object.entries(PROFESSIONAL_CATEGORY_LABELS) as [ProfessionalCategory, string][];

function tradeLabel(category: string | null): string {
  return category ? (PROFESSIONAL_CATEGORY_LABELS[category as ProfessionalCategory] ?? category) : "Not chosen";
}

const WINDOWS = ["Morning (8am – 12pm)", "Afternoon (12pm – 4pm)", "Evening (4pm – 7pm)"];

function freshDraft(): RequestDraft {
  return {
    id: `draft-${Date.now().toString(36)}`,
    stage: "service",
    category: null,
    title: "",
    description: "",
    photos: [],
    voice_note: null,
    address_id: null,
    new_address: null,
    when: "asap",
    preferred_date: null,
    window: null,
    budget_min_kobo: null,
    budget_max_kobo: null,
    provider_mode: "match",
    provider_ids: [],
    updated_at: new Date().toISOString(),
  };
}

/**
 * The request wizard: one question per screen.
 *
 * The draft is written to IndexedDB on every keystroke (debounced) and restored
 * on open, so a phone call or a flat battery does not cost the description you
 * just wrote. Photos are compressed before they are stored — six full-size phone
 * photos would blow the storage quota and the mobile data allowance.
 */
export function RequestWizard({ providerName }: { providerName?: string }) {
  const router = useRouter();
  const citySlug = useUiStore((state) => state.citySlug);
  const areas = useAreas(citySlug);
  const createRequest = useCreateRequest();

  const [draft, setDraft] = useState<RequestDraft>(freshDraft);
  const [restored, setRestored] = useState(false);
  const [busy, setBusy] = useState(false);
  const [recording, setRecording] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const recorder = useRef<MediaRecorder | null>(null);
  const chunks = useRef<Blob[]>([]);

  // Restore once, after mount: IndexedDB is not available during render.
  useEffect(() => {
    let cancelled = false;
    void (async () => {
      const stored = await getDraft();
      if (cancelled) return;
      if (stored) {
        setDraft({ ...stored, updated_at: new Date().toISOString() });
        setRestored(true);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  // Save on change, debounced: the database is not a keystroke log.
  useEffect(() => {
    const handle = setTimeout(() => {
      void saveDraft({ ...draft, updated_at: new Date().toISOString() });
    }, 400);
    return () => clearTimeout(handle);
  }, [draft]);

  const patch = useCallback((next: Partial<RequestDraft>) => {
    setDraft((current) => ({ ...current, ...next, updated_at: new Date().toISOString() }));
  }, []);

  const index = STAGES.indexOf(draft.stage);
  const step = REQUEST_WIZARD_STEPS[index] ?? REQUEST_WIZARD_STEPS[0]!;

  const canContinue = (() => {
    switch (draft.stage) {
      case "service":
        return Boolean(draft.category);
      case "describe":
        return draft.description.trim().length >= 10;
      case "where":
        return Boolean(draft.address_id || (draft.new_address?.line && draft.new_address.area_slug));
      default:
        return true;
    }
  })();

  const goTo = (next: RequestWizardStage) => patch({ stage: next });
  const next = () => {
    if (!canContinue) return;
    goTo(STAGES[Math.min(STAGES.length - 1, index + 1)]!);
  };
  const back = () => {
    if (index === 0) {
      router.back();
      return;
    }
    goTo(STAGES[Math.max(0, index - 1)]!);
  };

  const addPhotos = async (files: FileList | null) => {
    if (!files) return;
    const room = Math.max(0, 6 - draft.photos.length);
    const picked = [...files].slice(0, room);
    if (picked.length < files.length) {
      toast.info("Six photos is the limit", {
        description: "More than six slows the upload and does not help the quote.",
      });
    }
    setBusy(true);
    try {
      const { default: imageCompression } = await import("browser-image-compression");
      const encoded = await Promise.all(
        picked.map(async (file) => {
          const compressed = await imageCompression(file, {
            maxWidthOrHeight: 1_400,
            maxSizeMB: 0.6,
            useWebWorker: true,
          });
          const dataUrl = await new Promise<string>((resolve) => {
            const reader = new FileReader();
            reader.onload = () => resolve(String(reader.result));
            reader.readAsDataURL(compressed);
          });
          return { url: dataUrl, alt: file.name.replace(/\.[a-z0-9]+$/i, "").slice(0, 60) };
        }),
      );
      patch({ photos: [...draft.photos, ...encoded].slice(0, 6) });
    } catch {
      toast.error("Those photos could not be read", { description: "Try a smaller one." });
    } finally {
      setBusy(false);
    }
  };

  const toggleRecording = async () => {
    if (recorder.current) {
      recorder.current.stop();
      recorder.current = null;
      setRecording(false);
      return;
    }
    if (!navigator.mediaDevices?.getUserMedia) {
      toast.error("This browser cannot record audio", {
        description: "Typing the problem works just as well.",
      });
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const instance = new MediaRecorder(stream);
      chunks.current = [];
      instance.ondataavailable = (event) => chunks.current.push(event.data);
      instance.onstop = () => {
        stream.getTracks().forEach((track) => track.stop());
        const blob = new Blob(chunks.current, { type: instance.mimeType || "audio/webm" });
        const reader = new FileReader();
        reader.onload = () =>
          patch({
            voice_note: {
              data_url: String(reader.result),
              duration_seconds: Math.max(1, Math.round(blob.size / 8_000)),
            },
          });
        reader.readAsDataURL(blob);
      };
      recorder.current = instance;
      setRecording(true);
      instance.start();
      toast.info("Recording", { description: "Tap the microphone again to stop." });
    } catch {
      toast.error("Microphone blocked", {
        description: "Allow the microphone in your browser settings, or just type it.",
      });
    }
  };

  const submit = async () => {
    setError(null);
    const category = draft.category;
    if (!category) return;
    try {
      const created = await createRequest.mutateAsync({
        ...draft,
        title: draft.title.trim() || tradeLabel(category),
      });
      await clearDraft();
      toast.success("Request sent", {
        description: "Verified professionals in your area can now quote. You will be notified.",
      });
      router.push(`/activity/requests/${created.id}`);
    } catch {
      setError(
        "We could not send that request. Nothing was charged and your draft is still on this device.",
      );
    }
  };

  const progress = Math.round(((index + 1) / STAGES.length) * 100);

  return (
    <div className="flex flex-col gap-4 pb-24">
      <header className="flex flex-col gap-2">
        <div className="flex items-center justify-between gap-2">
          <p className="text-caption font-medium tracking-wide text-ink-muted uppercase">
            Step {index + 1} of {STAGES.length}
          </p>
          {restored ? (
            <Badge tone="info" size="sm">
              Draft restored
            </Badge>
          ) : null}
        </div>
        <ProgressBar value={progress} label="Request progress" />
        <h1 className="text-h2 font-semibold text-balance text-ink">{step.title}</h1>
        <p className="text-body-sm text-pretty text-ink-muted">{step.description}</p>
      </header>

      <div className="flex flex-col gap-3">
        {draft.stage === "service" ? (
          <div className="grid gap-2 sm:grid-cols-2">
            {TRADES.map(([value, label]) => (
              <button
                key={value}
                type="button"
                onClick={() => patch({ category: value, title: label })}
                aria-pressed={draft.category === value}
                className={cn(
                  "flex min-h-14 items-center justify-between rounded-md border px-3 text-left text-body transition-colors",
                  "focus-visible:focus-ring focus-visible:outline-none",
                  draft.category === value
                    ? "border-brand bg-teal-50 font-semibold text-brand"
                    : "border-line bg-surface text-ink hover:bg-surface-muted",
                )}
              >
                {label}
                {draft.category === value ? <Check aria-hidden="true" className="size-4" /> : null}
              </button>
            ))}
          </div>
        ) : null}

        {draft.stage === "describe" ? (
          <div className="flex flex-col gap-3">
            <Textarea
              label="What is happening?"
              hint="Plain words are fine. “The tap in the kitchen is leaking under the sink” is a good start."
              value={draft.description}
              onChange={(event) => patch({ description: event.target.value })}
              rows={6}
              maxLength={800}
              required
            />
            <Card className="flex flex-wrap items-center gap-2 p-3">
              <Button variant="outline" size="sm" onClick={toggleRecording}>
                <Mic aria-hidden="true" className="size-4" />
                {recording ? "Stop recording" : "Record a voice note"}
              </Button>
              {draft.voice_note ? (
                <>
                  <span className="text-caption text-ink-muted">
                    {draft.voice_note.duration_seconds}s recorded
                  </span>
                  <Button variant="ghost" size="sm" onClick={() => patch({ voice_note: null })}>
                    <Trash2 aria-hidden="true" className="size-4" />
                    Remove
                  </Button>
                </>
              ) : (
                <span className="text-caption text-ink-muted">
                  Optional. Some people explain a leak better out loud.
                </span>
              )}
            </Card>
          </div>
        ) : null}

        {draft.stage === "photos" ? (
          <div className="flex flex-col gap-3">
            <label
              className={cn(
                "flex min-h-32 cursor-pointer flex-col items-center justify-center gap-2 rounded-lg border-2 border-dashed border-line bg-surface p-6 text-center",
                "hover:border-brand focus-within:focus-ring",
              )}
            >
              <ImagePlus aria-hidden="true" className="size-6 text-brand" />
              <span className="text-body font-medium text-ink">Add photos</span>
              <span className="text-caption text-ink-muted">
                Up to six. Compressed on your phone before they leave it.
              </span>
              <input
                type="file"
                accept="image/*"
                multiple
                className="sr-only"
                onChange={(event) => void addPhotos(event.target.files)}
              />
            </label>
            {busy ? <p className="text-caption text-ink-muted">Compressing photos…</p> : null}
            {draft.photos.length > 0 ? (
              <ul className="grid grid-cols-3 gap-2 sm:grid-cols-6">
                {draft.photos.map((photo, photoIndex) => (
                  <li key={`${photo.url.slice(0, 24)}-${photoIndex}`} className="relative">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={photo.url}
                      alt={photo.alt}
                      className="aspect-square w-full rounded-sm object-cover"
                    />
                    <button
                      type="button"
                      aria-label={`Remove ${photo.alt}`}
                      className="absolute top-1 right-1 rounded-full bg-ink/70 p-1 text-white"
                      onClick={() =>
                        patch({ photos: draft.photos.filter((_, index) => index !== photoIndex) })
                      }
                    >
                      <Trash2 aria-hidden="true" className="size-3" />
                    </button>
                  </li>
                ))}
              </ul>
            ) : null}
          </div>
        ) : null}

        {draft.stage === "where" ? (
          <div className="flex flex-col gap-3">
            <fieldset className="flex flex-col gap-2">
              <legend className="mb-1 text-body-sm font-medium text-ink">Saved places</legend>
              {(areas.data ?? []).slice(0, 8).map((area) => (
                <label
                  key={area.id}
                  className="flex min-h-12 items-center gap-2 rounded-md border border-line bg-surface px-3"
                >
                  <input
                    type="radio"
                    name="area"
                    checked={draft.new_address?.area_slug === area.slug}
                    onChange={() =>
                      patch({
                        address_id: null,
                        new_address: { line: "", area_slug: area.slug, landmark: "" },
                      })
                    }
                    className="size-4 accent-brand"
                  />
                  <span className="text-body-sm text-ink">{area.name}</span>
                </label>
              ))}
            </fieldset>

            <Input
              label="Street or landmark"
              hint="Providers only see your area until you accept a quote."
              value={draft.new_address?.landmark ?? ""}
              onChange={(event) =>
                patch({
                  new_address: {
                    line: draft.new_address?.line ?? "",
                    area_slug: draft.new_address?.area_slug ?? "",
                    landmark: event.target.value,
                  },
                })
              }
              placeholder="e.g. opposite the Zenith Bank on Marian Road"
            />
            <p className="flex items-start gap-1.5 text-caption text-ink-muted">
              <ShieldCheck aria-hidden="true" className="mt-0.5 size-3.5 shrink-0 text-brand" />
              Exact addresses are shared only after you accept someone&apos;s quote.
            </p>
          </div>
        ) : null}

        {draft.stage === "when" ? (
          <div className="flex flex-col gap-2">
            {[
              { value: "asap" as const, label: "As soon as possible", hint: "Usually within a few hours" },
              { value: "date" as const, label: "A specific day", hint: "Pick a date and a window" },
              { value: "flexible" as const, label: "I am flexible", hint: "Often gets the best price" },
            ].map((option) => (
              <button
                key={option.value}
                type="button"
                onClick={() => patch({ when: option.value })}
                aria-pressed={draft.when === option.value}
                className={cn(
                  "flex flex-col rounded-md border px-3 py-2 text-left",
                  draft.when === option.value
                    ? "border-brand bg-teal-50"
                    : "border-line bg-surface hover:bg-surface-muted",
                )}
              >
                <span className="text-body font-medium text-ink">{option.label}</span>
                <span className="text-caption text-ink-muted">{option.hint}</span>
              </button>
            ))}
            {draft.when === "date" ? (
              <div className="flex flex-col gap-2">
                <DatePicker
                  label="Which day?"
                  value={draft.preferred_date ?? ""}
                  onChange={(value) => patch({ preferred_date: value || null })}
                  min={new Date().toLocaleDateString("en-CA")}
                  hint="Today or later. The professional confirms the window."
                />
                <div className="flex flex-wrap gap-1.5">
                  {WINDOWS.map((window) => (
                    <Chip
                      key={window}
                      selected={draft.window === window}
                      onClick={() => patch({ window })}
                    >
                      {window}
                    </Chip>
                  ))}
                </div>
              </div>
            ) : null}
          </div>
        ) : null}

        {draft.stage === "budget" ? (
          <div className="flex flex-col gap-3">
            <p className="text-body-sm text-ink-muted">
              Optional. A range gets you quotes that fit instead of guesses.
            </p>
            <div className="flex flex-wrap items-end gap-2">
              <Input
                label="From"
                type="number"
                inputMode="numeric"
                min={0}
                step={500}
                value={draft.budget_min_kobo ? draft.budget_min_kobo / 100 : ""}
                onChange={(event) =>
                  patch({ budget_min_kobo: event.target.value ? Number(event.target.value) * 100 : null })
                }
                placeholder="5,000"
              />
              <Input
                label="To"
                type="number"
                inputMode="numeric"
                min={0}
                step={500}
                value={draft.budget_max_kobo ? draft.budget_max_kobo / 100 : ""}
                onChange={(event) =>
                  patch({ budget_max_kobo: event.target.value ? Number(event.target.value) * 100 : null })
                }
                placeholder="20,000"
              />
            </div>
            <p className="text-caption text-ink-muted">
              Prices are shown in naira. Proximart adds a 5% service fee (₦100–₦2,500) at checkout.
            </p>
          </div>
        ) : null}

        {draft.stage === "who" ? (
          <div className="flex flex-col gap-2">
            <button
              type="button"
              onClick={() => patch({ provider_mode: "match" })}
              aria-pressed={draft.provider_mode === "match"}
              className={cn(
                "flex flex-col rounded-md border px-3 py-2 text-left",
                draft.provider_mode === "match"
                  ? "border-brand bg-teal-50"
                  : "border-line bg-surface hover:bg-surface-muted",
              )}
            >
              <span className="text-body font-medium text-ink">Match me with up to 5</span>
              <span className="text-caption text-ink-muted">
                The best-rated people nearby who do this work.
              </span>
            </button>
            <button
              type="button"
              onClick={() => patch({ provider_mode: "choose" })}
              aria-pressed={draft.provider_mode === "choose"}
              className={cn(
                "flex flex-col rounded-md border px-3 py-2 text-left",
                draft.provider_mode === "choose"
                  ? "border-brand bg-teal-50"
                  : "border-line bg-surface hover:bg-surface-muted",
              )}
            >
              <span className="text-body font-medium text-ink">
                {providerName ? `Only ${providerName}` : "I will pick who sees it"}
              </span>
              <span className="text-caption text-ink-muted">
                Choose specific people from their profiles.
              </span>
            </button>
          </div>
        ) : null}

        {draft.stage === "review" ? (
          <div className="flex flex-col gap-3">
            <Card className="flex flex-col gap-2 p-4">
              <p className="text-caption text-ink-muted">Service</p>
              <p className="text-body font-semibold text-ink">
                {tradeLabel(draft.category)}
              </p>
              <p className="text-caption text-ink-muted">What you described</p>
              <p className="text-body-sm text-ink">{draft.description}</p>
              <p className="text-caption text-ink-muted">
                {draft.photos.length} photo{draft.photos.length === 1 ? "" : "s"}
                {draft.voice_note ? " · voice note" : ""}
              </p>
              <p className="text-caption text-ink-muted">When</p>
              <p className="text-body-sm text-ink">
                {draft.when === "asap"
                  ? "As soon as possible"
                  : draft.when === "flexible"
                    ? "Flexible"
                    : `${draft.preferred_date ?? "A day"} ${draft.window ?? ""}`}
              </p>
              <p className="text-caption text-ink-muted">Where</p>
              <p className="text-body-sm text-ink">
                {draft.new_address?.area_slug
                  ? areas.data?.find((area) => area.slug === draft.new_address?.area_slug)?.name
                  : "Not chosen"}{" "}
                · exact address hidden until you accept
              </p>
              {draft.budget_max_kobo ? (
                <p className="text-body-sm text-ink">
                  Budget{" "}
                  {draft.budget_min_kobo
                    ? `₦${(draft.budget_min_kobo / 100).toLocaleString("en-NG")} – `
                    : "up to "}
                  ₦{(draft.budget_max_kobo / 100).toLocaleString("en-NG")}
                </p>
              ) : null}
            </Card>
            {error ? (
              <p role="alert" className="rounded-md border border-danger/40 bg-danger-soft p-3 text-body-sm text-danger">
                {error}
              </p>
            ) : null}
            <p className="text-caption text-ink-muted">
              Providers see exactly this. Sending is free, and you are not obliged to accept any quote.
            </p>
          </div>
        ) : null}
      </div>

      <div className="fixed inset-x-0 bottom-0 z-30 border-t border-line bg-surface/95 px-3 py-2 backdrop-blur sm:static sm:border-0 sm:bg-transparent sm:px-0 sm:backdrop-blur-none">
        <div className="mx-auto flex max-w-lg items-center gap-2 sm:max-w-none">
          <Button variant="ghost" onClick={back}>
            <ArrowLeft aria-hidden="true" className="size-4" />
            Back
          </Button>
          {draft.stage === "review" ? (
            <Button className="flex-1 sm:flex-none" onClick={() => void submit()} isLoading={createRequest.isPending}>
              Send request
            </Button>
          ) : (
            <Button className="flex-1 sm:flex-none" onClick={next} disabled={!canContinue}>
              Continue
              <ArrowRight aria-hidden="true" className="size-4" />
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}

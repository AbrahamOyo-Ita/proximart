"use client";

import {
  Badge,
  Button,
  Card,
  Chip,
  Dialog,
  DialogBody,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DatePicker,
  DialogTitle,
  ErrorState,
  Input,
  Skeleton,
  Switch,
  Textarea,
  cn,
  toast,
} from "@proximart/ui";
import {
  Camera,
  Check,
  ClipboardCheck,
  LocateFixed,
  MapPin,
  Plus,
  Send,
  Trash2,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import {
  PRO_BOOKING_LABELS,
  PRO_BOOKING_SEQUENCE,
  quoteTotals,
  type ProBooking,
  type ProBookingStatus,
  type QuoteDraft,
  type QuoteLine,
} from "@proximart/shared";
import { useAdvanceBooking, useLead, useProBooking, useSendQuote } from "@/features/pro/queries";
import { formatKobo } from "@/components/detail/price-lines";
import { compressPhotos } from "@/lib/photo";
import { AiSoon } from "./pro-panels";

const line = (id: string, description = ""): QuoteLine => ({ id, description, quantity: 1, unit_price_kobo: 0 });
const today = () => new Date().toISOString().slice(0, 10);
const plusDays = (days: number) => new Date(Date.now() + days * 86_400_000).toISOString().slice(0, 10);

function useDraft(leadId: string): [QuoteDraft, (patch: Partial<QuoteDraft>) => void] {
  const [draft, setDraft] = useState<QuoteDraft>({
    lead_id: leadId,
    labour: [line("lab-1", "Labour")],
    materials: [],
    materials_included: "",
    materials_excluded: "",
    visit_fee_kobo: 0,
    transport_fee_kobo: 0,
    duration_hours: 2,
    start_date: today(),
    correction_days: 7,
    deposit_percent: 30,
    notes: "",
    expires_at: plusDays(7),
  });
  return [draft, (patch) => setDraft((current) => ({ ...current, ...patch }))];
}

export function QuoteBuilder({ leadId }: { leadId: string }) {
  const lead = useLead(leadId);
  const send = useSendQuote();
  const router = useRouter();
  const [draft, patch] = useDraft(leadId);
  const [preview, setPreview] = useState(false);
  const totals = quoteTotals(draft);

  if (lead.isPending) return <Skeleton className="h-72 w-full rounded-lg" />;
  if (lead.isError || !lead.data)
    return <ErrorState title="That request could not be opened" description="It may have expired. Check the inbox." onRetry={() => void lead.refetch()} isRetrying={lead.isFetching} />;

  const request = lead.data;

  const updateLine = (group: "labour" | "materials", id: string, change: Partial<QuoteLine>) =>
    patch({ [group]: draft[group].map((row) => (row.id === id ? { ...row, ...change } : row)) } as Partial<QuoteDraft>);

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-4 px-4 py-4 sm:px-6">
      <div>
        <Link href="/pro?tab=leads" className="text-body-sm text-brand hover:underline">
          ← Leads
        </Link>
        <h1 className="text-h2 font-semibold text-ink">{request.title}</h1>
        <p className="text-body-sm text-ink-muted">
          {request.customer_name} · {request.area} · {request.distance_km} km · wanted{" "}
          {new Date(request.requested_for).toLocaleDateString("en-NG", { weekday: "short", day: "numeric", month: "short" })}
        </p>
      </div>

      <Card className="flex flex-col gap-1 p-4">
        <p className="text-body-sm text-ink">{request.description}</p>
        <p className="text-caption text-ink-muted">
          Budget {formatKobo(request.budget_min_kobo)}–{formatKobo(request.budget_max_kobo)} · {request.quotes_sent} quotes already sent
        </p>
      </Card>

      <Card className="flex flex-col gap-3 p-4">
        <div className="flex items-center justify-between">
          <h2 className="text-body font-semibold text-ink">Labour</h2>
          <Button size="sm" variant="ghost" onClick={() => patch({ labour: [...draft.labour, line(`lab-${Date.now()}`)] })}>
            <Plus aria-hidden="true" className="size-4" />
            Line
          </Button>
        </div>
        {draft.labour.map((row) => (
          <LineRow key={row.id} row={row} onChange={(change) => updateLine("labour", row.id, change)} onRemove={() => patch({ labour: draft.labour.filter((item) => item.id !== row.id) })} />
        ))}

        <div className="flex items-center justify-between border-t border-line pt-2">
          <h2 className="text-body font-semibold text-ink">Materials</h2>
          <Button size="sm" variant="ghost" onClick={() => patch({ materials: [...draft.materials, line(`mat-${Date.now()}`)] })}>
            <Plus aria-hidden="true" className="size-4" />
            Line
          </Button>
        </div>
        {draft.materials.length === 0 ? (
          <p className="text-caption text-ink-muted">No materials on this quote — say so below so the customer is not left guessing.</p>
        ) : null}
        {draft.materials.map((row) => (
          <LineRow key={row.id} row={row} onChange={(change) => updateLine("materials", row.id, change)} onRemove={() => patch({ materials: draft.materials.filter((item) => item.id !== row.id) })} />
        ))}

        <div className="grid gap-2 sm:grid-cols-2">
          <Textarea label="Materials included" rows={2} value={draft.materials_included} onChange={(event) => patch({ materials_included: event.target.value })} hint="What the price covers." />
          <Textarea label="Materials not included" rows={2} value={draft.materials_excluded} onChange={(event) => patch({ materials_excluded: event.target.value })} hint="What the customer buys separately." />
        </div>
      </Card>

      <Card className="flex flex-col gap-3 p-4">
        <h2 className="text-body font-semibold text-ink">Fees and timing</h2>
        <div className="grid gap-2 sm:grid-cols-2">
          <Input label="Visit fee (₦)" type="number" min={0} value={String(draft.visit_fee_kobo / 100)} onChange={(event) => patch({ visit_fee_kobo: Math.round(Number(event.target.value) * 100) })} />
          <Input label="Transport (₦)" type="number" min={0} value={String(draft.transport_fee_kobo / 100)} onChange={(event) => patch({ transport_fee_kobo: Math.round(Number(event.target.value) * 100) })} />
          <Input label="Duration (hours)" type="number" min={1} value={String(draft.duration_hours)} onChange={(event) => patch({ duration_hours: Number(event.target.value) })} />
          <DatePicker label="Start date" value={draft.start_date} onChange={(value) => patch({ start_date: value })} />
          <Input label="Correction period (days)" type="number" min={1} value={String(draft.correction_days)} onChange={(event) => patch({ correction_days: Number(event.target.value) })} hint="Free return visits after the job." />
          <Input label="Deposit (%)" type="number" min={0} max={100} value={String(draft.deposit_percent)} onChange={(event) => patch({ deposit_percent: Math.min(100, Math.max(0, Number(event.target.value))) })} />
          <DatePicker label="Quote expires" value={draft.expires_at} min={draft.start_date} onChange={(value) => patch({ expires_at: value })} hint="After the start date." />
        </div>
        <Textarea label="Notes for the customer" rows={3} value={draft.notes} onChange={(event) => patch({ notes: event.target.value })} placeholder="Anything they should know before accepting." />
        <AiSoon />
      </Card>

      <Card className="flex flex-col gap-2 p-4">
        <h2 className="text-body font-semibold text-ink">Live total</h2>
        <dl className="flex flex-col gap-1 text-body-sm">
          {[
            ["Labour", totals.labour_kobo],
            ["Materials", totals.materials_kobo],
            ["Visit and transport", draft.visit_fee_kobo + draft.transport_fee_kobo],
            ["Proximart fee (5%)", totals.service_fee_kobo],
          ].map(([label, value]) => (
            <div key={String(label)} className="flex justify-between">
              <dt className="text-ink-muted">{label}</dt>
              <dd className="tabular-nums text-ink">{formatKobo(Number(value))}</dd>
            </div>
          ))}
          <div className="flex justify-between border-t border-line pt-1 text-body font-semibold">
            <dt>Customer pays</dt>
            <dd className="tabular-nums">{formatKobo(totals.total_kobo)}</dd>
          </div>
          <div className="flex justify-between text-caption text-ink-muted">
            <dt>Deposit at acceptance ({draft.deposit_percent}%)</dt>
            <dd className="tabular-nums">{formatKobo(totals.deposit_kobo)}</dd>
          </div>
        </dl>
      </Card>

      <div className="flex flex-wrap gap-2">
        <Button
          isLoading={send.isPending}
          disabled={totals.subtotal_kobo <= 0}
          onClick={() =>
            send.mutate(draft, {
              onSuccess: (result) => {
                toast.success("Quote sent", { description: `${formatKobo(result.total_kobo)} — the customer has 48 hours to accept.` });
                router.push("/pro?tab=leads");
              },
              onError: () => toast.error("The quote did not send", { description: "Nothing was charged. Try again." }),
            })
          }
        >
          <Send aria-hidden="true" className="size-4" />
          Send quote
        </Button>
        <Button variant="outline" onClick={() => setPreview(true)}>
          Preview as the customer sees it
        </Button>
      </div>
      {totals.subtotal_kobo <= 0 ? (
        <p className="text-caption text-ink-muted">Add a labour or material line before sending — a ₦0 quote cannot be accepted.</p>
      ) : null}

      <Dialog open={preview} onOpenChange={setPreview}>
        <DialogContent size="md">
          <DialogHeader>
            <DialogTitle>{request.title}</DialogTitle>
            <DialogDescription>This is exactly what lands in the customer&apos;s app.</DialogDescription>
          </DialogHeader>
          <DialogBody className="flex flex-col gap-3 text-body-sm">
            <p className="text-ink-muted">Quote from Emeka Nwosu · electrician</p>
            <ul className="flex flex-col gap-1">
              {[...draft.labour, ...draft.materials].filter((row) => row.description).map((row) => (
                <li key={row.id} className="flex justify-between">
                  <span className="text-ink">
                    {row.description} × {row.quantity}
                  </span>
                  <span className="tabular-nums text-ink">{formatKobo(row.quantity * row.unit_price_kobo)}</span>
                </li>
              ))}
            </ul>
            {draft.materials_included ? <p className="text-ink-muted">Included: {draft.materials_included}</p> : null}
            {draft.materials_excluded ? <p className="text-ink-muted">Not included: {draft.materials_excluded}</p> : null}
            <p className="text-ink-muted">
              {draft.duration_hours} hours · starts {new Date(`${draft.start_date}T09:00:00`).toLocaleDateString("en-NG", { day: "numeric", month: "long" })} · {draft.correction_days}-day correction period
            </p>
            {draft.notes ? <p className="text-ink">{draft.notes}</p> : null}
            <p className="text-h3 font-semibold text-ink">{formatKobo(totals.total_kobo)}</p>
            <p className="text-caption text-ink-muted">
              {formatKobo(totals.deposit_kobo)} deposit now, the rest when you confirm the work is done. Money is held by Proximart.
            </p>
          </DialogBody>
          <DialogFooter>
            <Button onClick={() => setPreview(false)}>Close preview</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function LineRow({
  row,
  onChange,
  onRemove,
}: {
  row: QuoteLine;
  onChange: (change: Partial<QuoteLine>) => void;
  onRemove: () => void;
}) {
  return (
    <div className="flex items-end gap-2">
      <Input
        aria-label="Description"
        placeholder="What is it?"
        value={row.description}
        onChange={(event) => onChange({ description: event.target.value })}
        className="flex-1"
      />
      <Input aria-label="Quantity" type="number" min={1} value={String(row.quantity)} onChange={(event) => onChange({ quantity: Math.max(1, Number(event.target.value)) })} className="w-16" />
      <Input aria-label="Unit price in naira" type="number" min={0} value={String(row.unit_price_kobo / 100)} onChange={(event) => onChange({ unit_price_kobo: Math.round(Number(event.target.value) * 100) })} className="w-28" />
      <button type="button" aria-label="Remove line" onClick={onRemove} className="flex size-11 shrink-0 items-center justify-center rounded-sm text-danger hover:bg-danger/10">
        <Trash2 aria-hidden="true" className="size-4" />
      </button>
    </div>
  );
}

/* ------------------------------------------------------------ booking flow */

const NEXT_ACTION: Partial<Record<ProBookingStatus, { label: string; next: ProBookingStatus }>> = {
  pending: { label: "Confirm booking", next: "confirmed" },
  confirmed: { label: "I am on the way", next: "on_the_way" },
  on_the_way: { label: "I have arrived", next: "arrived" },
  arrived: { label: "Start work", next: "in_progress" },
  in_progress: { label: "Mark as completed", next: "completed" },
};

export function BookingRunner({ id }: { id: string }) {
  const booking = useProBooking(id);
  const advance = useAdvanceBooking(id);
  const [shareLocation, setShareLocation] = useState(true);
  const [locationDialog, setLocationDialog] = useState(false);
  const [completeDialog, setCompleteDialog] = useState(false);
  const [photos, setPhotos] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);

  if (booking.isPending) return <Skeleton className="h-72 w-full rounded-lg" />;
  if (booking.isError || !booking.data)
    return <ErrorState title="That job could not be opened" description="It may have been cancelled." onRetry={() => void booking.refetch()} isRetrying={booking.isFetching} />;

  const job: ProBooking = booking.data;
  const action = NEXT_ACTION[job.status];
  const nextIndex = PRO_BOOKING_SEQUENCE.indexOf(job.status);

  const run = (next: ProBookingStatus, options?: { shared_location?: boolean; after_photos?: string[] }) =>
    advance.mutate(
      { status: next, ...options },
      {
        onSuccess: () => {
          toast.success(PRO_BOOKING_LABELS[next], { description: "The customer has been told." });
          setLocationDialog(false);
          setCompleteDialog(false);
        },
        onError: (error) =>
          toast.error("That step did not save", {
            description: error instanceof Error ? error.message : "Check your connection and try again.",
          }),
      },
    );

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-4 px-4 py-4 sm:px-6">
      <div>
        <Link href="/pro?tab=bookings" className="text-body-sm text-brand hover:underline">
          ← Jobs
        </Link>
        <div className="flex flex-wrap items-center gap-2">
          <h1 className="text-h2 font-semibold text-ink">{job.title}</h1>
          <Badge tone={job.status === "completed" ? "success" : "brand"}>{PRO_BOOKING_LABELS[job.status]}</Badge>
        </div>
        <p className="text-body-sm text-ink-muted">
          {job.reference} · {job.customer_name} · {job.scheduled_for ? new Date(job.scheduled_for).toLocaleString("en-NG", { weekday: "short", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }) : ""}
        </p>
      </div>

      <Card className="flex flex-col gap-2 p-4">
        <p className="flex items-start gap-2 text-body-sm text-ink">
          <MapPin aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-brand" />
          {job.area} — {job.address_note}
        </p>
        <p className="text-caption text-ink-muted">Contact: {job.customer_phone}</p>
        <div className="flex flex-wrap items-center gap-2">
          <Badge tone="neutral" size="sm">
            {formatKobo(job.total_kobo)} total
          </Badge>
          <Badge tone="neutral" size="sm">
            {formatKobo(job.deposit_kobo)} deposit held
          </Badge>
        </div>
      </Card>

      <Card className="flex flex-col gap-2 p-4">
        <h2 className="text-body font-semibold text-ink">Steps</h2>
        <ol className="flex flex-col gap-1">
          {PRO_BOOKING_SEQUENCE.map((status, index) => {
            const done = index <= nextIndex;
            return (
              <li key={status} className="flex items-center gap-2 text-body-sm">
                <span className={cn("flex size-5 items-center justify-center rounded-full border", done ? "border-brand bg-brand text-white" : "border-line text-ink-muted")}>
                  {done ? <Check aria-hidden="true" className="size-3" /> : <span className="text-[10px]">{index + 1}</span>}
                </span>
                <span className={done ? "text-ink" : "text-ink-muted"}>{PRO_BOOKING_LABELS[status]}</span>
              </li>
            );
          })}
        </ol>
      </Card>

      {action ? (
        <div className="flex flex-col gap-2">
          <Button
            onClick={() => {
              if (action.next === "on_the_way") {
                setLocationDialog(true);
                return;
              }
              if (action.next === "completed") {
                setCompleteDialog(true);
                return;
              }
              run(action.next);
            }}
            isLoading={advance.isPending}
          >
            {action.label}
          </Button>
          {job.status === "pending" ? (
            <p className="text-caption text-ink-muted">
              Confirming tells the customer you are coming. The money stays held until they confirm the job is done.
            </p>
          ) : null}
          {job.status === "on_the_way" && job.events.some((event) => event.shared_location) ? (
            <p className="flex items-center gap-1.5 text-caption text-ink-muted">
              <LocateFixed aria-hidden="true" className="size-3.5" />
              Live location was shared with the customer.
            </p>
          ) : null}
        </div>
      ) : (
        <Card className="p-4">
          <p className="text-body-sm text-ink">
            {job.status === "completed"
              ? "Job complete. The money releases when the customer confirms — or automatically after 72 hours."
              : "This job was cancelled. Nothing else is needed from you."}
          </p>
        </Card>
      )}

      <Card className="flex flex-col gap-2 p-4">
        <h2 className="text-body font-semibold text-ink">Timeline</h2>
        <ol className="flex flex-col gap-2">
          {job.events.map((event) => (
            <li key={`${event.at}-${event.label}`} className="flex gap-2">
              <span aria-hidden="true" className="mt-1.5 size-1.5 shrink-0 rounded-full bg-brand" />
              <div>
                <p className="text-body-sm text-ink">{event.label}</p>
                <p className="text-caption text-ink-muted">
                  {new Date(event.at).toLocaleString("en-NG", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}
                  {event.note ? ` · ${event.note}` : ""}
                </p>
              </div>
            </li>
          ))}
        </ol>
      </Card>

      {job.photos_before.length + job.photos_after.length > 0 ? (
        <Card className="flex flex-col gap-2 p-4">
          <h2 className="text-body font-semibold text-ink">Photos</h2>
          <div className="flex flex-wrap gap-2">
            {[...job.photos_before, ...job.photos_after].map((photo, index) => (
              <img key={`${photo}-${index}`} src={photo} alt="" className="size-20 rounded-md border border-line object-cover" />
            ))}
          </div>
        </Card>
      ) : null}

      <Dialog open={locationDialog} onOpenChange={setLocationDialog}>
        <DialogContent size="sm">
          <DialogHeader>
            <DialogTitle>Share your live location?</DialogTitle>
            <DialogDescription>
              The customer sees how far away you are until you mark yourself arrived. Keep the app open — a
              browser stops sharing when it is closed or the screen is locked for long.
            </DialogDescription>
          </DialogHeader>
          <DialogBody className="flex flex-col gap-3">
            <label className="flex items-center justify-between gap-2">
              <span className="text-body-sm text-ink">Share for this trip</span>
              <Switch aria-label="Share live location" checked={shareLocation} onCheckedChange={setShareLocation} />
            </label>
            {!shareLocation ? (
              <p className="text-caption text-ink-muted">You can still mark yourself on the way — the customer just will not see where you are.</p>
            ) : null}
          </DialogBody>
          <DialogFooter>
            <Button variant="ghost" onClick={() => setLocationDialog(false)}>
              Not yet
            </Button>
            <Button isLoading={advance.isPending} onClick={() => run("on_the_way", { shared_location: shareLocation })}>
              On my way
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={completeDialog} onOpenChange={setCompleteDialog}>
        <DialogContent size="sm">
          <DialogHeader>
            <DialogTitle>Mark the job complete</DialogTitle>
            <DialogDescription>
              Add at least one after-photo. It is the customer&apos;s evidence, and yours if the work is questioned.
            </DialogDescription>
          </DialogHeader>
          <DialogBody className="flex flex-col gap-3">
            <label className="flex min-h-11 cursor-pointer items-center justify-center gap-2 rounded-md border border-dashed border-line-strong px-3 text-body-sm text-ink hover:bg-surface-muted">
              <Camera aria-hidden="true" className="size-4" />
              {busy ? "Preparing photos…" : "Add after-photos"}
              <input
                type="file"
                accept="image/*"
                multiple
                capture="environment"
                className="sr-only"
                onChange={async (event) => {
                  const picked = Array.from(event.target.files ?? []);
                  if (picked.length === 0) return;
                  setBusy(true);
                  try {
                    const encoded = await compressPhotos(picked, 1_100);
                    setPhotos((current) => [...current, ...encoded].slice(0, 6));
                  } catch {
                    toast.error("Those photos could not be read");
                  } finally {
                    setBusy(false);
                  }
                }}
              />
            </label>
            {photos.length > 0 ? (
              <ul className="flex flex-wrap gap-2">
                {photos.map((photo, index) => (
                  <li key={index} className="relative">
                    <img src={photo} alt="" className="size-16 rounded-md object-cover" />
                    <button
                      type="button"
                      aria-label="Remove photo"
                      onClick={() => setPhotos((current) => current.filter((_, i) => i !== index))}
                      className="absolute -top-1 -right-1 flex size-6 items-center justify-center rounded-full bg-ink text-white"
                    >
                      <Trash2 aria-hidden="true" className="size-3" />
                    </button>
                  </li>
                ))}
              </ul>
            ) : null}
            {photos.length === 0 ? (
              <p className="text-caption text-ink-muted">At least one photo is needed to submit.</p>
            ) : null}
          </DialogBody>
          <DialogFooter>
            <Button variant="ghost" onClick={() => setCompleteDialog(false)}>
              Cancel
            </Button>
            <Button
              disabled={photos.length === 0 || busy}
              isLoading={advance.isPending}
              onClick={() => run("completed", { after_photos: photos })}
            >
              <ClipboardCheck aria-hidden="true" className="size-4" />
              Complete job
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

export { Chip };

"use client";

import {
  Badge,
  Button,
  Card,
  Dialog,
  DialogBody,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  EmptyState,
  ErrorState,
  Input,
  Skeleton,
  Switch,
  Textarea,
  cn,
  toast,
} from "@proximart/ui";
import { ArrowLeft, CalendarX, Camera, Check, Package, Trash2 } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import type { CalendarBlock, DepositClaimLine, ManagedRental, RentalEvidence } from "@proximart/shared";
import {
  useActiveRentals,
  useBlockDates,
  useCaptureEvidence,
  useDecideRentalRequest,
  useManagedRentals,
  useRentalBlocks,
  useRentalRequests,
  useSubmitClaim,
  useUnblockDates,
  useManagedRental,
  useSaveRentalItem,
} from "@/features/rental-manage/queries";
import { formatKobo } from "@/components/detail/price-lines";
import { compressPhotos } from "@/lib/photo";
import { countdownLabel, useCountdownNow } from "./use-countdown";
import { InfoNote, PanelHeader } from "./overview";

const day = (offset: number) => new Date(Date.now() + offset * 86_400_000).toISOString().slice(0, 10);

export function RentalItemsPanel() {
  const query = useManagedRentals();
  if (query.isPending) return <ListSkeleton />;
  if (query.isError) return <ErrorState title="Items did not load" onRetry={() => void query.refetch()} isRetrying={query.isFetching} />;

  return (
    <div className="flex flex-col gap-3">
      <PanelHeader title="Items" description="What you lend, what it costs, and what happens if it comes back broken." />
      <ul className="flex flex-col gap-2">
        {(query.data ?? []).map((item) => (
          <li key={item.id}>
            <Card className="flex gap-3 p-3">
              <img src={item.image} alt="" className="size-20 rounded-md border border-line object-cover" />
              <div className="min-w-0 flex-1">
                <p className="flex flex-wrap items-center gap-2 text-body-sm font-semibold text-ink">
                  {item.name}
                  <Badge tone={item.status === "live" ? "success" : "neutral"} size="sm">
                    {item.status}
                  </Badge>
                </p>
                <p className="text-caption text-ink-muted">
                  {formatKobo(item.daily_kobo)}/day · {formatKobo(item.deposit_kobo)} deposit · {item.bookings_30d} rentals in 30 days
                </p>
                <p className="text-caption text-ink-muted">
                  {item.requires_verification ? "ID check required" : "No ID check"} · free from {item.next_free}
                </p>
              </div>
              <Link
                href={`/rentals-manage/items/${item.id}`}
                className="shrink-0 self-center rounded-sm border border-line-strong px-3 py-2 text-body-sm font-medium text-ink hover:bg-surface-muted"
              >
                Edit
              </Link>
            </Card>
          </li>
        ))}
      </ul>
    </div>
  );
}

export function RentalCalendarPanel() {
  const items = useManagedRentals();
  const blocks = useRentalBlocks();
  const block = useBlockDates();
  const unblock = useUnblockDates();
  const [itemId, setItemId] = useState<string>("rm-1");
  const [open, setOpen] = useState(false);
  const [from, setFrom] = useState(day(2));
  const [to, setTo] = useState(day(4));
  const [label, setLabel] = useState("Maintenance");

  if (items.isPending || blocks.isPending) return <ListSkeleton />;
  if (items.isError || blocks.isError) return <ErrorState title="Calendar did not load" onRetry={() => void blocks.refetch()} isRetrying={blocks.isFetching} />;

  const item = (items.data ?? []).find((row) => row.id === itemId) ?? (items.data ?? [])[0];
  if (!item) return <EmptyState illustration="no-results" title="No items yet" body="Add an item before you plan its dates." />;

  const rows = (blocks.data ?? []).filter((row) => row.item_id === item.id);
  const monthStart = new Date();
  monthStart.setDate(1);
  const days: { date: string; taken: CalendarBlock | undefined }[] = Array.from({ length: 35 }, (_, index) => {
    const date = new Date(monthStart.getTime() + index * 86_400_000).toISOString().slice(0, 10);
    const taken = rows.find((row) => date >= row.from && date <= row.to);
    return { date, taken };
  });

  return (
    <div className="flex flex-col gap-3">
      <PanelHeader
        title="Calendar"
        description="Blocked and booked dates show greyed out on your public listing too."
        action={
          <Button size="sm" onClick={() => setOpen(true)}>
            <CalendarX aria-hidden="true" className="size-4" />
            Block dates
          </Button>
        }
      />

      <div className="flex gap-1.5 overflow-x-auto pb-1">
        {(items.data ?? []).map((row) => (
          <button
            key={row.id}
            type="button"
            onClick={() => setItemId(row.id)}
            aria-pressed={row.id === item.id}
            className={cn(
              "min-h-11 shrink-0 rounded-md border px-3 text-body-sm",
              row.id === item.id ? "border-brand bg-teal-50 text-brand" : "border-line bg-surface text-ink",
            )}
          >
            {row.name}
          </button>
        ))}
      </div>

      <Card className="p-3">
        <div className="grid grid-cols-7 gap-1 text-center">
          {["S", "M", "T", "W", "T", "F", "S"].map((label, index) => (
            <span key={`${label}-${index}`} className="text-[10px] text-ink-muted">
              {label}
            </span>
          ))}
          {days.map(({ date, taken }) => (
            <span
              key={date}
              title={taken ? `${taken.label} (${taken.kind})` : date}
              className={cn(
                "flex h-10 items-center justify-center rounded-sm text-caption tabular-nums",
                taken?.kind === "blocked" && "bg-surface-muted text-ink-muted line-through",
                taken?.kind === "booking" && "bg-teal-100 text-brand",
                !taken && "text-ink",
              )}
            >
              {Number(date.slice(8))}
            </span>
          ))}
        </div>
        <p className="mt-2 flex flex-wrap gap-3 text-caption text-ink-muted">
          <span className="flex items-center gap-1"><span className="size-2 rounded-full bg-teal-100" /> booked</span>
          <span className="flex items-center gap-1"><span className="size-2 rounded-full bg-surface-muted" /> blocked</span>
        </p>
      </Card>

      <Card className="flex flex-col gap-2 p-3">
        <p className="text-body-sm font-semibold text-ink">This month, {item.name}</p>
        {rows.length === 0 ? (
          <p className="text-caption text-ink-muted">Nothing blocked or booked.</p>
        ) : (
          <ul className="flex flex-col gap-1.5">
            {rows.map((row) => (
              <li key={row.id} className="flex items-center justify-between gap-2 rounded-md border border-line px-2 py-1.5">
                <span className="min-w-0 text-caption text-ink">
                  {row.from === row.to ? row.from : `${row.from} → ${row.to}`} · {row.label}
                  <span className="ml-1 text-ink-muted">({row.kind})</span>
                </span>
                {row.kind === "blocked" && row.id.startsWith("blk-") ? (
                  <button
                    type="button"
                    aria-label={`Unblock ${row.from}`}
                    onClick={() => unblock.mutate(row.id, { onSuccess: () => toast.success("Dates released") })}
                    className="flex size-8 items-center justify-center rounded-sm text-danger hover:bg-danger/10"
                  >
                    <Trash2 aria-hidden="true" className="size-3.5" />
                  </button>
                ) : null}
              </li>
            ))}
          </ul>
        )}
      </Card>

      <InfoNote>
        Approving a rental request blocks those dates automatically. Blocking here also greys the dates on the
        public rental page, so a customer cannot pick them.
      </InfoNote>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent size="sm">
          <DialogHeader>
            <DialogTitle>Block dates</DialogTitle>
            <DialogDescription>For maintenance, a trip, or anything that is not a rental.</DialogDescription>
          </DialogHeader>
          <DialogBody className="flex flex-col gap-3">
            <Input label="From" type="date" value={from} onChange={(event) => setFrom(event.target.value)} />
            <Input label="To" type="date" value={to} min={from} onChange={(event) => setTo(event.target.value)} />
            <Input label="Why" value={label} onChange={(event) => setLabel(event.target.value)} />
          </DialogBody>
          <DialogFooter>
            <Button variant="ghost" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button
              isLoading={block.isPending}
              disabled={!from || !to || to < from}
              onClick={() =>
                block.mutate(
                  { item_id: item.id, from, to, label },
                  {
                    onSuccess: () => {
                      setOpen(false);
                      toast.success("Dates blocked", { description: "They are greyed out on the public listing." });
                    },
                    onError: () => toast.error("Those dates did not save"),
                  },
                )
              }
            >
              Block
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

export function RentalRequestsPanel() {
  const query = useRentalRequests();
  const decide = useDecideRentalRequest();
  const now = useCountdownNow();

  if (query.isPending) return <ListSkeleton />;
  if (query.isError) return <ErrorState title="Requests did not load" onRetry={() => void query.refetch()} isRetrying={query.isFetching} />;

  const rows = query.data ?? [];
  if (rows.length === 0) {
    return <EmptyState illustration="no-bookings" title="No rental requests" body="When someone picks your dates, the request lands here with a 12-hour window to answer." />;
  }

  return (
    <div className="flex flex-col gap-3">
      <PanelHeader title="Requests" description="Approve within 12 hours or the request expires and the dates free up." />
      <ul className="flex flex-col gap-2">
        {rows.map((request) => {
          const countdown = countdownLabel(request.expires_at, now);
          const decided = request.status !== "requested";
          return (
            <li key={request.id}>
              <Card className="flex flex-col gap-2 p-4">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <p className="text-body font-semibold text-ink">{request.item_name}</p>
                    <p className="text-body-sm text-ink-muted">
                      {request.renter_name} · {request.renter_verified ? "ID verified" : "Not verified"} · {request.renter_jobs} past rentals
                    </p>
                  </div>
                  <Badge tone={decided ? (request.status === "approved" ? "success" : "neutral") : "warning"} size="sm">
                    {request.status}
                  </Badge>
                </div>
                <p className="text-body-sm text-ink">
                  {request.from === request.to ? request.from : `${request.from} → ${request.to}`} · {formatKobo(request.total_kobo)} + {formatKobo(request.deposit_kobo)} deposit
                </p>
                {request.note ? <p className="rounded-md bg-surface-muted p-2 text-body-sm text-ink-muted">“{request.note}”</p> : null}
                {!decided && countdown ? (
                  <p className={cn("text-caption", countdown === "expired" ? "text-danger" : "text-warning-ink")}>
                    {countdown === "expired" ? "Expired" : `Answer in ${countdown}`}
                  </p>
                ) : null}
                {!decided && !request.renter_verified ? (
                  <p className="text-caption text-ink-muted">
                    This item requires an ID check. Approving anyway is your call — you will not be covered if the
                    kit goes missing.
                  </p>
                ) : null}
                {!decided ? (
                  <div className="flex gap-2">
                    <Button
                      size="sm"
                      isLoading={decide.isPending}
                      onClick={() =>
                        decide.mutate(
                          { id: request.id, decision: "approve" },
                          { onSuccess: () => toast.success("Approved", { description: "The dates are now blocked for this rental." }) },
                        )
                      }
                    >
                      Approve
                    </Button>
                    <Button size="sm" variant="ghost" onClick={() => decide.mutate({ id: request.id, decision: "decline" }, { onSuccess: () => toast.info("Request declined") })}>
                      Decline
                    </Button>
                  </div>
                ) : null}
              </Card>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

export function ActiveRentalsPanel() {
  const query = useActiveRentals();
  const capture = useCaptureEvidence();
  const submitClaim = useSubmitClaim();
  const [evidence, setEvidence] = useState<{ id: string; phase: "handover" | "return" } | null>(null);
  const [photos, setPhotos] = useState<string[]>([]);
  const [checklist, setChecklist] = useState<string[]>([]);
  const [note, setNote] = useState("");
  const [claim, setClaim] = useState<{ id: string; deposit: number } | null>(null);
  const [lines, setLines] = useState<DepositClaimLine[]>([{ id: "c1", label: "Repair", amount_kobo: 0 }]);

  if (query.isPending) return <ListSkeleton />;
  if (query.isError) return <ErrorState title="Rentals did not load" onRetry={() => void query.refetch()} isRetrying={query.isFetching} />;

  return (
    <div className="flex flex-col gap-3">
      <PanelHeader title="Out now" description="Capture handover and return evidence while you are both standing there." />
      <ul className="flex flex-col gap-2">
        {(query.data ?? []).map((rental) => (
          <li key={rental.id}>
            <Card className="flex flex-col gap-2 p-4">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <p className="text-body font-semibold text-ink">{rental.item_name}</p>
                  <p className="text-body-sm text-ink-muted">
                    {rental.renter_name} · {rental.renter_phone}
                  </p>
                </div>
                <Badge tone={rental.status === "returned" ? "success" : "brand"} size="sm">
                  {rental.status === "returned" ? "Returned" : `Due ${new Date(rental.due_at).toLocaleString("en-NG", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}`}
                </Badge>
              </div>
              <p className="text-caption text-ink-muted">
                {formatKobo(rental.deposit_kobo)} deposit held · {formatKobo(rental.late_fee_kobo)}/day late fee
              </p>
              <div className="flex flex-wrap gap-2">
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => {
                    setEvidence({ id: rental.id, phase: "handover" });
                    setPhotos(rental.handover?.photos ?? []);
                    setChecklist(rental.handover?.checklist.filter((row) => row.done).map((row) => row.label) ?? []);
                    setNote(rental.handover?.note ?? "");
                  }}
                >
                  <Camera aria-hidden="true" className="size-4" />
                  Handover
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => {
                    setEvidence({ id: rental.id, phase: "return" });
                    setPhotos(rental.return_evidence?.photos ?? []);
                    setChecklist([]);
                    setNote("");
                  }}
                >
                  <Package aria-hidden="true" className="size-4" />
                  Return
                </Button>
                <Button size="sm" variant="ghost" onClick={() => setClaim({ id: rental.id, deposit: rental.deposit_kobo })}>
                  Claim on deposit
                </Button>
              </div>
              {rental.handover || rental.return_evidence ? (
                <p className="text-caption text-ink-muted">
                  {rental.handover ? `Handover: ${rental.handover.photos.length} photos` : "No handover photos"} ·{" "}
                  {rental.return_evidence ? `Return: ${rental.return_evidence.photos.length} photos` : "No return photos"}
                </p>
              ) : null}
            </Card>
          </li>
        ))}
      </ul>

      <Dialog open={Boolean(evidence)} onOpenChange={(open) => (open ? null : setEvidence(null))}>
        <DialogContent size="sm">
          <DialogHeader>
            <DialogTitle>{evidence?.phase === "return" ? "Return evidence" : "Handover evidence"}</DialogTitle>
            <DialogDescription>
              Photograph the kit and tick what is there. This is what a deposit claim rests on.
            </DialogDescription>
          </DialogHeader>
          <DialogBody className="flex flex-col gap-3">
            <label className="flex min-h-11 cursor-pointer items-center justify-center gap-2 rounded-md border border-dashed border-line-strong text-body-sm text-ink hover:bg-surface-muted">
              <Camera aria-hidden="true" className="size-4" />
              Add photos
              <input
                type="file"
                accept="image/*"
                multiple
                capture="environment"
                className="sr-only"
                onChange={async (event) => {
                  const files = Array.from(event.target.files ?? []);
                  if (files.length === 0) return;
                  try {
                    const encoded = await compressPhotos(files, 1_100);
                    setPhotos((current) => [...current, ...encoded].slice(0, 8));
                  } catch {
                    toast.error("Those photos could not be read");
                  }
                }}
              />
            </label>
            {photos.length > 0 ? (
              <ul className="flex flex-wrap gap-2">
                {photos.map((photo, index) => (
                  <li key={index} className="relative">
                    <img src={photo} alt="" className="size-16 rounded-md object-cover" />
                    <button type="button" aria-label="Remove photo" onClick={() => setPhotos((rows) => rows.filter((_, i) => i !== index))} className="absolute -top-1 -right-1 flex size-6 items-center justify-center rounded-full bg-ink text-white">
                      <Trash2 aria-hidden="true" className="size-3" />
                    </button>
                  </li>
                ))}
              </ul>
            ) : null}
            {["Body and lens", "Battery", "Charger", "Case"].map((label) => (
              <label key={label} className="flex items-center justify-between gap-2 text-body-sm text-ink">
                {label}
                <Switch
                  aria-label={label}
                  checked={checklist.includes(label)}
                  onCheckedChange={(checked) => setChecklist((current) => (checked ? [...current, label] : current.filter((row) => row !== label)))}
                />
              </label>
            ))}
            <Textarea label="Condition note" rows={2} value={note} onChange={(event) => setNote(event.target.value)} />
          </DialogBody>
          <DialogFooter>
            <Button variant="ghost" onClick={() => setEvidence(null)}>
              Cancel
            </Button>
            <Button
              disabled={photos.length === 0}
              isLoading={capture.isPending}
              onClick={() => {
                if (!evidence) return;
                const payload: RentalEvidence = {
                  photos,
                  checklist: ["Body and lens", "Battery", "Charger", "Case"].map((label) => ({ label, done: checklist.includes(label) })),
                  note,
                  captured_at: new Date().toISOString(),
                };
                capture.mutate(
                  { id: evidence.id, phase: evidence.phase, evidence: payload },
                  {
                    onSuccess: () => {
                      setEvidence(null);
                      toast.success("Evidence saved", { description: evidence.phase === "return" ? "You can now claim on the deposit." : "The renter can see it too." });
                    },
                  },
                );
              }}
            >
              Save evidence
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={Boolean(claim)} onOpenChange={(open) => (open ? null : setClaim(null))}>
        <DialogContent size="sm">
          <DialogHeader>
            <DialogTitle>Claim on the deposit</DialogTitle>
            <DialogDescription>
              Itemise what is damaged and what it costs. Proximart reviews it with both sides before any money moves.
            </DialogDescription>
          </DialogHeader>
          <DialogBody className="flex flex-col gap-2">
            {lines.map((line, index) => (
              <div key={line.id} className="flex items-end gap-2">
                <Input
                  aria-label="What is damaged"
                  value={line.label}
                  onChange={(event) => setLines((rows) => rows.map((row, i) => (i === index ? { ...row, label: event.target.value } : row)))}
                  className="flex-1"
                />
                <Input
                  aria-label="Amount in naira"
                  type="number"
                  min={0}
                  value={String(line.amount_kobo / 100)}
                  onChange={(event) => setLines((rows) => rows.map((row, i) => (i === index ? { ...row, amount_kobo: Math.round(Number(event.target.value) * 100) } : row)))}
                  className="w-28"
                />
              </div>
            ))}
            <Button size="sm" variant="ghost" onClick={() => setLines((rows) => [...rows, { id: `c${rows.length + 1}`, label: "", amount_kobo: 0 }])}>
              Add line
            </Button>
            <p className="text-caption text-ink-muted">
              Claim {formatKobo(lines.reduce((sum, row) => sum + row.amount_kobo, 0))} of {formatKobo(claim?.deposit ?? 0)} held.
            </p>
          </DialogBody>
          <DialogFooter>
            <Button variant="ghost" onClick={() => setClaim(null)}>
              Cancel
            </Button>
            <Button
              isLoading={submitClaim.isPending}
              onClick={() => {
                if (!claim) return;
                submitClaim.mutate(
                  { rental_id: claim.id, lines, note: "Damage found at return inspection." },
                  {
                    onSuccess: (result) => {
                      setClaim(null);
                      toast.success("Claim submitted", { description: `${formatKobo(result.refund_kobo)} of the deposit goes back to the renter.` });
                    },
                    onError: (error) => toast.error("The claim did not go through", { description: error instanceof Error ? error.message : undefined }),
                  },
                );
              }}
            >
              Submit claim
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

export function RentalItemEditor({ id }: { id: string }) {
  const query = useManagedRental(id);
  const save = useSaveRentalItem();
  const router = useRouter();
  const [draft, setDraft] = useState<ManagedRental | null>(null);

  if (query.isPending) return <Skeleton className="h-80 w-full rounded-lg" />;
  if (query.isError || !query.data) return <ErrorState title="That item could not be opened" onRetry={() => void query.refetch()} isRetrying={query.isFetching} />;

  const item = draft ?? query.data;
  const patch = (change: Partial<ManagedRental>) => setDraft({ ...item, ...change });

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-4 px-4 py-4 sm:px-6">
      <div>
        <Link href="/rentals-manage?tab=items" className="inline-flex items-center gap-1 text-body-sm text-brand hover:underline">
          <ArrowLeft aria-hidden="true" className="size-4" />
          Items
        </Link>
        <h1 className="text-h2 font-semibold text-ink">{item.name}</h1>
      </div>

      <Card className="flex flex-col gap-3 p-4">
        <Input label="Name" value={item.name} onChange={(event) => patch({ name: event.target.value })} />
        <div className="grid gap-2 sm:grid-cols-3">
          <Input label="Per hour (₦)" type="number" min={0} value={String(item.hourly_kobo / 100)} onChange={(event) => patch({ hourly_kobo: Math.round(Number(event.target.value) * 100) })} />
          <Input label="Per day (₦)" type="number" min={0} value={String(item.daily_kobo / 100)} onChange={(event) => patch({ daily_kobo: Math.round(Number(event.target.value) * 100) })} />
          <Input label="Per week (₦)" type="number" min={0} value={String(item.weekly_kobo / 100)} onChange={(event) => patch({ weekly_kobo: Math.round(Number(event.target.value) * 100) })} />
          <Input label="Deposit (₦)" type="number" min={0} value={String(item.deposit_kobo / 100)} onChange={(event) => patch({ deposit_kobo: Math.round(Number(event.target.value) * 100) })} />
          <Input label="Late fee per day (₦)" type="number" min={0} value={String(item.late_fee_kobo / 100)} onChange={(event) => patch({ late_fee_kobo: Math.round(Number(event.target.value) * 100) })} />
          <Input label="Replacement value (₦)" type="number" min={0} value={String(item.replacement_kobo / 100)} onChange={(event) => patch({ replacement_kobo: Math.round(Number(event.target.value) * 100) })} />
        </div>
        <Textarea label="Damage rules" rows={3} value={item.damage_rules} onChange={(event) => patch({ damage_rules: event.target.value })} hint="Written the way you would say it out loud." />
        <label className="flex items-center justify-between gap-2">
          <span>
            <span className="block text-body-sm text-ink">Require an ID check</span>
            <span className="block text-caption text-ink-muted">Only verified renters can book.</span>
          </span>
          <Switch aria-label="Require ID check" checked={item.requires_verification} onCheckedChange={(checked) => patch({ requires_verification: checked })} />
        </label>
        <div className="flex flex-wrap gap-2">
          {(["live", "paused", "draft"] as const).map((status) => (
            <button
              key={status}
              type="button"
              onClick={() => patch({ status })}
              className={cn(
                "min-h-11 rounded-md border px-3 text-body-sm capitalize",
                item.status === status ? "border-brand bg-teal-50 text-brand" : "border-line bg-surface text-ink",
              )}
            >
              {status}
            </button>
          ))}
        </div>
      </Card>

      <div className="flex gap-2">
        <Button
          isLoading={save.isPending}
          onClick={() =>
            save.mutate(item, {
              onSuccess: () => {
                toast.success("Item saved");
                router.push("/rentals-manage?tab=items");
              },
            })
          }
        >
          Save item
        </Button>
        <Button variant="ghost" onClick={() => setDraft(null)} disabled={!draft}>
          Discard
        </Button>
      </div>
    </div>
  );
}

function ListSkeleton() {
  return (
    <div className="flex flex-col gap-2">
      {Array.from({ length: 3 }).map((_, index) => (
        <Skeleton key={index} className="h-24 w-full rounded-lg" />
      ))}
    </div>
  );
}

export { Check };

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
  Select,
  Skeleton,
  Switch,
  Textarea,
  cn,
  toast,
} from "@proximart/ui";
import { ArrowLeft, Check, MessageCircle, Star } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import type { ManagedSpace, SpaceDay } from "@proximart/shared";
import {
  useAnswerEnquiry,
  useManagedSpace,
  useManagedSpaces,
  useReleaseDeposit,
  useReservations,
  useSaveSpace,
  useSetReservationStatus,
  useSetSpaceDay,
  useSpaceDays,
  useSpaceEnquiries,
} from "@/features/space-manage/queries";
import { formatKobo } from "@/components/detail/price-lines";
import { InfoNote, PanelHeader } from "./overview";

const monthNow = () => new Date().toISOString().slice(0, 7);

export function SpacesPanel() {
  const query = useManagedSpaces();
  const save = useSaveSpace();
  if (query.isPending) return <ListSkeleton />;
  if (query.isError) return <ErrorState title="Spaces did not load" onRetry={() => void query.refetch()} isRetrying={query.isFetching} />;

  return (
    <div className="flex flex-col gap-3">
      <PanelHeader title="Spaces" description="Halls, studios and shortlets you manage." />
      <ul className="flex flex-col gap-3">
        {(query.data ?? []).map((space) => (
          <li key={space.id}>
            <Card className="flex flex-col gap-2 p-3 sm:flex-row">
              <img src={space.photos[space.cover_index] ?? space.photos[0]} alt="" className="h-32 w-full rounded-md border border-line object-cover sm:h-24 sm:w-32" />
              <div className="min-w-0 flex-1">
                <p className="flex flex-wrap items-center gap-2 text-body font-semibold text-ink">
                  {space.name}
                  <Badge tone={space.published ? "success" : "neutral"} size="sm">
                    {space.published ? "Published" : "Hidden"}
                  </Badge>
                  {space.instant_book ? <Badge tone="brand" size="sm">Instant book</Badge> : null}
                </p>
                <p className="text-caption text-ink-muted">
                  {space.type} · sleeps {space.capacity} · {formatKobo(space.price_kobo)}/{space.price_unit} ·{" "}
                  {space.rating} ★ ({space.reviews})
                </p>
                <div className="mt-1 flex flex-wrap items-center gap-2">
                  <Link href={`/spaces-manage/spaces/${space.id}`} className="rounded-sm border border-line-strong px-3 py-2 text-body-sm font-medium hover:bg-surface-muted">
                    Edit
                  </Link>
                  <Button
                    size="sm"
                    variant="ghost"
                    isLoading={save.isPending}
                    onClick={() => save.mutate({ ...space, published: !space.published }, { onSuccess: () => toast.success(space.published ? "Space hidden" : "Space published") })}
                  >
                    {space.published ? "Unpublish" : "Publish"}
                  </Button>
                </div>
              </div>
            </Card>
          </li>
        ))}
      </ul>
    </div>
  );
}

export function SpaceCalendarPanel() {
  const spaces = useManagedSpaces();
  const [spaceId, setSpaceId] = useState("sm-1");
  const days = useSpaceDays(spaceId, monthNow());
  const setDay = useSetSpaceDay(spaceId, monthNow());
  const [selected, setSelected] = useState<SpaceDay | null>(null);
  const [price, setPrice] = useState("");

  if (spaces.isPending || days.isPending) return <ListSkeleton />;
  if (spaces.isError || days.isError) return <ErrorState title="Calendar did not load" onRetry={() => void days.refetch()} isRetrying={days.isFetching} />;

  return (
    <div className="flex flex-col gap-3">
      <PanelHeader title="Calendar" description="Nightly prices you set per date. Blocked days cannot be booked." />

      <div className="flex gap-1.5 overflow-x-auto pb-1">
        {(spaces.data ?? []).map((space) => (
          <button
            key={space.id}
            type="button"
            onClick={() => setSpaceId(space.id)}
            aria-pressed={space.id === spaceId}
            className={cn(
              "min-h-11 shrink-0 rounded-md border px-3 text-body-sm",
              space.id === spaceId ? "border-brand bg-teal-50 text-brand" : "border-line bg-surface text-ink",
            )}
          >
            {space.name}
          </button>
        ))}
      </div>

      <Card className="p-3">
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          {(days.data ?? []).map((day) => (
            <button
              key={day.date}
              type="button"
              onClick={() => {
                setSelected(day);
                setPrice(String(day.price_kobo / 100));
              }}
              className={cn(
                "flex flex-col rounded-md border p-2 text-left",
                day.status === "booked" && "border-teal-200 bg-teal-50",
                day.status === "blocked" && "border-line bg-surface-muted text-ink-muted",
                day.status === "open" && "border-line bg-surface hover:bg-surface-muted",
              )}
            >
              <span className="text-caption text-ink-muted">
                {new Date(`${day.date}T00:00:00`).toLocaleDateString("en-NG", { weekday: "short", day: "numeric", month: "short" })}
              </span>
              <span className="text-body-sm font-semibold tabular-nums text-ink">{formatKobo(day.price_kobo)}</span>
              <span className="text-caption capitalize text-ink-muted">{day.status}</span>
            </button>
          ))}
        </div>
        {(days.data ?? []).length === 0 ? <p className="text-caption text-ink-muted">No dates set for this month.</p> : null}
      </Card>

      <InfoNote>
        Dates with a reservation show as booked and cannot be edited. Everything else can be priced, blocked or
        reopened here.
      </InfoNote>

      <Dialog open={Boolean(selected)} onOpenChange={(open) => (open ? null : setSelected(null))}>
        <DialogContent size="sm">
          <DialogHeader>
            <DialogTitle>{selected ? new Date(`${selected.date}T00:00:00`).toLocaleDateString("en-NG", { weekday: "long", day: "numeric", month: "long" }) : ""}</DialogTitle>
            <DialogDescription>Change the price or close the date entirely.</DialogDescription>
          </DialogHeader>
          <DialogBody className="flex flex-col gap-3">
            <Input label="Price (₦)" type="number" min={0} value={price} onChange={(event) => setPrice(event.target.value)} />
            <p className="text-caption text-ink-muted">Current status: {selected?.status}</p>
          </DialogBody>
          <DialogFooter>
            <Button
              variant="ghost"
              disabled={selected?.status === "booked"}
              onClick={() => {
                if (!selected) return;
                setDay.mutate(
                  { date: selected.date, price_kobo: Math.round(Number(price) * 100), blocked: true },
                  { onSuccess: () => { setSelected(null); toast.success("Date blocked"); } },
                );
              }}
            >
              Block date
            </Button>
            <Button
              disabled={selected?.status === "booked"}
              isLoading={setDay.isPending}
              onClick={() => {
                if (!selected) return;
                setDay.mutate(
                  { date: selected.date, price_kobo: Math.round(Number(price) * 100), blocked: false },
                  { onSuccess: () => { setSelected(null); toast.success("Price saved"); } },
                );
              }}
            >
              Save price
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

export function ReservationsPanel() {
  const query = useReservations();
  const setStatus = useSetReservationStatus();
  const release = useReleaseDeposit();

  if (query.isPending) return <ListSkeleton />;
  if (query.isError) return <ErrorState title="Reservations did not load" onRetry={() => void query.refetch()} isRetrying={query.isFetching} />;

  return (
    <div className="flex flex-col gap-3">
      <PanelHeader title="Bookings" description="Arrivals, departures and deposits." />
      <ul className="flex flex-col gap-2">
        {(query.data ?? []).map((reservation) => (
          <li key={reservation.id}>
            <Card className="flex flex-col gap-2 p-4">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <p className="text-body font-semibold text-ink">{reservation.space_name}</p>
                  <p className="text-body-sm text-ink-muted">
                    {reservation.guest_name} · {reservation.guests} guests
                  </p>
                </div>
                <Badge
                  tone={
                    reservation.status === "checked_in"
                      ? "brand"
                      : reservation.status === "checked_out"
                        ? "success"
                        : reservation.status === "requested"
                          ? "warning"
                          : "neutral"
                  }
                  size="sm"
                >
                  {reservation.status.replace("_", " ")}
                </Badge>
              </div>
              <p className="text-body-sm text-ink">
                {reservation.checkin} → {reservation.checkout} · {reservation.nights} nights · {formatKobo(reservation.total_kobo)}
              </p>
              <p className="text-caption text-ink-muted">{formatKobo(reservation.deposit_kobo)} caution deposit held</p>
              {reservation.note ? <p className="rounded-md bg-surface-muted p-2 text-body-sm text-ink-muted">“{reservation.note}”</p> : null}
              <div className="flex flex-wrap gap-2">
                {reservation.status === "requested" ? (
                  <Button size="sm" onClick={() => setStatus.mutate({ id: reservation.id, status: "confirmed" }, { onSuccess: () => toast.success("Booking confirmed") })}>
                    Confirm
                  </Button>
                ) : null}
                {reservation.status === "confirmed" ? (
                  <Button size="sm" variant="outline" onClick={() => setStatus.mutate({ id: reservation.id, status: "checked_in" }, { onSuccess: () => toast.success("Guest checked in") })}>
                    Check in
                  </Button>
                ) : null}
                {reservation.status === "checked_in" ? (
                  <Button
                    size="sm"
                    variant="outline"
                    isLoading={release.isPending}
                    onClick={() => release.mutate(reservation.id, { onSuccess: () => toast.success("Checked out", { description: "The caution deposit is released when you confirm nothing is damaged." }) })}
                  >
                    Check out and release deposit
                  </Button>
                ) : null}
                {reservation.status === "requested" ? (
                  <Button size="sm" variant="ghost" onClick={() => setStatus.mutate({ id: reservation.id, status: "cancelled" })}>
                    Decline
                  </Button>
                ) : null}
              </div>
            </Card>
          </li>
        ))}
      </ul>
    </div>
  );
}

export function EnquiriesPanel() {
  const query = useSpaceEnquiries();
  const answer = useAnswerEnquiry();

  if (query.isPending) return <ListSkeleton />;
  if (query.isError) return <ErrorState title="Enquiries did not load" onRetry={() => void query.refetch()} isRetrying={query.isFetching} />;

  const rows = query.data ?? [];
  if (rows.length === 0) return <EmptyState illustration="no-messages" title="No enquiries" body="Long-stay questions land here. Answering within a day is what turns them into bookings." />;

  return (
    <div className="flex flex-col gap-3">
      <PanelHeader title="Enquiries" description="Longer stays and unusual requests." />
      <ul className="flex flex-col gap-2">
        {rows.map((enquiry) => (
          <li key={enquiry.id}>
            <Card className="flex flex-col gap-2 p-4">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <p className="text-body font-semibold text-ink">{enquiry.space_name}</p>
                  <p className="text-body-sm text-ink-muted">
                    {enquiry.name} · {enquiry.guests} guests · {enquiry.from} → {enquiry.to}
                  </p>
                </div>
                <Badge tone={enquiry.answered ? "success" : "warning"} size="sm">
                  {enquiry.answered ? "Answered" : "Needs a reply"}
                </Badge>
              </div>
              <p className="text-body-sm text-ink">{enquiry.message}</p>
              <div className="flex flex-wrap gap-2">
                <a href={`tel:${enquiry.phone.replace(/\s/g, "")}`} className="inline-flex min-h-11 items-center gap-1.5 rounded-sm border border-line-strong px-3 text-body-sm font-medium hover:bg-surface-muted">
                  Call {enquiry.phone}
                </a>
                <Button size="sm" variant="ghost" isLoading={answer.isPending} onClick={() => answer.mutate(enquiry.id, { onSuccess: () => toast.success("Marked as answered") })}>
                  <MessageCircle aria-hidden="true" className="size-4" />
                  Mark answered
                </Button>
              </div>
            </Card>
          </li>
        ))}
      </ul>
    </div>
  );
}

export function SpaceEditor({ id }: { id: string }) {
  const query = useManagedSpace(id);
  const save = useSaveSpace();
  const router = useRouter();
  const [draft, setDraft] = useState<ManagedSpace | null>(null);

  if (query.isPending) return <Skeleton className="h-80 w-full rounded-lg" />;
  if (query.isError || !query.data) return <ErrorState title="That space could not be opened" onRetry={() => void query.refetch()} isRetrying={query.isFetching} />;

  const space = draft ?? query.data;
  const patch = (change: Partial<ManagedSpace>) => setDraft({ ...space, ...change });

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-4 px-4 py-4 sm:px-6">
      <div>
        <Link href="/spaces-manage?tab=spaces" className="inline-flex items-center gap-1 text-body-sm text-brand hover:underline">
          <ArrowLeft aria-hidden="true" className="size-4" />
          Spaces
        </Link>
        <h1 className="text-h2 font-semibold text-ink">{space.name}</h1>
      </div>

      <Card className="flex flex-col gap-3 p-4">
        <Input label="Name" value={space.name} onChange={(event) => patch({ name: event.target.value })} />
        <div className="grid gap-2 sm:grid-cols-2">
          <Select
            label="Type"
            value={space.type}
            onValueChange={(value) => patch({ type: value as ManagedSpace["type"] })}
            options={[
              { value: "hall", label: "Hall" },
              { value: "studio", label: "Studio" },
              { value: "shortlet", label: "Shortlet" },
              { value: "workspace", label: "Workspace" },
              { value: "outdoor", label: "Outdoor" },
            ]}
          />
          <Input label="Capacity" type="number" min={1} value={String(space.capacity)} onChange={(event) => patch({ capacity: Number(event.target.value) })} />
          <Input label="Price (₦)" type="number" min={0} value={String(space.price_kobo / 100)} onChange={(event) => patch({ price_kobo: Math.round(Number(event.target.value) * 100) })} />
          <Select
            label="Per"
            value={space.price_unit}
            onValueChange={(value) => patch({ price_unit: value as ManagedSpace["price_unit"] })}
            options={[
              { value: "night", label: "Night" },
              { value: "day", label: "Day" },
              { value: "hour", label: "Hour" },
            ]}
          />
          <Input label="Cleaning fee (₦)" type="number" min={0} value={String(space.cleaning_fee_kobo / 100)} onChange={(event) => patch({ cleaning_fee_kobo: Math.round(Number(event.target.value) * 100) })} />
          <Input label="Caution deposit (₦)" type="number" min={0} value={String(space.caution_kobo / 100)} onChange={(event) => patch({ caution_kobo: Math.round(Number(event.target.value) * 100) })} />
          <Input label="Minimum stay" type="number" min={1} value={String(space.min_stay)} onChange={(event) => patch({ min_stay: Math.max(1, Number(event.target.value)) })} />
          <Select
            label="Cancellation"
            value={space.cancellation}
            onValueChange={(value) => patch({ cancellation: value as ManagedSpace["cancellation"] })}
            options={[
              { value: "flexible", label: "Flexible" },
              { value: "moderate", label: "Moderate" },
              { value: "strict", label: "Strict" },
            ]}
          />
          <Input label="Check-in" type="time" value={space.checkin_time} onChange={(event) => patch({ checkin_time: event.target.value })} />
          <Input label="Check-out" type="time" value={space.checkout_time} onChange={(event) => patch({ checkout_time: event.target.value })} />
        </div>
        <Textarea
          label="House rules"
          rows={3}
          value={space.house_rules.join("\n")}
          onChange={(event) => patch({ house_rules: event.target.value.split("\n").filter(Boolean) })}
          hint="One rule per line."
        />
        <label className="flex items-center justify-between gap-2">
          <span>
            <span className="block text-body-sm text-ink">Instant book</span>
            <span className="block text-caption text-ink-muted">Guests book without waiting for you. Only when your calendar is accurate.</span>
          </span>
          <Switch aria-label="Instant book" checked={space.instant_book} onCheckedChange={(checked) => patch({ instant_book: checked })} />
        </label>
        <div className="flex flex-wrap gap-2 text-caption text-ink-muted">
          <span className="inline-flex items-center gap-1"><Star aria-hidden="true" className="size-3" />{space.rating} from {space.reviews} reviews</span>
          <span>· {space.photos.length} of 15 photos</span>
        </div>
      </Card>

      <div className="flex gap-2">
        <Button
          isLoading={save.isPending}
          onClick={() =>
            save.mutate(space, {
              onSuccess: () => {
                toast.success("Space saved");
                router.push("/spaces-manage?tab=spaces");
              },
            })
          }
        >
          <Check aria-hidden="true" className="size-4" />
          Save space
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

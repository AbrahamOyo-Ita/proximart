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
  DialogTitle,
  EmptyState,
  ErrorState,
  Input,
  SegmentedControl,
  Select,
  Skeleton,
  Switch,
  Textarea,
  TimePicker,
  cn,
  toast,
} from "@proximart/ui";
import {
  ArrowDown,
  ArrowUp,
  CalendarDays,
  ChevronRight,
  GripVertical,
  MapPin,
  MessageCircle,
  Plus,
  Sparkles,
  Trash2,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import {
  PRO_BOOKING_LABELS,
  type AvailabilityState,
  type Lead,
  type Period,
  type ProBooking,
  type ServiceItem,
} from "@proximart/shared";
import {
  useAddPortfolio,
  useDeclineLead,
  useLeads,
  usePortfolio,
  useProAnalytics,
  useProAvailability,
  useProBookings,
  useRemovePortfolio,
  useReorderPortfolio,
  useSaveProAvailability,
  useSaveService,
  useServices,
} from "@/features/pro/queries";
import { formatKobo } from "@/components/detail/price-lines";
import { InfoNote, PanelHeader } from "./overview";
import { formatRelative } from "@/lib/dates";

const w = (iso: string) => new Date(iso).toLocaleString("en-NG", { weekday: "short", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });

/* ------------------------------------------------------------------- leads */

export function LeadsPanel() {
  const router = useRouter();
  const leads = useLeads();
  const decline = useDeclineLead();
  const [target, setTarget] = useState<Lead | null>(null);
  const [reason, setReason] = useState("");
  const [filter, setFilter] = useState<"new" | "quoted" | "all">("new");

  if (leads.isPending) return <ListSkeleton />;
  if (leads.isError)
    return <ErrorState title="Leads did not load" description="New requests are still arriving. Retry." onRetry={() => void leads.refetch()} isRetrying={leads.isFetching} />;

  const rows = (leads.data ?? []).filter((lead) => (filter === "all" ? true : lead.status === filter));

  return (
    <div className="flex flex-col gap-3">
      <PanelHeader
        title="Leads"
        description="Requests in your categories, nearest first. The number under each one is how many quotes the customer already has."
        action={
          <div className="flex gap-1.5">
            {(["new", "quoted", "all"] as const).map((value) => (
              <Chip key={value} selected={filter === value} onClick={() => setFilter(value)}>
                {value === "all" ? "All" : value === "new" ? "New" : "Quoted"}
              </Chip>
            ))}
          </div>
        }
      />

      {rows.length === 0 ? (
        <EmptyState
          illustration="no-results"
          title="No requests yet"
          body="Complete your profile and keep your availability updated. Requests appear here the moment someone in your area needs your trade."
          action={
            <Link href="/pro?tab=availability" className="text-body-sm font-semibold text-brand hover:underline">
              Update availability
            </Link>
          }
        />
      ) : (
        <ul className="flex flex-col gap-3">
          {rows.map((lead) => (
            <li key={lead.id}>
              <Card className="flex flex-col gap-2 p-4">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-body font-semibold text-ink">{lead.title}</p>
                    <p className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-caption text-ink-muted">
                      <span className="capitalize">{lead.category}</span>
                      <span aria-hidden="true">·</span>
                      <span className="inline-flex items-center gap-0.5">
                        <MapPin aria-hidden="true" className="size-3" />
                        {lead.area} · {lead.distance_km} km
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{formatRelative(lead.created_at)}</span>
                    </p>
                  </div>
                  <Badge tone={lead.status === "quoted" ? "success" : lead.status === "declined" ? "neutral" : "brand"} size="sm">
                    {lead.status === "quoted" ? "Quote sent" : lead.status === "declined" ? "Declined" : "New"}
                  </Badge>
                </div>

                <p className="line-clamp-2 text-body-sm text-ink-muted">{lead.description}</p>

                <dl className="grid grid-cols-2 gap-2 text-body-sm sm:grid-cols-4">
                  <div>
                    <dt className="text-caption text-ink-muted">Budget</dt>
                    <dd className="font-semibold tabular-nums text-ink">
                      {formatKobo(lead.budget_min_kobo)}–{formatKobo(lead.budget_max_kobo)}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-caption text-ink-muted">Wanted for</dt>
                    <dd className="text-ink">{w(lead.requested_for)}</dd>
                  </div>
                  <div>
                    <dt className="text-caption text-ink-muted">Quotes already sent</dt>
                    <dd className="text-ink">{lead.quotes_sent}</dd>
                  </div>
                  <div>
                    <dt className="text-caption text-ink-muted">Customer</dt>
                    <dd className="text-ink">{lead.customer_name}</dd>
                  </div>
                </dl>

                {lead.photos.length > 0 ? (
                  <ul className="flex gap-2">
                    {lead.photos.map((photo) => (
                      <li key={photo}>
                        <img src={photo} alt="" className="size-16 rounded-md border border-line object-cover" />
                      </li>
                    ))}
                  </ul>
                ) : null}

                <div className="flex flex-wrap gap-2">
                  <Button size="sm" onClick={() => router.push(`/pro/leads/${lead.id}`)}>
                    {lead.status === "quoted" ? "Edit quote" : "Send quote"}
                  </Button>
                  <Link
                    href="/chat"
                    className="inline-flex min-h-11 items-center gap-1.5 rounded-sm border border-line-strong px-3 text-body-sm font-medium text-ink hover:bg-surface-muted"
                  >
                    <MessageCircle aria-hidden="true" className="size-4" />
                    Ask a question
                  </Link>
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => {
                      setTarget(lead);
                      setReason("");
                    }}
                  >
                    Decline
                  </Button>
                </div>
              </Card>
            </li>
          ))}
        </ul>
      )}

      <Dialog open={Boolean(target)} onOpenChange={(open) => (open ? null : setTarget(null))}>
        <DialogContent size="sm">
          <DialogHeader>
            <DialogTitle>Decline this request?</DialogTitle>
            <DialogDescription>
              The customer is told why. A reason helps them write a better request next time — and it is
              the honest thing to do.
            </DialogDescription>
          </DialogHeader>
          <DialogBody className="flex flex-col gap-2">
            {["Too far from me", "Not my specialty", "Fully booked", "Budget too low"].map((option) => (
              <Chip key={option} selected={reason === option} onClick={() => setReason(option)}>
                {option}
              </Chip>
            ))}
            <Textarea
              label="Anything else (optional)"
              rows={2}
              value={reason.includes(":") ? reason.split(":")[1] ?? "" : ""}
              onChange={(event) => setReason(`${reason.split(":")[0] ?? "Other"}: ${event.target.value}`)}
            />
          </DialogBody>
          <DialogFooter>
            <Button variant="ghost" onClick={() => setTarget(null)}>
              Keep it
            </Button>
            <Button
              disabled={!reason}
              onClick={() => {
                if (!target) return;
                decline.mutate(
                  { id: target.id, reason },
                  {
                    onSuccess: () => {
                      setTarget(null);
                      toast.success("Request declined", { description: "The customer has been told." });
                    },
                    onError: () => toast.error("That did not go through", { description: "Try again in a moment." }),
                  },
                );
              }}
            >
              Decline with reason
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

/* ------------------------------------------------------------------- jobs */

export function JobsPanel() {
  const bookings = useProBookings();
  const [view, setView] = useState<"day" | "week" | "list">("list");

  if (bookings.isPending) return <ListSkeleton />;
  if (bookings.isError)
    return <ErrorState title="Jobs did not load" description="Retry — nothing has been lost." onRetry={() => void bookings.refetch()} isRetrying={bookings.isFetching} />;

  const rows = bookings.data ?? [];

  return (
    <div className="flex flex-col gap-3">
      <PanelHeader
        title="Jobs"
        description="Confirm, then move the job along as it actually happens. The customer sees each step."
        action={
          <SegmentedControl
            label="Calendar view"
            size="sm"
            value={view}
            onValueChange={(value) => setView(value)}
            options={[
              { value: "day", label: "Day" },
              { value: "week", label: "Week" },
              { value: "list", label: "List" },
            ]}
          />
        }
      />

      {view !== "list" ? (
        <Card className="p-4">
          <p className="mb-2 flex items-center gap-2 text-body-sm font-semibold text-ink">
            <CalendarDays aria-hidden="true" className="size-4 text-brand" />
            {view === "day" ? "Today" : "This week"}
          </p>
          <ul className="flex flex-col gap-1.5">
            {rows.slice(0, view === "day" ? 2 : 5).map((booking) => (
              <li key={booking.id}>
                <Link
                  href={`/pro/bookings/${booking.id}`}
                  className="flex items-center justify-between gap-2 rounded-md border border-line px-3 py-2 hover:bg-surface-muted"
                >
                  <span className="min-w-0">
                    <span className="block truncate text-body-sm font-medium text-ink">{booking.title}</span>
                    <span className="block text-caption text-ink-muted">
                      {booking.customer_name} · {booking.area}
                    </span>
                  </span>
                  <span className="shrink-0 text-caption tabular-nums text-ink-muted">
                    {new Date(booking.scheduled_for).toLocaleTimeString("en-NG", { hour: "2-digit", minute: "2-digit" })}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </Card>
      ) : null}

      <ul className="flex flex-col gap-2">
        {rows.map((booking) => (
          <li key={booking.id}>
            <BookingRow booking={booking} />
          </li>
        ))}
      </ul>
    </div>
  );
}

function BookingRow({ booking }: { booking: ProBooking }) {
  return (
    <Link
      href={`/pro/bookings/${booking.id}`}
      className="flex items-start gap-3 rounded-lg border border-line bg-surface p-3 hover:bg-surface-muted focus-visible:focus-ring focus-visible:outline-none"
    >
      <span className="min-w-0 flex-1">
        <span className="flex flex-wrap items-center gap-1.5">
          <Badge
            tone={
              booking.status === "completed"
                ? "success"
                : booking.status === "pending"
                  ? "warning"
                  : booking.status === "cancelled"
                    ? "neutral"
                    : "brand"
            }
            size="sm"
          >
            {PRO_BOOKING_LABELS[booking.status]}
          </Badge>
          <span className="text-caption text-ink-muted">{booking.reference}</span>
        </span>
        <span className="mt-1 block text-body font-semibold text-ink">{booking.title}</span>
        <span className="block text-body-sm text-ink-muted">
          {booking.customer_name} · {booking.area} · {w(booking.scheduled_for)}
        </span>
      </span>
      <span className="shrink-0 text-right">
        <span className="block text-body-sm font-semibold tabular-nums text-ink">{formatKobo(booking.total_kobo)}</span>
        <ChevronRight aria-hidden="true" className="ml-auto size-4 text-ink-muted" />
      </span>
    </Link>
  );
}

/* --------------------------------------------------------------- services */

export function ServicesPanel() {
  const services = useServices();
  const save = useSaveService();
  const [editing, setEditing] = useState<ServiceItem | null>(null);

  if (services.isPending) return <ListSkeleton />;
  if (services.isError)
    return <ErrorState title="Services did not load" onRetry={() => void services.refetch()} isRetrying={services.isFetching} />;

  return (
    <div className="flex flex-col gap-3">
      <PanelHeader title="Services" description="What you do, in your words. These appear on your public page." />
      <ul className="flex flex-col gap-2">
        {(services.data ?? []).map((service) => (
          <li key={service.id}>
            <Card className="flex flex-wrap items-start justify-between gap-3 p-4">
              <div className="min-w-0">
                <p className="text-body font-semibold text-ink">{service.name}</p>
                <p className="text-body-sm text-ink-muted">{service.description}</p>
                <p className="text-caption text-ink-muted">
                  From {formatKobo(service.from_kobo)} · {service.duration_minutes} min · {service.bookings_30d} booked in 30 days
                </p>
              </div>
              <div className="flex items-center gap-2">
                <Badge tone={service.active ? "success" : "neutral"} size="sm">
                  {service.active ? "Live" : "Hidden"}
                </Badge>
                <Button size="sm" variant="outline" onClick={() => setEditing(service)}>
                  Edit
                </Button>
              </div>
            </Card>
          </li>
        ))}
      </ul>

      <Dialog open={Boolean(editing)} onOpenChange={(open) => (open ? null : setEditing(null))}>
        <DialogContent size="md">
          {editing ? (
            <form
              onSubmit={(event) => {
                event.preventDefault();
                save.mutate(editing, {
                  onSuccess: () => {
                    setEditing(null);
                    toast.success("Service saved");
                  },
                });
              }}
            >
              <DialogHeader>
                <DialogTitle>Edit service</DialogTitle>
                <DialogDescription>Price is a starting point; the quote is what binds.</DialogDescription>
              </DialogHeader>
              <DialogBody className="flex flex-col gap-3">
                <Input label="Name" value={editing.name} onChange={(event) => setEditing({ ...editing, name: event.target.value })} required />
                <Textarea label="Description" rows={2} value={editing.description} onChange={(event) => setEditing({ ...editing, description: event.target.value })} />
                <div className="grid grid-cols-2 gap-2">
                  <Input
                    label="From (₦)"
                    type="number"
                    min={0}
                    value={String(editing.from_kobo / 100)}
                    onChange={(event) => setEditing({ ...editing, from_kobo: Math.max(0, Math.round(Number(event.target.value) * 100)) })}
                  />
                  <Input
                    label="Minutes"
                    type="number"
                    min={15}
                    value={String(editing.duration_minutes)}
                    onChange={(event) => setEditing({ ...editing, duration_minutes: Number(event.target.value) })}
                  />
                </div>
                <label className="flex items-center justify-between gap-2">
                  <span className="text-body-sm text-ink">Show on my public page</span>
                  <Switch aria-label="Service visible" checked={editing.active} onCheckedChange={(checked) => setEditing({ ...editing, active: checked })} />
                </label>
              </DialogBody>
              <DialogFooter>
                <Button type="button" variant="ghost" onClick={() => setEditing(null)}>
                  Cancel
                </Button>
                <Button type="submit" isLoading={save.isPending}>
                  Save service
                </Button>
              </DialogFooter>
            </form>
          ) : null}
        </DialogContent>
      </Dialog>
    </div>
  );
}

/* -------------------------------------------------------------- portfolio */

export function PortfolioPanel() {
  const portfolio = usePortfolio();
  const reorder = useReorderPortfolio();
  const remove = useRemovePortfolio();
  const add = useAddPortfolio();
  const [dragging, setDragging] = useState<string | null>(null);

  const rows = useMemo(() => portfolio.data ?? [], [portfolio.data]);

  if (portfolio.isPending) return <ListSkeleton />;
  if (portfolio.isError)
    return <ErrorState title="Portfolio did not load" onRetry={() => void portfolio.refetch()} isRetrying={portfolio.isFetching} />;

  const move = (id: string, direction: -1 | 1) => {
    const index = rows.findIndex((row) => row.id === id);
    const next = [...rows];
    const target = index + direction;
    if (target < 0 || target >= next.length) return;
    const [item] = next.splice(index, 1);
    if (!item) return;
    next.splice(target, 0, item);
    reorder.mutate(next.map((row) => row.id));
  };

  return (
    <div className="flex flex-col gap-3">
      <PanelHeader
        title="Portfolio"
        description="Your best work, in the order you want it seen. Drag on desktop, arrows on a phone."
        action={
          <Button
            size="sm"
            variant="outline"
            onClick={() =>
              add.mutate(
                { title: "New job photo", note: "Add a short note", image: "/images/covers/plate-06.svg" },
                { onSuccess: () => toast.success("Photo added", { description: "Edit the title and note to finish it." }) },
              )
            }
            isLoading={add.isPending}
          >
            <Plus aria-hidden="true" className="size-4" />
            Add photo
          </Button>
        }
      />

      {rows.length === 0 ? (
        <EmptyState
          illustration="no-results"
          title="No photos yet"
          body="Four good photos do more than twenty average ones. Add one job at a time."
        />
      ) : (
        <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {rows.map((item, index) => (
            <li
              key={item.id}
              draggable
              onDragStart={() => setDragging(item.id)}
              onDragOver={(event) => event.preventDefault()}
              onDrop={() => {
                if (!dragging || dragging === item.id) return;
                const ids = rows.map((row) => row.id).filter((id) => id !== dragging);
                ids.splice(index, 0, dragging);
                reorder.mutate(ids);
                setDragging(null);
              }}
              onDragEnd={() => setDragging(null)}
              className={cn("rounded-lg border border-line bg-surface", dragging === item.id && "opacity-60")}
            >
              <img src={item.image} alt="" className="h-32 w-full rounded-t-lg object-cover" />
              <div className="flex items-start gap-2 p-3">
                <GripVertical aria-hidden="true" className="mt-1 size-4 shrink-0 cursor-grab text-ink-muted" />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-body-sm font-semibold text-ink">{item.title}</p>
                  <p className="truncate text-caption text-ink-muted">{item.note}</p>
                </div>
                <div className="flex flex-col">
                  <button
                    type="button"
                    aria-label={`Move ${item.title} up`}
                    disabled={index === 0}
                    onClick={() => move(item.id, -1)}
                    className="flex size-8 items-center justify-center rounded-sm text-ink-muted hover:bg-surface-muted disabled:opacity-40"
                  >
                    <ArrowUp aria-hidden="true" className="size-4" />
                  </button>
                  <button
                    type="button"
                    aria-label={`Move ${item.title} down`}
                    disabled={index === rows.length - 1}
                    onClick={() => move(item.id, 1)}
                    className="flex size-8 items-center justify-center rounded-sm text-ink-muted hover:bg-surface-muted disabled:opacity-40"
                  >
                    <ArrowDown aria-hidden="true" className="size-4" />
                  </button>
                </div>
                <button
                  type="button"
                  aria-label={`Remove ${item.title}`}
                  onClick={() => remove.mutate(item.id, { onSuccess: () => toast.success("Photo removed") })}
                  className="flex size-8 items-center justify-center rounded-sm text-danger hover:bg-danger/10"
                >
                  <Trash2 aria-hidden="true" className="size-4" />
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

/* ------------------------------------------------------------ availability */

export function AvailabilityPanel() {
  const query = useProAvailability();
  const save = useSaveProAvailability();
  const [draft, setDraft] = useState<AvailabilityState | null>(null);
  const state = draft ?? query.data ?? null;

  if (query.isPending || !state) return <ListSkeleton />;
  if (query.isError)
    return <ErrorState title="Availability did not load" onRetry={() => void query.refetch()} isRetrying={query.isFetching} />;

  const weekdays = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

  return (
    <div className="flex flex-col gap-4">
      <PanelHeader title="Availability" description="When you can work. Customers only see slots that fit these rules." />

      <Card className="flex flex-col gap-2 p-4">
        {state.rules.map((rule) => (
          <div key={rule.weekday} className="flex flex-wrap items-center gap-2">
            <Switch
              aria-label={`${weekdays[rule.weekday]} available`}
              checked={rule.enabled}
              onCheckedChange={(checked) =>
                setDraft({
                  ...state,
                  rules: state.rules.map((row) => (row.weekday === rule.weekday ? { ...row, enabled: checked } : row)),
                })
              }
            />
            <span className={cn("w-24 text-body-sm", rule.enabled ? "text-ink" : "text-ink-muted")}>
              {weekdays[rule.weekday]}
            </span>
            {rule.enabled ? (
              <div className="flex items-center gap-1">
                <TimePicker
                  hideLabel
                  size="sm"
                  aria-label={`${weekdays[rule.weekday]} from`}
                  value={rule.from}
                  onChange={(value) =>
                    setDraft({
                      ...state,
                      rules: state.rules.map((row) => (row.weekday === rule.weekday ? { ...row, from: value } : row)),
                    })
                  }
                  containerClassName="w-32"
                />
                <span className="text-ink-muted">–</span>
                <TimePicker
                  hideLabel
                  size="sm"
                  aria-label={`${weekdays[rule.weekday]} to`}
                  value={rule.to}
                  onChange={(value) =>
                    setDraft({
                      ...state,
                      rules: state.rules.map((row) => (row.weekday === rule.weekday ? { ...row, to: value } : row)),
                    })
                  }
                  containerClassName="w-32"
                />
              </div>
            ) : (
              <span className="text-caption text-ink-muted">Not working</span>
            )}
          </div>
        ))}
      </Card>

      <Card className="flex flex-col gap-3 p-4">
        <p className="text-body font-semibold text-ink">Date exceptions</p>
        {state.exceptions.length === 0 ? (
          <p className="text-body-sm text-ink-muted">None. Every working day above is open.</p>
        ) : (
          <ul className="flex flex-col gap-2">
            {state.exceptions.map((exception) => (
              <li key={exception.id} className="flex items-center justify-between gap-2 rounded-md border border-line px-3 py-2">
                <span className="text-body-sm text-ink">
                  {new Date(`${exception.date}T00:00:00`).toLocaleDateString("en-NG", { day: "numeric", month: "short" })} ·{" "}
                  {exception.note}
                </span>
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => setDraft({ ...state, exceptions: state.exceptions.filter((row) => row.id !== exception.id) })}
                >
                  Remove
                </Button>
              </li>
            ))}
          </ul>
        )}
        <Button
          size="sm"
          variant="outline"
          onClick={() =>
            setDraft({
              ...state,
              exceptions: [
                ...state.exceptions,
                { id: `ex-${Date.now()}`, date: new Date(Date.now() + 7 * 86_400_000).toISOString().slice(0, 10), available: false, note: "Day off" },
              ],
            })
          }
        >
          <Plus aria-hidden="true" className="size-4" />
          Add a day off
        </Button>
      </Card>

      <div className="grid gap-3 sm:grid-cols-2">
        <Input
          label="Notice needed (hours)"
          type="number"
          min={0}
          value={String(state.lead_time_hours)}
          onChange={(event) => setDraft({ ...state, lead_time_hours: Number(event.target.value) })}
          hint="The shortest notice you will accept."
        />
        <Input
          label="Service radius (km)"
          type="number"
          min={1}
          value={String(state.service_radius_km)}
          onChange={(event) => setDraft({ ...state, service_radius_km: Number(event.target.value) })}
          hint="Leads beyond this are shown last."
        />
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <Button
          disabled={!draft}
          isLoading={save.isPending}
          onClick={() => {
            if (!draft) return;
            save.mutate(draft, {
              onSuccess: () => {
                setDraft(null);
                toast.success("Availability saved");
              },
              onError: () => toast.error("That did not save"),
            });
          }}
        >
          Save availability
        </Button>
        {draft ? (
          <Button variant="ghost" onClick={() => setDraft(null)}>
            Discard changes
          </Button>
        ) : null}
        <span className="text-caption text-ink-muted">Unsaved changes are marked until you save.</span>
      </div>

      <InfoNote>
        Changing these rules does not cancel jobs you already confirmed. It only changes who can book you next.
      </InfoNote>
    </div>
  );
}

/* --------------------------------------------------------------- analytics */

export function AnalyticsPanel() {
  const [period, setPeriod] = useState<Period>("30d");
  const analytics = useProAnalytics(period);

  if (analytics.isPending) return <ListSkeleton />;
  if (analytics.isError)
    return <ErrorState title="Analytics did not load" onRetry={() => void analytics.refetch()} isRetrying={analytics.isFetching} />;

  const data = analytics.data;
  if (!data) return null;
  const top = data.funnel[0]?.value ?? 1;

  return (
    <div className="flex flex-col gap-4">
      <PanelHeader
        title="Analytics"
        description="Where people drop off, and how fast you answer."
        action={
          <SegmentedControl
            label="Reporting period"
            size="sm"
            value={period}
            onValueChange={(value) => setPeriod(value)}
            options={[
              { value: "7d", label: "7 days" },
              { value: "30d", label: "30 days" },
              { value: "90d", label: "90 days" },
            ]}
          />
        }
      />

      <Card className="flex flex-col gap-3 p-4">
        <p className="text-body-sm font-semibold text-ink">From seen to booked</p>
        <ul className="flex flex-col gap-2">
          {data.funnel.map((step, index) => {
            const previous = data.funnel[index - 1];
            const rate = previous && previous.value > 0 ? Math.round((step.value / previous.value) * 100) : null;
            return (
              <li key={step.key}>
                <div className="flex items-baseline justify-between text-body-sm">
                  <span className="text-ink">{step.label}</span>
                  <span className="tabular-nums text-ink-muted">
                    {step.value.toLocaleString("en-NG")}
                    {rate !== null ? ` · ${rate}% of previous` : ""}
                  </span>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-full bg-surface-muted">
                  <div className="h-full rounded-full bg-brand" style={{ width: `${Math.max(4, (step.value / top) * 100)}%` }} />
                </div>
              </li>
            );
          })}
        </ul>
      </Card>

      <div className="grid gap-3 sm:grid-cols-3">
        {[
          { label: "Median reply", value: `${data.median_response_minutes} min` },
          { label: "Quotes accepted", value: `${data.quote_acceptance_pct}%` },
          { label: "Repeat customers", value: `${data.repeat_customer_pct}%` },
        ].map((tile) => (
          <Card key={tile.label} className="p-4">
            <p className="text-body-sm text-ink-muted">{tile.label}</p>
            <p className="text-h2 font-semibold tabular-nums text-ink">{tile.value}</p>
          </Card>
        ))}
      </div>

      <Card className="flex flex-col gap-2 p-4">
        <p className="text-body-sm font-semibold text-ink">Response time trend</p>
        <ul className="flex items-end gap-1.5" aria-label="Median reply time by day">
          {data.response_time.map((point) => (
            <li key={point.date} className="flex flex-1 flex-col items-center gap-1">
              <span
                className="w-full rounded-t-sm bg-teal-200"
                style={{ height: `${Math.min(80, point.minutes)}px` }}
                title={`${point.minutes} minutes`}
              >
                <span className="sr-only">{`${point.date}: ${point.minutes} minutes`}</span>
              </span>
              <span className="text-[10px] text-ink-muted">{point.date.slice(8)}</span>
            </li>
          ))}
        </ul>
      </Card>

      <Card className="p-4">
        <p className="text-body-sm font-semibold text-ink">Where the work is</p>
        <ul className="mt-2 flex flex-col gap-1 text-body-sm">
          {data.top_areas.map((area) => (
            <li key={area.area} className="flex justify-between">
              <span className="text-ink">{area.area}</span>
              <span className="tabular-nums text-ink-muted">{area.jobs} jobs</span>
            </li>
          ))}
        </ul>
      </Card>
    </div>
  );
}

export function AiSoon() {
  return (
    <div className="flex items-center justify-between gap-2 rounded-md border border-dashed border-line-strong px-3 py-2">
      <span className="flex items-center gap-2 text-body-sm text-ink-muted">
        <Sparkles aria-hidden="true" className="size-4" />
        Draft with AI
      </span>
      <Badge tone="neutral" size="sm">
        Coming soon
      </Badge>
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

export { Select };

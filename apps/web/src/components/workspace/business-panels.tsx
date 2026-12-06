"use client";

import {
  Badge,
  Button,
  Card,
  ErrorState,
  Input,
  Select,
  Skeleton,
  Switch,
  Textarea,
  TimePicker,
  cn,
  toast,
} from "@proximart/ui";
import { MapPin, Plus, Star, Trash2 } from "lucide-react";
import { useState } from "react";
import type { ClaimedPlace, MenuSection } from "@proximart/shared";
import {
  useClaimedPlace,
  usePlaceDeals,
  useReplyToVisitor,
  useSavePlace,
  useSavePlaceDeal,
  useVisitorReviews,
} from "@/features/business-manage/queries";
import { formatKobo } from "@/components/detail/price-lines";
import { InfoNote, PanelHeader } from "./overview";

const AMENITIES = ["Eating in", "Takeaway", "Delivery", "Air conditioning", "Car park", "Card payments", "Wifi", "Generator"];

export function PlacePanel() {
  const query = useClaimedPlace();
  const save = useSavePlace();
  const [draft, setDraft] = useState<ClaimedPlace | null>(null);

  if (query.isPending) return <Skeleton className="h-80 w-full rounded-lg" />;
  if (query.isError || !query.data) return <ErrorState title="Your place did not load" onRetry={() => void query.refetch()} isRetrying={query.isFetching} />;

  const place = draft ?? query.data;
  const patch = (change: Partial<ClaimedPlace>) => setDraft({ ...place, ...change });

  return (
    <div className="flex flex-col gap-4">
      <PanelHeader
        title="Your place"
        description={`${place.views_30d.toLocaleString("en-NG")} views and ${place.directions_30d} direction requests in 30 days.`}
        action={
          <Button size="sm" isLoading={save.isPending} disabled={!draft} onClick={() => draft && save.mutate(draft, { onSuccess: () => { setDraft(null); toast.success("Place updated"); } })}>
            Save changes
          </Button>
        }
      />

      <Card className="flex flex-col gap-3 p-4">
        <Input label="Name" value={place.name} onChange={(event) => patch({ name: event.target.value })} />
        <Textarea label="Description" rows={3} value={place.description} onChange={(event) => patch({ description: event.target.value })} />
        <div className="grid gap-2 sm:grid-cols-2">
          <Input label="Phone" inputMode="tel" value={place.phone} onChange={(event) => patch({ phone: event.target.value })} />
          <Input label="WhatsApp" inputMode="tel" value={place.whatsapp} onChange={(event) => patch({ whatsapp: event.target.value })} />
        </div>
        <p className="flex items-center gap-1 text-caption text-ink-muted">
          <MapPin aria-hidden="true" className="size-3.5" />
          {place.area} · {place.category}
          {place.verified ? <Badge tone="success" size="sm">Claimed</Badge> : null}
        </p>
      </Card>

      <Card className="flex flex-col gap-2 p-4">
        <h2 className="text-body font-semibold text-ink">Opening hours</h2>
        {place.hours.map((row, index) => (
          <div key={row.weekday} className="flex flex-wrap items-center gap-2">
            <Switch
              aria-label={`${row.weekday} open`}
              checked={!row.closed}
              onCheckedChange={(open) =>
                patch({ hours: place.hours.map((day, i) => (i === index ? { ...day, closed: !open } : day)) })
              }
            />
            <span className={cn("w-24 text-body-sm", row.closed ? "text-ink-muted" : "text-ink")}>{row.weekday}</span>
            {row.closed ? (
              <span className="text-caption text-ink-muted">Closed</span>
            ) : (
              <div className="flex items-center gap-1">
                <TimePicker hideLabel size="sm" aria-label={`${row.weekday} opens`} value={row.open} containerClassName="w-28" onChange={(value) => patch({ hours: place.hours.map((day, i) => (i === index ? { ...day, open: value } : day)) })} />
                <span className="text-ink-muted">–</span>
                <TimePicker hideLabel size="sm" aria-label={`${row.weekday} closes`} value={row.close} containerClassName="w-28" onChange={(value) => patch({ hours: place.hours.map((day, i) => (i === index ? { ...day, close: value } : day)) })} />
              </div>
            )}
          </div>
        ))}
      </Card>

      <Card className="flex flex-col gap-2 p-4">
        <h2 className="text-body font-semibold text-ink">Special days</h2>
        {place.special_days.length === 0 ? <p className="text-caption text-ink-muted">No exceptions — the weekly hours above apply.</p> : null}
        <ul className="flex flex-col gap-1.5">
          {place.special_days.map((row) => (
            <li key={row.id} className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-line px-2 py-1.5">
              <span className="text-body-sm text-ink">
                {new Date(`${row.date}T00:00:00`).toLocaleDateString("en-NG", { day: "numeric", month: "short" })} · {row.note}
                {row.closed ? " · closed" : ` · ${row.open}–${row.close}`}
              </span>
              <button type="button" aria-label="Remove special day" onClick={() => patch({ special_days: place.special_days.filter((day) => day.id !== row.id) })} className="flex size-8 items-center justify-center rounded-sm text-danger hover:bg-danger/10">
                <Trash2 aria-hidden="true" className="size-3.5" />
              </button>
            </li>
          ))}
        </ul>
        <Button
          size="sm"
          variant="outline"
          onClick={() =>
            patch({
              special_days: [
                ...place.special_days,
                {
                  id: `sd-${Date.now()}`,
                  date: new Date(Date.now() + 5 * 86_400_000).toISOString().slice(0, 10),
                  note: "Public holiday",
                  closed: true,
                  open: "10:00",
                  close: "20:00",
                },
              ],
            })
          }
        >
          <Plus aria-hidden="true" className="size-4" />
          Add a special day
        </Button>
      </Card>

      <Card className="flex flex-col gap-2 p-4">
        <h2 className="text-body font-semibold text-ink">Amenities</h2>
        <div className="flex flex-wrap gap-1.5">
          {AMENITIES.map((amenity) => {
            const on = place.amenities.includes(amenity);
            return (
              <button
                key={amenity}
                type="button"
                aria-pressed={on}
                onClick={() =>
                  patch({ amenities: on ? place.amenities.filter((row) => row !== amenity) : [...place.amenities, amenity] })
                }
                className={cn(
                  "min-h-11 rounded-md border px-3 text-body-sm",
                  on ? "border-brand bg-teal-50 text-brand" : "border-line bg-surface text-ink hover:bg-surface-muted",
                )}
              >
                {amenity}
              </button>
            );
          })}
        </div>
      </Card>

      <InfoNote>
        Your place links to {place.linked_space_slugs.length} space and{" "}
        {place.linked_store_slug ? `the store ${place.linked_store_slug}` : "no store yet"}. Linked pages show the
        same phone number, so a guest never gets two answers.
      </InfoNote>
    </div>
  );
}

export function MenuPanel() {
  const query = useClaimedPlace();
  const save = useSavePlace();
  const [draft, setDraft] = useState<ClaimedPlace | null>(null);

  if (query.isPending) return <Skeleton className="h-72 w-full rounded-lg" />;
  if (query.isError || !query.data) return <ErrorState title="Menu did not load" onRetry={() => void query.refetch()} isRetrying={query.isFetching} />;

  const place = draft ?? query.data;
  const patch = (change: Partial<ClaimedPlace>) => setDraft({ ...place, ...change });
  const updateSection = (id: string, change: Partial<MenuSection>) =>
    patch({ menu: place.menu.map((section) => (section.id === id ? { ...section, ...change } : section)) });

  return (
    <div className="flex flex-col gap-4">
      <PanelHeader
        title="Menu and prices"
        description="What people see before they decide. Prices in naira, exactly as at the counter."
        action={
          <Button size="sm" isLoading={save.isPending} disabled={!draft} onClick={() => draft && save.mutate(draft, { onSuccess: () => { setDraft(null); toast.success("Menu saved"); } })}>
            Save menu
          </Button>
        }
      />

      {place.menu.map((section) => (
        <Card key={section.id} className="flex flex-col gap-2 p-4">
          <Input label="Section" value={section.name} onChange={(event) => updateSection(section.id, { name: event.target.value })} />
          <ul className="flex flex-col gap-2">
            {section.items.map((item) => (
              <li key={item.id} className="flex flex-wrap items-end gap-2">
                <Input aria-label="Item" value={item.name} className="min-w-40 flex-1" onChange={(event) => updateSection(section.id, { items: section.items.map((row) => (row.id === item.id ? { ...row, name: event.target.value } : row)) })} />
                <Input aria-label="Price in naira" type="number" min={0} value={String(item.price_kobo / 100)} className="w-28" onChange={(event) => updateSection(section.id, { items: section.items.map((row) => (row.id === item.id ? { ...row, price_kobo: Math.round(Number(event.target.value) * 100) } : row)) })} />
                <button type="button" aria-label="Remove item" onClick={() => updateSection(section.id, { items: section.items.filter((row) => row.id !== item.id) })} className="flex size-11 items-center justify-center rounded-sm text-danger hover:bg-danger/10">
                  <Trash2 aria-hidden="true" className="size-4" />
                </button>
              </li>
            ))}
          </ul>
          <Button
            size="sm"
            variant="ghost"
            onClick={() =>
              updateSection(section.id, {
                items: [...section.items, { id: `mi-${Date.now()}`, name: "New item", price_kobo: 0, description: "" }],
              })
            }
          >
            <Plus aria-hidden="true" className="size-4" />
            Add item
          </Button>
        </Card>
      ))}

      <Button
        variant="outline"
        onClick={() => patch({ menu: [...place.menu, { id: `ms-${Date.now()}`, name: "New section", items: [] }] })}
      >
        <Plus aria-hidden="true" className="size-4" />
        Add a section
      </Button>
    </div>
  );
}

export function BusinessReviewsPanel() {
  const query = useVisitorReviews();
  const reply = useReplyToVisitor();
  const [drafts, setDrafts] = useState<Record<string, string>>({});

  if (query.isPending) return <Skeleton className="h-72 w-full rounded-lg" />;
  if (query.isError) return <ErrorState title="Reviews did not load" onRetry={() => void query.refetch()} isRetrying={query.isFetching} />;

  return (
    <div className="flex flex-col gap-3">
      <PanelHeader title="Visitor reviews" description="A short answer is visible to everyone deciding where to eat tonight." />
      <ul className="flex flex-col gap-2">
        {(query.data ?? []).map((review) => {
          const value = drafts[review.id] ?? review.reply ?? "";
          return (
            <li key={review.id}>
              <Card className="flex flex-col gap-2 p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-body font-semibold text-ink">{review.author}</p>
                  <span className="flex items-center gap-0.5 text-body-sm text-ink-muted" aria-label={`${review.rating} out of 5`}>
                    {Array.from({ length: 5 }).map((_, index) => (
                      <Star key={index} aria-hidden="true" className={cn("size-3.5", index < review.rating ? "fill-lime-500 text-lime-500" : "text-line")} />
                    ))}
                  </span>
                </div>
                <p className="text-body-sm text-ink">{review.body}</p>
                {review.reply ? (
                  <p className="rounded-md bg-surface-muted p-2 text-body-sm text-ink-muted">
                    <span className="font-semibold text-ink">You replied: </span>
                    {review.reply}
                  </p>
                ) : (
                  <>
                    <Textarea
                      label="Your reply"
                      rows={2}
                      maxLength={400}
                      value={value}
                      onChange={(event) => setDrafts((current) => ({ ...current, [review.id]: event.target.value }))}
                      hint={`${value.length} / 400`}
                    />
                    <Button
                      size="sm"
                      disabled={value.trim().length < 3}
                      isLoading={reply.isPending}
                      onClick={() =>
                        reply.mutate(
                          { id: review.id, reply: value.trim() },
                          { onSuccess: () => toast.success("Reply posted") },
                        )
                      }
                    >
                      Post reply
                    </Button>
                  </>
                )}
              </Card>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

export function BusinessDealsPanel() {
  const query = usePlaceDeals();
  const save = useSavePlaceDeal();
  const [title, setTitle] = useState("Lunch special");
  const [percent, setPercent] = useState(10);

  if (query.isPending) return <Skeleton className="h-56 w-full rounded-lg" />;
  if (query.isError) return <ErrorState title="Deals did not load" onRetry={() => void query.refetch()} isRetrying={query.isFetching} />;

  return (
    <div className="flex flex-col gap-3">
      <PanelHeader title="Deals" description="A voucher shown at the counter, with a real end date." />
      <ul className="flex flex-col gap-2">
        {(query.data ?? []).map((deal) => (
          <li key={deal.id} className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-line bg-surface p-3">
            <div>
              <p className="text-body-sm font-semibold text-ink">{deal.title}</p>
              <p className="text-caption text-ink-muted">
                {deal.discount_percent}% off · {deal.redemptions} redeemed · ends{" "}
                {new Date(deal.ends_at).toLocaleDateString("en-NG", { day: "numeric", month: "short" })}
              </p>
            </div>
            <Badge tone={deal.status === "live" ? "lime" : "neutral"} size="sm">
              {deal.status}
            </Badge>
          </li>
        ))}
      </ul>

      <Card className="flex flex-col gap-2 p-4">
        <h2 className="text-body font-semibold text-ink">New deal</h2>
        <Input label="Title" value={title} onChange={(event) => setTitle(event.target.value)} />
        <Select
          label="Discount"
          value={String(percent)}
          onValueChange={(value) => setPercent(Number(value))}
          options={[5, 10, 15, 20, 25].map((value) => ({ value: String(value), label: `${value}%` }))}
        />
        <Button
          size="sm"
          isLoading={save.isPending}
          onClick={() => {
            const now = Date.now();
            save.mutate(
              {
                id: `pd-${now}`,
                title,
                discount_percent: percent,
                product_ids: [],
                starts_at: new Date(now).toISOString(),
                ends_at: new Date(now + 7 * 86_400_000).toISOString(),
                status: "live",
                redemptions: 0,
              },
              { onSuccess: () => toast.success("Deal is live") },
            );
          }}
        >
          Start deal
        </Button>
      </Card>
    </div>
  );
}

export { formatKobo };

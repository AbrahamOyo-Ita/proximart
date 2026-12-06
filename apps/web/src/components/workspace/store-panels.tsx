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
  Select,
  Skeleton,
  Textarea,
  cn,
  toast,
} from "@proximart/ui";
import { AlertTriangle, ChevronRight, Clock, ImagePlus, Minus, Plus, Store } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import {
  STORE_ORDER_COLUMNS,
  STORE_ORDER_STATUS_LABELS,
  type BulkRow,
  type SellerOrder,
  type SellerProduct,
  type StoreOrderStatus,
  type StoreProfile,
} from "@proximart/shared";
import {
  useAdjustStock,
  useImportRows,
  useSaveProduct,
  useSaveStoreDeal,
  useSaveStoreProfile,
  useStoreDeals,
  useStoreOrders,
  useStoreProducts,
  useStoreProfile,
  useSetOrderStatus,
} from "@/features/store-tools/queries";
import { formatKobo } from "@/components/detail/price-lines";
import { formatNaira } from "@/lib/money";
import { countdownLabel, useCountdownNow } from "./use-countdown";
import { InfoNote, PanelHeader } from "./overview";

const STATUS_TONE = { active: "success", draft: "neutral", paused: "warning", sold_out: "danger" } as const;

export function ProductsPanel() {
  const products = useStoreProducts();
  const adjust = useAdjustStock();
  const save = useSaveProduct();

  if (products.isPending) return <ListSkeleton />;
  if (products.isError)
    return <ErrorState title="Products did not load" description="Your shop is still open. Retry." onRetry={() => void products.refetch()} isRetrying={products.isFetching} />;

  const rows = products.data ?? [];

  if (rows.length === 0) {
    return (
      <EmptyState
        illustration="no-orders"
        title="No products yet"
        body="Add your first product — a clear photo, an honest description and a real price sell more than ten listings."
        action={
          <Link href="/store/products/new" className="text-body-sm font-semibold text-brand hover:underline">
            Add a product
          </Link>
        }
      />
    );
  }

  return (
    <div className="flex flex-col gap-3">
      <PanelHeader
        title="Products"
        description={`${rows.length} products · ${rows.filter((row) => row.status === "active").length} live`}
        action={
          <div className="flex gap-2">
            <Link
              href="/store/products/new"
              className="inline-flex min-h-11 items-center gap-1.5 rounded-sm bg-brand px-3 text-body-sm font-medium text-white hover:bg-teal-500"
            >
              <Plus aria-hidden="true" className="size-4" />
              New product
            </Link>
            <Link
              href="/store?tab=inventory"
              className="inline-flex min-h-11 items-center rounded-sm border border-line-strong px-3 text-body-sm font-medium text-ink hover:bg-surface-muted"
            >
              Bulk add
            </Link>
          </div>
        }
      />

      {/* Table on a laptop, cards on the phone the shop actually uses. */}
      <div className="hidden overflow-hidden rounded-lg border border-line md:block">
        <table className="w-full text-body-sm">
          <thead className="bg-surface-muted text-left text-caption tracking-wide text-ink-muted uppercase">
            <tr>
              <th className="px-3 py-2">Product</th>
              <th className="px-3 py-2">Price</th>
              <th className="px-3 py-2">Stock</th>
              <th className="px-3 py-2">Status</th>
              <th className="px-3 py-2">Views</th>
              <th className="px-3 py-2 text-right">Actions</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((product) => (
              <tr key={product.id} className="border-t border-line">
                <td className="px-3 py-2">
                  <Link href={`/store/products/${product.id}`} className="flex items-center gap-2 hover:underline">
                    {product.images[0] ? (
                      <img src={product.images[0]} alt="" className="size-10 rounded-sm border border-line object-cover" />
                    ) : (
                      <span className="flex size-10 items-center justify-center rounded-sm border border-dashed border-line text-ink-muted">
                        <ImagePlus aria-hidden="true" className="size-4" />
                      </span>
                    )}
                    <span className="min-w-0">
                      <span className="block truncate font-medium text-ink">{product.name || "Untitled draft"}</span>
                      <span className="block text-caption text-ink-muted">{product.sku}</span>
                    </span>
                  </Link>
                </td>
                <td className="px-3 py-2 tabular-nums">{formatKobo(product.price_kobo)}</td>
                <td className="px-3 py-2 tabular-nums">
                  <span className={cn(product.stock <= product.low_stock_at && "font-semibold text-warning")}>{product.stock}</span>
                </td>
                <td className="px-3 py-2">
                  <Badge tone={STATUS_TONE[product.status]} size="sm">
                    {product.status.replace("_", " ")}
                  </Badge>
                </td>
                <td className="px-3 py-2 tabular-nums text-ink-muted">{product.views}</td>
                <td className="px-3 py-2">
                  <div className="flex items-center justify-end gap-1">
                    <Button size="sm" variant="ghost" aria-label={`Reduce stock for ${product.name}`} onClick={() => adjust.mutate({ id: product.id, stock: Math.max(0, product.stock - 1) })}>
                      <Minus aria-hidden="true" className="size-4" />
                    </Button>
                    <Button size="sm" variant="ghost" aria-label={`Add stock for ${product.name}`} onClick={() => adjust.mutate({ id: product.id, stock: product.stock + 1 })}>
                      <Plus aria-hidden="true" className="size-4" />
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() =>
                        save.mutate(
                          { ...product, status: product.status === "active" ? "paused" : "active" },
                          { onSuccess: () => toast.success(product.status === "active" ? "Product paused" : "Product is live") },
                        )
                      }
                    >
                      {product.status === "active" ? "Pause" : "Publish"}
                    </Button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <ul className="flex flex-col gap-2 md:hidden">
        {rows.map((product) => (
          <li key={product.id}>
            <Card className="flex gap-3 p-3">
              {product.images[0] ? (
                <img src={product.images[0]} alt="" className="size-16 rounded-md border border-line object-cover" />
              ) : (
                <span className="flex size-16 items-center justify-center rounded-md border border-dashed border-line text-ink-muted">
                  <ImagePlus aria-hidden="true" className="size-5" />
                </span>
              )}
              <div className="min-w-0 flex-1">
                <Link href={`/store/products/${product.id}`} className="block truncate text-body-sm font-semibold text-ink">
                  {product.name || "Untitled draft"}
                </Link>
                <p className="text-caption text-ink-muted">
                  {formatKobo(product.price_kobo)} · {product.stock} in stock · {product.views} views
                </p>
                <div className="mt-1 flex items-center gap-1.5">
                  <Badge tone={STATUS_TONE[product.status]} size="sm">
                    {product.status.replace("_", " ")}
                  </Badge>
                  <Button size="sm" variant="outline" onClick={() => adjust.mutate({ id: product.id, stock: product.stock + 1 })}>
                    +1 stock
                  </Button>
                </div>
              </div>
              <ChevronRight aria-hidden="true" className="size-4 shrink-0 self-center text-ink-muted" />
            </Card>
          </li>
        ))}
      </ul>
    </div>
  );
}

export function InventoryPanel() {
  const products = useStoreProducts();
  const adjust = useAdjustStock();
  const [bulkOpen, setBulkOpen] = useState(false);

  if (products.isPending) return <ListSkeleton />;
  if (products.isError) return <ErrorState title="Inventory did not load" onRetry={() => void products.refetch()} isRetrying={products.isFetching} />;

  const rows = products.data ?? [];
  const low = rows.filter((row) => row.stock <= row.low_stock_at);

  return (
    <div className="flex flex-col gap-3">
      <PanelHeader
        title="Inventory"
        description="Stock you can see, before a customer finds it empty."
        action={
          <Button size="sm" variant="outline" onClick={() => setBulkOpen(true)}>
            Bulk add
          </Button>
        }
      />

      {low.length > 0 ? (
        <div className="flex items-start gap-2 rounded-md border border-warning/40 bg-warning-soft p-3">
          <AlertTriangle aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-warning" />
          <p className="text-body-sm text-warning-ink">
            {low.length} {low.length === 1 ? "product is" : "products are"} at or below the low-stock level you set.
          </p>
        </div>
      ) : (
        <p className="rounded-md bg-surface-muted p-3 text-body-sm text-ink-muted">Everything is above its low-stock level.</p>
      )}

      <ul className="flex flex-col gap-2">
        {rows.map((product) => (
          <li key={product.id} className="flex flex-wrap items-center gap-2 rounded-lg border border-line bg-surface p-3">
            <div className="min-w-0 flex-1">
              <p className="truncate text-body-sm font-medium text-ink">{product.name || "Untitled draft"}</p>
              <p className="text-caption text-ink-muted">
                {product.stock} in stock · alert at {product.low_stock_at} · {product.variants.length} variants
              </p>
            </div>
            <div className="flex items-center gap-1">
              <Button size="sm" variant="outline" aria-label={`Reduce ${product.name} stock`} onClick={() => adjust.mutate({ id: product.id, stock: Math.max(0, product.stock - 1) })}>
                <Minus aria-hidden="true" className="size-4" />
              </Button>
              <span className="w-8 text-center text-body-sm tabular-nums">{product.stock}</span>
              <Button size="sm" variant="outline" aria-label={`Add ${product.name} stock`} onClick={() => adjust.mutate({ id: product.id, stock: product.stock + 1 })}>
                <Plus aria-hidden="true" className="size-4" />
              </Button>
            </div>
          </li>
        ))}
      </ul>

      <BulkImportDialog open={bulkOpen} onOpenChange={setBulkOpen} />
    </div>
  );
}

export function BulkImportDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (open: boolean) => void }) {
  const importRows = useImportRows();
  const [text, setText] = useState(
    'name,price_naira,stock,category\n"Ankara wax — 6 yards",18500,20,fabrics\n"Kente sash",9500,8,accessories\n"Ready-made kaftan",26000,,clothing',
  );
  const [rows, setRows] = useState<BulkRow[] | null>(null);

  const parse = () => {
    const lines = text.trim().split("\n").slice(1);
    const parsed: BulkRow[] = lines.map((raw, index) => {
      const cells = raw.match(/("([^"]*)"|[^,]*)(,|$)/g)?.map((cell) => cell.replace(/,$/, "").replace(/^"|"$/g, "").trim()) ?? [];
      const [name = "", price = "", stock = "", category = ""] = cells;
      const errors: string[] = [];
      if (!name) errors.push("Name is required");
      if (!price || Number.isNaN(Number(price))) errors.push("Price must be a number");
      if (stock && Number.isNaN(Number(stock))) errors.push("Stock must be a number");
      if (!category) errors.push("Category is required");
      return { row: index + 2, name, price_naira: price, stock, category, errors };
    });
    setRows(parsed);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent size="lg">
        <DialogHeader>
          <DialogTitle>Bulk add products</DialogTitle>
          <DialogDescription>
            Paste rows from a spreadsheet, or upload the CSV. Nothing is created until you import — every row
            is checked first.
          </DialogDescription>
        </DialogHeader>
        <DialogBody className="flex flex-col gap-3">
          <label className="flex min-h-11 cursor-pointer items-center justify-center rounded-md border border-dashed border-line-strong px-3 text-body-sm text-ink hover:bg-surface-muted">
            Upload a CSV
            <input
              type="file"
              accept=".csv,text/csv"
              className="sr-only"
              onChange={async (event) => {
                const file = event.target.files?.[0];
                if (!file) return;
                setText(await file.text());
                setRows(null);
              }}
            />
          </label>
          <Textarea label="Rows" rows={6} value={text} onChange={(event) => { setText(event.target.value); setRows(null); }} hint="First line is the header: name,price_naira,stock,category" />
          <Button variant="outline" onClick={parse}>
            Check rows
          </Button>

          {rows ? (
            <div className="flex flex-col gap-2">
              <p className="text-body-sm font-semibold text-ink">
                {rows.filter((row) => row.errors.length === 0).length} of {rows.length} rows are ready
              </p>
              <ul className="flex max-h-64 flex-col gap-1 overflow-y-auto">
                {rows.map((row) => (
                  <li key={row.row} className={cn("rounded-md border px-2 py-1.5 text-caption", row.errors.length > 0 ? "border-danger/40 bg-danger/5" : "border-line")}>
                    <span className="font-mono text-[11px] text-ink-muted">Row {row.row}</span>{" "}
                    <span className="text-ink">{row.name || "(no name)"}</span>
                    {row.errors.length > 0 ? <span className="block text-danger">{row.errors.join(" · ")}</span> : null}
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
        </DialogBody>
        <DialogFooter>
          <Button variant="ghost" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button
            disabled={!rows || rows.every((row) => row.errors.length > 0)}
            isLoading={importRows.isPending}
            onClick={() => {
              if (!rows) return;
              importRows.mutate(rows, {
                onSuccess: (result) => {
                  toast.success(`${result.imported} products imported`, {
                    description: result.skipped > 0 ? `${result.skipped} rows were skipped because they had errors.` : "All rows were valid.",
                  });
                  onOpenChange(false);
                  setRows(null);
                },
              });
            }}
          >
            Import {rows ? rows.filter((row) => row.errors.length === 0).length : 0} products
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export function OrdersPanel() {
  const orders = useStoreOrders();
  const setStatus = useSetOrderStatus();
  const now = useCountdownNow();

  if (orders.isPending) return <ListSkeleton />;
  if (orders.isError) return <ErrorState title="Orders did not load" description="Retry — customers are still waiting." onRetry={() => void orders.refetch()} isRetrying={orders.isFetching} />;

  const rows = orders.data ?? [];

  return (
    <div className="flex flex-col gap-3">
      <PanelHeader title="Orders" description="Confirm within 24 hours or the order cancels itself and the customer is refunded." />

      <div className="hidden gap-3 lg:grid lg:grid-cols-5">
        {STORE_ORDER_COLUMNS.map((status) => {
          const column = rows.filter((order) => order.status === status);
          return (
            <section key={status} aria-labelledby={`col-${status}`} className="flex flex-col gap-2">
              <h3 id={`col-${status}`} className="flex items-center justify-between text-caption font-medium tracking-wide text-ink-muted uppercase">
                {STORE_ORDER_STATUS_LABELS[status]}
                <span className="tabular-nums">{column.length}</span>
              </h3>
              {column.length === 0 ? (
                <p className="rounded-md border border-dashed border-line p-2 text-caption text-ink-muted">Nothing here.</p>
              ) : (
                column.map((order) => (
                  <OrderCard key={order.id} order={order} now={now} onAdvance={(next) => setStatus.mutate({ id: order.id, status: next })} />
                ))
              )}
            </section>
          );
        })}
      </div>

      <ul className="flex flex-col gap-2 lg:hidden">
        {rows.map((order) => (
          <li key={order.id}>
            <OrderCard order={order} now={now} onAdvance={(next) => setStatus.mutate({ id: order.id, status: next })} />
          </li>
        ))}
      </ul>
    </div>
  );
}

const NEXT_STATUS: Partial<Record<StoreOrderStatus, { label: string; next: StoreOrderStatus }>> = {
  awaiting: { label: "Confirm", next: "confirmed" },
  confirmed: { label: "Start preparing", next: "preparing" },
  preparing: { label: "Ready", next: "ready" },
  ready: { label: "Mark delivered", next: "delivered" },
};

function OrderCard({ order, now, onAdvance }: { order: SellerOrder; now: number | null; onAdvance: (next: StoreOrderStatus) => void }) {
  const countdown = order.status === "awaiting" ? countdownLabel(order.confirm_by, now) : null;
  const action = NEXT_STATUS[order.status];
  return (
    <Card className="flex flex-col gap-1.5 p-3">
      <div className="flex items-start justify-between gap-2">
        <Link href={`/store/orders/${order.id}`} className="min-w-0 text-body-sm font-semibold text-ink hover:underline">
          {order.reference}
        </Link>
        <Badge tone={order.status === "awaiting" ? "warning" : order.status === "delivered" ? "success" : "neutral"} size="sm">
          {STORE_ORDER_STATUS_LABELS[order.status]}
        </Badge>
      </div>
      <p className="text-caption text-ink-muted">
        {order.customer_name} · {order.area} · {order.fulfilment}
      </p>
      <p className="text-caption text-ink-muted">
        {order.lines.reduce((sum, line) => sum + line.quantity, 0)} items · {formatKobo(order.total_kobo)}
      </p>
      {countdown ? (
        <p className={cn("flex items-center gap-1 text-caption", countdown === "expired" ? "text-danger" : "text-warning-ink")}>
          <Clock aria-hidden="true" className="size-3" />
          {countdown === "expired" ? "Confirmation window passed" : `Confirm in ${countdown}`}
        </p>
      ) : null}
      {action ? (
        <Button size="sm" variant={order.status === "awaiting" ? "primary" : "outline"} fullWidth onClick={() => onAdvance(action.next)}>
          {action.label}
        </Button>
      ) : null}
    </Card>
  );
}

export function DealsPanel() {
  const deals = useStoreDeals();
  const products = useStoreProducts();
  const save = useSaveStoreDeal();
  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState("Weekend deal");
  const [percent, setPercent] = useState(15);
  const [productId, setProductId] = useState("pr-1");

  if (deals.isPending || products.isPending) return <ListSkeleton />;
  if (deals.isError) return <ErrorState title="Deals did not load" onRetry={() => void deals.refetch()} isRetrying={deals.isFetching} />;

  const product = (products.data ?? []).find((row) => row.id === productId);

  return (
    <div className="flex flex-col gap-3">
      <PanelHeader
        title="Deals"
        description="A time limit is what makes a deal honest. When it ends, the price goes back."
        action={
          <Button size="sm" onClick={() => setOpen(true)}>
            <Plus aria-hidden="true" className="size-4" />
            New deal
          </Button>
        }
      />

      <ul className="flex flex-col gap-2">
        {(deals.data ?? []).map((deal) => (
          <li key={deal.id} className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-line bg-surface p-3">
            <div>
              <p className="flex items-center gap-2 text-body-sm font-semibold text-ink">
                {deal.title}
                <Badge tone={deal.status === "live" ? "lime" : deal.status === "scheduled" ? "neutral" : "warning"} size="sm">
                  {deal.status}
                </Badge>
              </p>
              <p className="text-caption text-ink-muted">
                {deal.discount_percent}% off · ends {new Date(deal.ends_at).toLocaleDateString("en-NG", { day: "numeric", month: "short", hour: "2-digit" })} · {deal.redemptions} redeemed
              </p>
            </div>
            <span className="text-body-sm font-semibold text-orange-600">-{deal.discount_percent}%</span>
          </li>
        ))}
      </ul>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent size="md">
          <DialogHeader>
            <DialogTitle>Create a deal</DialogTitle>
            <DialogDescription>This is exactly the card customers see on Home.</DialogDescription>
          </DialogHeader>
          <DialogBody className="flex flex-col gap-3">
            <Input label="Title" value={title} onChange={(event) => setTitle(event.target.value)} />
            <div className="grid grid-cols-2 gap-2">
              <Input label="Discount (%)" type="number" min={1} max={80} value={String(percent)} onChange={(event) => setPercent(Number(event.target.value))} />
              <Select
                label="Product"
                value={productId}
                onValueChange={setProductId}
                options={(products.data ?? []).map((row) => ({ value: row.id, label: row.name }))}
              />
            </div>

            <div className="rounded-lg border border-line p-3">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <p className="text-caption text-orange-600">{title}</p>
                  <p className="text-body-sm font-semibold text-ink">{product?.name ?? "Product"}</p>
                  <p className="text-caption text-ink-muted">Zainab Fabrics · Marian</p>
                </div>
                <div className="text-right">
                  <p className="text-body-sm font-semibold text-ink">
                    {formatKobo(Math.round(((product?.price_kobo ?? 0) * (100 - percent)) / 100))}
                  </p>
                  <p className="text-caption text-ink-muted line-through">{formatKobo(product?.price_kobo ?? 0)}</p>
                </div>
              </div>
            </div>
          </DialogBody>
          <DialogFooter>
            <Button variant="ghost" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button
              onClick={() => {
                const now = Date.now();
                save.mutate(
                  {
                    id: `sd-${now}`,
                    title,
                    discount_percent: percent,
                    product_ids: [productId],
                    starts_at: new Date(now).toISOString(),
                    ends_at: new Date(now + 3 * 86_400_000).toISOString(),
                    status: "live",
                    redemptions: 0,
                  },
                  {
                    onSuccess: () => {
                      setOpen(false);
                      toast.success("Deal is live");
                    },
                  },
                );
              }}
              isLoading={save.isPending}
            >
              Start deal
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

export function StoreProfilePanel() {
  const query = useStoreProfile();
  const save = useSaveStoreProfile();
  const [draft, setDraft] = useState<StoreProfile | null>(null);

  if (query.isPending) return <Skeleton className="h-72 w-full rounded-lg" />;
  if (query.isError) return <ErrorState title="Store profile did not load" onRetry={() => void query.refetch()} isRetrying={query.isFetching} />;

  const state = draft ?? query.data;
  if (!state) return null;

  return (
    <div className="flex flex-col gap-4">
      <PanelHeader
        title="Store profile"
        description={`${state.follower_count} followers · ${state.followers_7d} new this week`}
      />

      <div className="grid gap-4 lg:grid-cols-2">
        <Card className="flex flex-col gap-3 p-4">
          <Input label="Store name" value={state.name} onChange={(event) => setDraft({ ...state, name: event.target.value })} />
          <Input label="Tagline" value={state.tagline} onChange={(event) => setDraft({ ...state, tagline: event.target.value })} hint="One line, shown under the name." />
          <Textarea label="About" rows={4} value={state.description} onChange={(event) => setDraft({ ...state, description: event.target.value })} />
          <div className="grid grid-cols-2 gap-2">
            <Input label="Phone" inputMode="tel" value={state.phone} onChange={(event) => setDraft({ ...state, phone: event.target.value })} />
            <Input label="WhatsApp" inputMode="tel" value={state.whatsapp} onChange={(event) => setDraft({ ...state, whatsapp: event.target.value })} />
          </div>
          <Input label="Area" value={state.area} onChange={(event) => setDraft({ ...state, area: event.target.value })} />
          <div className="flex gap-2">
            <Button disabled={!draft} isLoading={save.isPending} onClick={() => draft && save.mutate(draft, { onSuccess: () => { setDraft(null); toast.success("Store saved"); } })}>
              Save store
            </Button>
            {draft ? (
              <Button variant="ghost" onClick={() => setDraft(null)}>
                Discard
              </Button>
            ) : null}
          </div>
        </Card>

        <Card className="flex flex-col gap-2 p-4">
          <p className="text-caption font-medium tracking-wide text-ink-muted uppercase">Live preview</p>
          <div className="overflow-hidden rounded-lg border border-line">
            {state.cover ? <img src={state.cover} alt="" className="h-28 w-full object-cover" /> : null}
            <div className="flex items-start gap-3 p-3">
              {state.logo ? <img src={state.logo} alt="" className="size-12 rounded-full border border-line object-cover" /> : <Store aria-hidden="true" className="size-10 text-ink-muted" />}
              <div className="min-w-0">
                <p className="flex items-center gap-1 text-body font-semibold text-ink">
                  {state.name}
                  {state.verified ? <Badge tone="success" size="sm">Verified</Badge> : null}
                </p>
                <p className="text-caption text-ink-muted">{state.tagline}</p>
                <p className="text-caption text-ink-muted">{state.area} · {state.follower_count} followers</p>
              </div>
            </div>
            <p className="border-t border-line p-3 text-body-sm text-ink-muted">{state.description}</p>
          </div>
          <InfoNote>Opening hours and photos are edited on your public page; this preview shows what customers see first.</InfoNote>
        </Card>
      </div>
    </div>
  );
}

function ListSkeleton() {
  return (
    <div className="flex flex-col gap-2">
      {Array.from({ length: 3 }).map((_, index) => (
        <Skeleton key={index} className="h-20 w-full rounded-lg" />
      ))}
    </div>
  );
}

export { Chip, formatNaira, ImagePlus, SellerProduct };

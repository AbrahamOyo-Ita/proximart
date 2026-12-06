"use client";

import {
  Badge,
  Button,
  Card,
  ErrorState,
  Input,
  Select,
  Skeleton,
  Textarea,
  cn,
  toast,
} from "@proximart/ui";
import { ArrowLeft, ImagePlus, Sparkles, Star, Trash2 } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useId, useState } from "react";
import {
  STORE_ORDER_STATUS_LABELS,
  blankProduct,
  type ProductVariant,
  type SellerOrder,
  type SellerProduct,
  type StoreOrderStatus,
} from "@proximart/shared";
import { useSaveProduct, useStoreOrder, useStoreProduct, useSetOrderStatus } from "@/features/store-tools/queries";
import { formatKobo } from "@/components/detail/price-lines";
import { compressPhotos } from "@/lib/photo";
import { AiSoon } from "./pro-panels";

export function ProductEditor({ id }: { id: string }) {
  const isNew = id === "new";
  const generatedId = useId();
  const query = useStoreProduct(isNew ? "" : id);
  const productId = isNew ? `pr-${generatedId.replace(/[^a-z0-9]/gi, "")}` : id;
  const [draft, setDraft] = useState<SellerProduct | null>(null);
  const [busy, setBusy] = useState(false);
  const save = useSaveProduct();
  const router = useRouter();

  if (!isNew && query.isPending) return <Skeleton className="h-80 w-full rounded-lg" />;
  if (!isNew && query.isError)
    return <ErrorState title="That product could not be opened" onRetry={() => void query.refetch()} isRetrying={query.isFetching} />;

  const state = draft ?? (isNew ? blankProduct(productId, "") : query.data);
  if (!state) return <ErrorState title="That product no longer exists" description="It may have been deleted." />;

  const patch = (change: Partial<SellerProduct>) => setDraft({ ...state, ...change });
  const errors = {
    name: state.name.trim().length < 3 ? "Give the product a name of at least 3 characters." : null,
    price: state.price_kobo <= 0 ? "A price is required — free items belong in a giveaway, not a shop." : null,
    stock: state.stock < 0 ? "Stock cannot be negative." : null,
  };
  const valid = !errors.name && !errors.price && !errors.stock;

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-4 px-4 py-4 sm:px-6">
      <div>
        <Link href="/store?tab=products" className="inline-flex items-center gap-1 text-body-sm text-brand hover:underline">
          <ArrowLeft aria-hidden="true" className="size-4" />
          Products
        </Link>
        <h1 className="text-h2 font-semibold text-ink">{isNew ? "New product" : state.name || "Untitled draft"}</h1>
        <p className="text-body-sm text-ink-muted">
          Sold by Zainab Fabrics · {state.status === "active" ? "live in the shop" : "not visible to customers"}
        </p>
      </div>

      <Card className="flex flex-col gap-3 p-4">
        <h2 className="text-body font-semibold text-ink">Photos</h2>
        <div className="flex flex-wrap gap-2">
          {state.images.map((image, index) => (
            <div key={`${image.slice(-12)}-${index}`} className="relative">
              <img src={image} alt="" className="size-24 rounded-md border border-line object-cover" />
              {index === 0 ? (
                <span className="absolute top-1 left-1 rounded-sm bg-ink/80 px-1 text-[10px] text-white">Cover</span>
              ) : (
                <button
                  type="button"
                  aria-label="Make cover photo"
                  onClick={() => patch({ images: [image, ...state.images.filter((row) => row !== image)] })}
                  className="absolute top-1 left-1 flex size-6 items-center justify-center rounded-full bg-surface/90 text-ink"
                >
                  <Star aria-hidden="true" className="size-3" />
                </button>
              )}
              <button
                type="button"
                aria-label="Remove photo"
                onClick={() => patch({ images: state.images.filter((row) => row !== image) })}
                className="absolute -top-1 -right-1 flex size-6 items-center justify-center rounded-full bg-ink text-white"
              >
                <Trash2 aria-hidden="true" className="size-3" />
              </button>
            </div>
          ))}
          <label className="flex size-24 cursor-pointer flex-col items-center justify-center gap-1 rounded-md border border-dashed border-line-strong text-caption text-ink-muted hover:bg-surface-muted">
            <ImagePlus aria-hidden="true" className="size-5" />
            {busy ? "Working…" : "Add photos"}
            <input
              type="file"
              accept="image/*"
              multiple
              className="sr-only"
              onChange={async (event) => {
                const files = Array.from(event.target.files ?? []);
                if (files.length === 0) return;
                setBusy(true);
                try {
                  const encoded = await compressPhotos(files, 1_200);
                  patch({ images: [...state.images, ...encoded] });
                } catch {
                  toast.error("Those photos could not be read", { description: "Try a smaller one." });
                } finally {
                  setBusy(false);
                }
              }}
            />
          </label>
        </div>
        <p className="text-caption text-ink-muted">Up to 6 photos. The first is the cover; tap the star to swap.</p>
      </Card>

      <Card className="flex flex-col gap-3 p-4">
        <Input label="Name" value={state.name} onChange={(event) => patch({ name: event.target.value })} error={state.name ? (errors.name ?? undefined) : undefined} />
        <Textarea label="Description" rows={4} value={state.description} onChange={(event) => patch({ description: event.target.value })} hint="What it is, what it is made of, and what it fits." />
        <AiSoon />
        <div className="grid gap-2 sm:grid-cols-2">
          <Input label="Price (₦)" type="number" min={0} value={String(state.price_kobo / 100)} onChange={(event) => patch({ price_kobo: Math.round(Number(event.target.value) * 100) })} error={errors.price ?? undefined} />
          <Input label="Was (₦, optional)" type="number" min={0} value={state.compare_at_kobo ? String(state.compare_at_kobo / 100) : ""} onChange={(event) => patch({ compare_at_kobo: event.target.value ? Math.round(Number(event.target.value) * 100) : null })} />
          <Input label="Stock" type="number" min={0} value={String(state.stock)} onChange={(event) => patch({ stock: Math.max(0, Number(event.target.value)) })} />
          <Input label="Low-stock alert at" type="number" min={0} value={String(state.low_stock_at)} onChange={(event) => patch({ low_stock_at: Math.max(0, Number(event.target.value)) })} />
          <Input label="SKU" value={state.sku} onChange={(event) => patch({ sku: event.target.value })} />
          <Select
            label="Status"
            value={state.status}
            onValueChange={(value) => patch({ status: value as SellerProduct["status"] })}
            options={[
              { value: "draft", label: "Draft" },
              { value: "active", label: "Active" },
              { value: "paused", label: "Paused" },
            ]}
          />
        </div>
      </Card>

      <Card className="flex flex-col gap-3 p-4">
        <div className="flex items-center justify-between">
          <h2 className="text-body font-semibold text-ink">Variants</h2>
          <Button
            size="sm"
            variant="ghost"
            onClick={() =>
              patch({
                variants: [
                  ...state.variants,
                  { id: `v-${state.variants.length + 1}-${Date.now().toString(36)}`, size: "M", colour: "black", stock: 1, price_kobo: null },
                ],
              })
            }
          >
            Add variant
          </Button>
        </div>
        {state.variants.length === 0 ? (
          <p className="text-caption text-ink-muted">No variants — the stock above is the whole product.</p>
        ) : (
          <ul className="flex flex-col gap-2">
            {state.variants.map((variant) => (
              <li key={variant.id} className="grid grid-cols-[1fr_1fr_5rem_auto] items-end gap-2">
                <Input
                  aria-label="Size"
                  value={variant.size ?? ""}
                  onChange={(event) => patch({ variants: state.variants.map((row) => (row.id === variant.id ? { ...row, size: event.target.value } : row)) })}
                />
                <Input
                  aria-label="Colour"
                  value={variant.colour ?? ""}
                  onChange={(event) => patch({ variants: state.variants.map((row) => (row.id === variant.id ? { ...row, colour: event.target.value } : row)) })}
              />
                <Input
                  aria-label="Stock for this variant"
                  type="number"
                  min={0}
                  value={String(variant.stock)}
                  onChange={(event) =>
                    patch({
                      variants: state.variants.map((row) =>
                        row.id === variant.id ? ({ ...row, stock: Math.max(0, Number(event.target.value)) } as ProductVariant) : row,
                      ),
                    })
                  }
                />
                <button
                  type="button"
                  aria-label="Remove variant"
                  onClick={() => patch({ variants: state.variants.filter((row) => row.id !== variant.id) })}
                  className="flex size-11 items-center justify-center rounded-sm text-danger hover:bg-danger/10"
                >
                  <Trash2 aria-hidden="true" className="size-4" />
                </button>
              </li>
            ))}
          </ul>
        )}
      </Card>

      <div className="flex flex-wrap items-center gap-2">
        <Button
          disabled={!valid}
          isLoading={save.isPending}
          onClick={() =>
            save.mutate(
              { ...state, updated_at: new Date().toISOString() },
              {
                onSuccess: () => {
                  toast.success(isNew ? "Product created" : "Product saved");
                  router.push("/store?tab=products");
                },
                onError: () => toast.error("That did not save", { description: "Your edits are still here. Try again." }),
              },
            )
          }
        >
          {isNew ? "Create product" : "Save product"}
        </Button>
        <Button variant="ghost" onClick={() => router.push("/store?tab=products")}>
          Cancel
        </Button>
      </div>
      {!valid ? (
        <ul className="flex flex-col gap-0.5 text-caption text-danger">
          {Object.values(errors).filter(Boolean).map((message) => (
            <li key={message}>{message}</li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}

const STEPS: StoreOrderStatus[] = ["awaiting", "confirmed", "preparing", "ready", "delivered"];

export function StoreOrderDetail({ id }: { id: string }) {
  const query = useStoreOrder(id);
  const setStatus = useSetOrderStatus();

  if (query.isPending) return <Skeleton className="h-72 w-full rounded-lg" />;
  if (query.isError || !query.data)
    return <ErrorState title="That order could not be opened" onRetry={() => void query.refetch()} isRetrying={query.isFetching} />;

  const order: SellerOrder = query.data;
  const current = STEPS.indexOf(order.status);

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-4 px-4 py-4 sm:px-6">
      <div>
        <Link href="/store?tab=orders" className="inline-flex items-center gap-1 text-body-sm text-brand hover:underline">
          <ArrowLeft aria-hidden="true" className="size-4" />
          Orders
        </Link>
        <div className="flex flex-wrap items-center gap-2">
          <h1 className="text-h2 font-semibold text-ink">{order.reference}</h1>
          <Badge tone={order.status === "delivered" ? "success" : order.status === "awaiting" ? "warning" : "brand"}>
            {STORE_ORDER_STATUS_LABELS[order.status]}
          </Badge>
        </div>
        <p className="text-body-sm text-ink-muted">
          {order.customer_name} · {order.customer_phone} · {order.area}
        </p>
      </div>

      <Card className="flex flex-col gap-2 p-4">
        <h2 className="text-body font-semibold text-ink">Items</h2>
        <ul className="flex flex-col gap-1">
          {order.lines.map((line) => (
            <li key={line.product_id} className="flex justify-between text-body-sm">
              <span className="text-ink">
                {line.quantity} × {line.name}
              </span>
              <span className="tabular-nums text-ink">{formatKobo(line.quantity * line.unit_price_kobo)}</span>
            </li>
          ))}
        </ul>
        <div className="flex justify-between border-t border-line pt-1 text-body-sm">
          <span className="text-ink-muted">{order.fulfilment === "delivery" ? "Delivery" : "Pickup"}</span>
          <span className="tabular-nums">{formatKobo(order.delivery_fee_kobo)}</span>
        </div>
        <div className="flex justify-between text-body font-semibold">
          <span>Total</span>
          <span className="tabular-nums">{formatKobo(order.total_kobo)}</span>
        </div>
        {order.note ? <p className="rounded-md bg-surface-muted p-2 text-body-sm text-ink-muted">“{order.note}”</p> : null}
      </Card>

      <Card className="flex flex-col gap-2 p-4">
        <h2 className="text-body font-semibold text-ink">Progress</h2>
        <ol className="flex flex-col gap-1.5">
          {STEPS.map((status, index) => (
            <li key={status} className="flex items-center gap-2 text-body-sm">
              <span className={cn("size-2 rounded-full", index <= current ? "bg-brand" : "bg-line")} aria-hidden="true" />
              <span className={index <= current ? "text-ink" : "text-ink-muted"}>{STORE_ORDER_STATUS_LABELS[status]}</span>
            </li>
          ))}
        </ol>
      </Card>

      <div className="flex flex-wrap gap-2">
        {order.status === "awaiting" ? (
          <Button isLoading={setStatus.isPending} onClick={() => setStatus.mutate({ id: order.id, status: "confirmed" }, { onSuccess: () => toast.success("Order confirmed", { description: "The customer can see it now." }) })}>
            Confirm order
          </Button>
        ) : null}
        {order.status === "confirmed" ? (
          <Button variant="outline" onClick={() => setStatus.mutate({ id: order.id, status: "preparing" })}>
            Start preparing
          </Button>
        ) : null}
        {order.status === "preparing" ? (
          <Button variant="outline" onClick={() => setStatus.mutate({ id: order.id, status: "ready" })}>
            Ready
          </Button>
        ) : null}
        {order.status === "ready" ? (
          <Button variant="outline" onClick={() => setStatus.mutate({ id: order.id, status: "delivered" })}>
            Mark delivered
          </Button>
        ) : null}
        {order.status === "awaiting" ? (
          <Button variant="ghost" onClick={() => setStatus.mutate({ id: order.id, status: "cancelled" }, { onSuccess: () => toast.info("Order cancelled", { description: "The customer is refunded in full." }) })}>
            Cancel order
          </Button>
        ) : null}
      </div>

      <p className="flex items-start gap-2 text-caption text-ink-muted">
        <Sparkles aria-hidden="true" className="mt-0.5 size-3.5 shrink-0" />
        Confirm within 24 hours of the order. After that it cancels itself and the customer is refunded — that
        rule exists so nobody waits on a shop that is closed.
      </p>
    </div>
  );
}

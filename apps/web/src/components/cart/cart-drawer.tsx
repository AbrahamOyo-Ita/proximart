"use client";

import {
  Button,
  Divider,
  EmptyState,
  ErrorState,
  PriceTag,
  SegmentedControl,
  Sheet,
  SheetContent,
  Skeleton,
  Stepper,
  VerificationList,
  toast,
  cn,
} from "@proximart/ui";
import { ShoppingBag, Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import type { CartItem, Store } from "@proximart/shared";
import {
  useAddToCart,
  useCart,
  useRemoveCartItem,
  useUpdateCartQuantity,
} from "@/features/cart/queries";
import { useStores } from "@/features/catalog/queries";
import { useUiStore } from "@/stores/ui-store";
import { useRequireAuth } from "@/hooks/use-require-auth";
import { groupCartByStore } from "@/lib/cart-items";
import { formatNaira } from "@/lib/money";

type Fulfilment = "delivery" | "pickup";

/** Fallback fee when a store's own fee is not available yet. */
const DEFAULT_DELIVERY_KOBO = 80_000;

/**
 * Cart. A bottom sheet on phones, a right-hand panel from `sm` up — the same
 * component, because a cart is a cart.
 *
 * Paid-for truth: quantity, removal and totals all go through the cart
 * repository; delivery is priced per store from the store record; checkout is
 * gated behind sign-in and, once signed in, says plainly that payments are not
 * enabled in this build.
 */
/**
 * The drawer is a right-hand panel on laptops and a bottom sheet on phones.
 * The side is resolved once, when the drawer mounts — it is client-only and
 * short-lived, so a resize during the same open can wait for the next open.
 */
function useDrawerSide(): "right" | "bottom" {
  const [side] = useState<"right" | "bottom">(() =>
    typeof window !== "undefined" && window.matchMedia("(min-width: 640px)").matches
      ? "right"
      : "bottom",
  );
  return side;
}

export function CartDrawer() {
  const side = useDrawerSide();
  const open = useUiStore((state) => state.cartOpen);
  const setOpen = useUiStore((state) => state.setCartOpen);

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetContent
        side={side}
        title="Your cart"
        description="Delivery or pickup, per store."
        className="sm:mx-auto sm:max-w-[520px] sm:rounded-t-xl"
      >
        <CartBody />
      </SheetContent>
    </Sheet>
  );
}

/**
 * The body is a separate component so its queries only mount when the sheet is
 * actually open — Radix portals the content lazily, and the stores lookup (used
 * for per-store delivery fees) is not worth running on first paint.
 */
function CartBody() {
  const router = useRouter();
  const setOpen = useUiStore((state) => state.setCartOpen);
  const citySlug = useUiStore((state) => state.citySlug);
  const cart = useCart();
  const stores = useStores({ city_slug: citySlug, limit: 48, cursor: null, sort: "recommended" });
  const removeItem = useRemoveCartItem();
  const addToCart = useAddToCart();
  const updateQuantity = useUpdateCartQuantity();
  const requireAuth = useRequireAuth();

  const [fulfilment, setFulfilment] = useState<Record<string, Fulfilment>>({});

  const storeById = useMemo(() => {
    const map = new Map<string, Store>();
    for (const store of stores.data?.items ?? []) map.set(store.id, store);
    return map;
  }, [stores.data]);

  const groups = useMemo(() => groupCartByStore(cart.data ?? []), [cart.data]);

  const feeFor = (storeId: string | null, mode: Fulfilment, subtotal: number) => {
    if (mode === "pickup" || !storeId) return 0;
    const store = storeById.get(storeId);
    if (!store) return subtotal > 0 ? DEFAULT_DELIVERY_KOBO : 0;
    return store.delivery_fee_kobo;
  };

  const totals = groups.reduce(
    (acc, group) => {
      const mode = fulfilment[group.storeId ?? "private-seller"] ?? "delivery";
      acc.subtotal += group.subtotalKobo;
      acc.delivery += feeFor(group.storeId, mode, group.subtotalKobo);
      return acc;
    },
    { subtotal: 0, delivery: 0 },
  );

  const remove = (item: CartItem) => {
    removeItem.mutate(item.id, {
      onSuccess: () => {
        toast(`Removed from cart`, {
          description: item.name,
          action: {
            label: "Undo",
            onClick: () => {
              const { id: _id, ...rest } = item;
              void _id;
              addToCart.mutate(rest, {
                onError: () =>
                  toast.error("Could not put that back", {
                    description: "The item may have sold out.",
                  }),
              });
            },
          },
        });
      },
      onError: () => toast.error("Could not remove that item"),
    });
  };

  const checkout = () => {
    requireAuth(
      { type: "checkout", target: "your cart", next: "/sign-in" },
      () => {
        // Signed in: the honest state of this build.
        toast("Checkout is not enabled in this preview", {
          description:
            "Payments arrive with the Proximart Pay backend. Your cart is saved on this device.",
        });
      },
    );
  };

  return (
    <div className="flex flex-col gap-4 pb-6">
          {cart.isPending ? (
            <div className="flex flex-col gap-3" aria-busy="true" aria-label="Loading cart">
              {Array.from({ length: 2 }).map((_, index) => (
                <div key={index} className="flex gap-3 rounded-lg border border-line p-3">
                  <Skeleton className="size-16 rounded-md" />
                  <div className="flex flex-1 flex-col gap-2">
                    <Skeleton className="h-4 w-2/3" />
                    <Skeleton className="h-3 w-1/3" />
                  </div>
                </div>
              ))}
            </div>
          ) : cart.isError ? (
            <ErrorState
              size="sm"
              title="Your cart did not load"
              description="Nothing was lost — it is stored on this device."
              onRetry={() => void cart.refetch()}
              isRetrying={cart.isFetching}
            />
          ) : groups.length === 0 ? (
            <EmptyState
              illustration="empty-cart"
              title="Your cart is empty"
              body="Fresh finds are waiting in the marketplace."
              action={
                <Button
                  onClick={() => {
                    setOpen(false);
                    router.push("/?tab=marketplace");
                  }}
                >
                  Browse the marketplace
                </Button>
              }
            />
          ) : (
            <>
              <ul className="flex flex-col gap-4">
                {groups.map((group) => {
                  const key = group.storeId ?? "private-seller";
                  const mode = fulfilment[key] ?? "delivery";
                  const store = group.storeId ? storeById.get(group.storeId) : undefined;

                  return (
                    <li
                      key={key}
                      className="overflow-hidden rounded-lg border border-line bg-surface"
                    >
                      <div className="flex flex-col gap-2 border-b border-line bg-surface-muted/60 px-3 py-2.5">
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex min-w-0 flex-col">
                            <div className="flex items-center gap-1.5">
                              <StoreIcon />
                              <span className="truncate text-body-sm font-semibold text-ink">
                                {group.storeName}
                              </span>
                              {store ? <VerificationList levels={store.verification} max={2} /> : null}
                            </div>
                            <span className="text-caption text-ink-muted">
                              Subtotal{" "}
                              <span className="tabular text-ink">
                                {formatNaira(group.subtotalKobo)}
                              </span>
                            </span>
                          </div>
                          {group.storeId ? (
                            <div className="w-[168px] shrink-0">
                              <SegmentedControl
                                label={`Fulfilment for ${group.storeName}`}
                                size="sm"
                                fullWidth
                                value={mode}
                                onValueChange={(next) =>
                                  setFulfilment((current) => ({ ...current, [key]: next }))
                                }
                                options={[
                                  { value: "delivery", label: "Delivery" },
                                  { value: "pickup", label: "Pickup" },
                                ]}
                              />
                            </div>
                          ) : (
                            <span className="text-caption text-ink-muted">Pickup only</span>
                          )}
                        </div>
                      </div>

                      <ul className="flex flex-col divide-y divide-line">
                        {group.items.map((item) => (
                          <li key={item.id} className="flex gap-3 p-3">
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img
                              src={item.image_url}
                              alt=""
                              width={64}
                              height={64}
                              loading="lazy"
                              decoding="async"
                              className="size-16 shrink-0 rounded-md border border-line bg-surface-muted object-cover"
                            />
                            <div className="flex min-w-0 flex-1 flex-col gap-1">
                              <div className="flex items-start justify-between gap-2">
                                <p className="line-clamp-2 text-body-sm font-medium text-ink">
                                  {item.name}
                                </p>
                                <button
                                  type="button"
                                  onClick={() => remove(item)}
                                  aria-label={`Remove ${item.name} from cart`}
                                  className="flex size-11 shrink-0 items-center justify-center rounded-full text-ink-muted hover:bg-surface-muted hover:text-danger focus-visible:focus-ring focus-visible:outline-none"
                                >
                                  <Trash2 aria-hidden="true" className="size-4" strokeWidth={1.75} />
                                </button>
                              </div>
                              <div className="mt-auto flex flex-wrap items-center justify-between gap-2">
                                <Stepper
                                  label={`Quantity for ${item.name}`}
                                  value={item.quantity}
                                  min={1}
                                  max={item.max_quantity}
                                  onChange={(quantity) => {
                                    updateQuantity.mutate({ id: item.id, quantity });
                                  }}
                                />
                                <PriceTag
                                  priceKobo={item.unit_price_kobo * item.quantity}
                                  size="md"
                                />
                              </div>
                            </div>
                          </li>
                        ))}
                      </ul>
                    </li>
                  );
                })}
              </ul>

              <Divider />

              <dl className="flex flex-col gap-1.5 text-body-sm">
                <div className="flex items-center justify-between">
                  <dt className="text-ink-muted">Subtotal</dt>
                  <dd className="tabular text-ink">{formatNaira(totals.subtotal)}</dd>
                </div>
                <div className="flex items-center justify-between">
                  <dt className="text-ink-muted">Delivery</dt>
                  <dd className="tabular text-ink">
                    {totals.delivery === 0 ? "Free" : formatNaira(totals.delivery)}
                  </dd>
                </div>
                <div className="flex items-center justify-between border-t border-line pt-2">
                  <dt className="font-semibold text-ink">Total</dt>
                  <dd className="tabular text-title font-semibold text-ink">
                    {formatNaira(totals.subtotal + totals.delivery)}
                  </dd>
                </div>
              </dl>

              <div className="flex flex-col gap-2">
                <Button size="lg" fullWidth onClick={checkout}>
                  Checkout · {formatNaira(totals.subtotal + totals.delivery)}
                </Button>
                <Button variant="ghost" size="md" fullWidth onClick={() => setOpen(false)}>
                  Keep shopping
                </Button>
              </div>
            </>
          )}
    </div>
  );
}

function StoreIcon() {
  return (
    <span
      aria-hidden="true"
      className={cn("flex size-5 items-center justify-center rounded-full bg-brand text-white")}
    >
      <ShoppingBag className="size-3" strokeWidth={1.75} />
    </span>
  );
}

"use client";

import {
  Badge,
  Button,
  Card,
  Chip,
  Divider,
  IntegrityScore,
  RatingStars,
  VerificationBadge,
  cn,
} from "@proximart/ui";
import { AlertTriangle, MessageCircle, Minus, Plus, ShieldCheck, Store, Truck } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { CONDITION_GRADE_LABELS } from "@proximart/shared";
import type { ItemDetail } from "@/features/detail/data.server";
import { useCartActions } from "@/components/cart/use-cart-actions";
import { buildDemoHref } from "@/lib/routes";
import { Gallery } from "./gallery";
import { formatKobo } from "./price-lines";
import { ReviewSection } from "./review-section";
import { useDetailActions } from "./use-detail-actions";

const SAFE_SPOTS = [
  "Meet inside a bank or a busy filling station forecourt",
  "Bring someone with you, and tell them where you are going",
  "Check the item works before any money moves",
  "Pay via Proximart where the item has a protected listing",
];

/**
 * A product or a used item. The two differ in exactly one important way: a used
 * item must say what is wrong with it, in the seller's own words, above the
 * fold. "Known faults" is not a disclosure section — it is the point.
 */
export function ItemView({ data }: { data: ItemDetail }) {
  const isUsed = data.kind === "used";
  const item = isUsed ? data.used! : data.product!;
  const name = isUsed ? data.used!.title : data.product!.name;
  const images = isUsed ? data.used!.images : data.product!.images;
  const priceKobo = isUsed ? data.used!.price_kobo : data.product!.price_kobo;
  const description = isUsed ? data.used!.description : data.product!.description;
  const slug = isUsed ? data.used!.slug : data.product!.slug;
  const category = isUsed ? data.used!.category : data.product!.category;
  const negotiable = isUsed ? data.used!.negotiable : false;
  const stock = isUsed ? 1 : data.product!.stock;
  const store = data.store;

  const [quantity, setQuantity] = useState(1);
  const actions = useDetailActions({ kind: "item", id: item.id, name, href: `/item/${slug}` });
  const cart = useCartActions();

  const deliveryFeeKobo = store?.delivery_fee_kobo ?? 150_000;
  const compareAt = !isUsed ? data.product!.compare_at_price_kobo : null;

  const addToCart = () => {
    if (!data.product) {
      actions.makeOffer();
      return;
    }
    cart.addProduct(data.product, quantity);
  };

  return (
    <div className="mx-auto w-full max-w-6xl px-4 pb-24 sm:px-6 lg:pb-10">
      <nav aria-label="Breadcrumb" className="mb-4 flex flex-wrap gap-1 text-caption text-ink-muted">
        <Link href="/" className="hover:underline">
          Home
        </Link>
        <span aria-hidden="true">/</span>
        <Link href={`/search?type=${isUsed ? "used" : "products"}`} className="hover:underline">
          {isUsed ? "Used items" : "Marketplace"}
        </Link>
        <span aria-hidden="true">/</span>
        <span className="text-ink">{name}</span>
      </nav>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)] lg:items-start">
        <Gallery images={images} title={name} priority />

        <div className="flex flex-col gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              {isUsed ? (
                <Badge tone="warning" size="sm">
                  {CONDITION_GRADE_LABELS[data.used!.condition_grade]}
                </Badge>
              ) : (
                <Badge tone="brand" size="sm">
                  New
                </Badge>
              )}
              {negotiable ? (
                <Badge tone="lime" size="sm">
                  Negotiable
                </Badge>
              ) : null}
              {stock === 0 ? (
                <Badge tone="danger" size="sm">
                  Out of stock
                </Badge>
              ) : null}
            </div>
            <h1 className="mt-2 text-h1 font-semibold text-balance text-ink">{name}</h1>
            <p className="mt-1 text-body-sm text-ink-muted">{category.replace(/_/g, " ")}</p>
          </div>

          <div className="flex flex-wrap items-baseline gap-2">
            <span className="text-h1 font-semibold tabular-nums text-ink">{formatKobo(priceKobo)}</span>
            {compareAt && compareAt > priceKobo ? (
              <span className="text-body text-ink-muted line-through">{formatKobo(compareAt)}</span>
            ) : null}
          </div>

          {isUsed && data.used!.known_faults && data.used!.known_faults.length > 0 ? (
            <Card className="border-warning/40 bg-warning-soft p-4">
              <p className="flex items-center gap-2 text-body font-semibold text-ink">
                <AlertTriangle aria-hidden="true" className="size-4 text-warning-ink" />
                Known faults
              </p>
              <ul className="mt-2 flex list-disc flex-col gap-1 pl-5 text-body-sm text-ink">
                {data.used!.known_faults.map((fault) => (
                  <li key={fault}>{fault}</li>
                ))}
              </ul>
            </Card>
          ) : null}

          <section aria-labelledby="description-heading">
            <h2 id="description-heading" className="text-h3 font-semibold text-ink">
              Description
            </h2>
            <p className="mt-1 max-w-prose text-body text-pretty text-ink">{description}</p>
          </section>

          <Card className="flex flex-col gap-3 p-4">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <span className="flex size-11 items-center justify-center rounded-full bg-teal-50 text-brand">
                  <Store aria-hidden="true" className="size-5" />
                </span>
                <div>
                  <p className="text-body font-semibold text-ink">
                    {isUsed ? data.used!.seller_name : data.product!.store_name}
                  </p>
                  <p className="text-caption text-ink-muted">
                    {isUsed ? "Individual seller" : "Verified shop"}
                  </p>
                </div>
              </div>
              {isUsed ? (
                <RatingStars value={4.6} showValue={false} size="sm" />
              ) : (
                <IntegrityScore score={store?.integrity_score ?? 78} size="sm" />
              )}
            </div>
            <div className="flex flex-wrap gap-1.5">
              {(isUsed ? data.used!.verification : (store?.verification ?? [])).map((level) => (
                <VerificationBadge key={level} level={level} showLabel />
              ))}
              {isUsed && data.used!.verification.length === 0 ? (
                <Badge tone="neutral" size="sm">
                  Phone verified only
                </Badge>
              ) : null}
            </div>
            {store ? (
              <Link
                href={buildDemoHref("stores", store.slug)}
                className="text-body-sm font-semibold text-orange-600 hover:underline"
              >
                Visit {store.name}
              </Link>
            ) : null}
          </Card>

          <dl className="grid gap-2 rounded-md border border-line bg-surface p-3 sm:grid-cols-2">
            <div>
              <dt className="text-caption text-ink-muted">Delivery</dt>
              <dd className="text-body-sm font-medium text-ink">
                {formatKobo(deliveryFeeKobo)} within {store?.delivery_radius_km ?? 8} km
              </dd>
            </div>
            <div>
              <dt className="text-caption text-ink-muted">Pickup</dt>
              <dd className="text-body-sm font-medium text-ink">
                Free · {store ? store.name : "agree a public place"}
              </dd>
            </div>
          </dl>

          {stock > 0 ? (
            <div className="flex items-center gap-3">
              <span className="text-body-sm text-ink-muted">Quantity</span>
              <div className="flex items-center gap-1 rounded-md border border-line-strong">
                <Button
                  variant="ghost"
                  size="sm"
                  aria-label="Decrease quantity"
                  onClick={() => setQuantity((value) => Math.max(1, value - 1))}
                >
                  <Minus aria-hidden="true" className="size-4" />
                </Button>
                <span className="w-8 text-center text-body font-semibold tabular-nums">{quantity}</span>
                <Button
                  variant="ghost"
                  size="sm"
                  aria-label="Increase quantity"
                  onClick={() => setQuantity((value) => Math.min(isUsed ? 1 : stock, value + 1))}
                >
                  <Plus aria-hidden="true" className="size-4" />
                </Button>
              </div>
              {!isUsed ? (
                <span className="text-caption text-ink-muted">{stock} in stock</span>
              ) : null}
            </div>
          ) : null}

          <div className="flex flex-col gap-2">
            <Button onClick={addToCart} disabled={stock === 0} isLoading={cart.isAdding}>
              {isUsed ? "Make an offer" : "Add to cart"}
            </Button>
            {!isUsed ? (
              <Button
                variant="secondary"
                onClick={() => {
                  addToCart();
                  actions.buyNow();
                }}
                disabled={stock === 0}
              >
                Buy now
              </Button>
            ) : null}
            <div className="flex gap-2">
              <Button variant="outline" className="flex-1" onClick={actions.chat}>
                <MessageCircle aria-hidden="true" className="size-4" />
                Chat
              </Button>
              <Button variant="ghost" className="flex-1" onClick={actions.toggleSave}>
                {actions.saved ? "Saved" : "Save"}
              </Button>
            </div>
          </div>

          <section aria-labelledby="safe-heading" className="rounded-md border border-line bg-teal-50/50 p-3">
            <h2 id="safe-heading" className="flex items-center gap-2 text-body-sm font-semibold text-brand">
              <ShieldCheck aria-hidden="true" className="size-4" />
              Meet and inspect
            </h2>
            <ul className="mt-1 flex list-disc flex-col gap-0.5 pl-5 text-caption text-ink">
              {SAFE_SPOTS.map((spot) => (
                <li key={spot}>{spot}</li>
              ))}
            </ul>
          </section>

          <p className="flex items-center gap-1.5 text-caption text-ink-muted">
            <Truck aria-hidden="true" className="size-3.5" />
            {formatKobo(deliveryFeeKobo)} delivery is mock data; the real fee is quoted by the store at
            checkout.
          </p>
        </div>
      </div>

      <Divider className="my-8" />

      <div className="grid gap-8 lg:grid-cols-2">
        <ReviewSection
          reviews={data.reviews}
          rating={isUsed ? 4.6 : data.product!.rating}
          reviewCount={isUsed ? data.reviews.length : data.product!.review_count}
          heading={isUsed ? "What buyers say" : "Reviews of this product"}
          showBars={false}
        />

        <section aria-labelledby="more-heading" className="flex flex-col gap-3">
          <h2 id="more-heading" className="text-h2 font-semibold text-ink">
            {isUsed ? "More from this seller" : "More from this store"}
          </h2>
          <ul className="flex flex-col gap-2">
            {data.sellerItems.map((entry) => (
              <li key={entry.id}>
                <Link
                  href={`/item/${entry.slug}`}
                  className={cn(
                    "flex items-center gap-3 rounded-md border border-line bg-surface p-2",
                    "hover:bg-surface-muted focus-visible:focus-ring",
                  )}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={entry.images[0]?.url}
                    alt=""
                    className="size-14 rounded-sm object-cover"
                    loading="lazy"
                  />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-body-sm font-semibold text-ink">
                      {"title" in entry ? entry.title : entry.name}
                    </span>
                    <span className="block text-caption text-ink-muted">
                      {formatKobo(entry.price_kobo)}
                    </span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      </div>

      <section aria-labelledby="similar-heading" className="mt-8 flex flex-col gap-3">
        <h2 id="similar-heading" className="text-h2 font-semibold text-ink">
          Similar items
        </h2>
        <ul className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
          {data.similar.slice(0, 4).map((entry) => (
            <li key={entry.id}>
              <Link
                href={`/item/${entry.slug}`}
                className="flex items-center gap-3 rounded-md border border-line bg-surface p-2 hover:bg-surface-muted focus-visible:focus-ring"
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={entry.images[0]?.url} alt="" className="size-12 rounded-sm object-cover" />
                <span className="min-w-0">
                  <span className="block truncate text-body-sm font-semibold text-ink">
                    {"title" in entry ? entry.title : entry.name}
                  </span>
                  <span className="block text-caption text-ink-muted">{formatKobo(entry.price_kobo)}</span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <footer className="mt-8 flex flex-wrap items-center gap-3 border-t border-line pt-4">
        <Button variant="ghost" size="sm" onClick={actions.report}>
          Report this listing
        </Button>
        <Chip selected={false}>Listing ID {item.id.slice(0, 8)}</Chip>
      </footer>
    </div>
  );
}

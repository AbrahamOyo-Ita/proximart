"use client";

import {
  Badge,
  Button,
  Card,
  Chip,
  IntegrityScore,
  Input,
  ProductCard,
  RatingStars,
  VerificationBadge,
  cn,
} from "@proximart/ui";
import { Bike, Clock, PackageCheck, Search, Truck } from "lucide-react";
import Link from "next/link";
import { useMemo, useState } from "react";
import { STORE_CATEGORY_LABELS } from "@proximart/shared";
import type { StoreDetail } from "@/features/detail/data.server";
import { buildDemoHref } from "@/lib/routes";
import { formatKobo } from "./price-lines";
import { ReviewSection } from "./review-section";
import { useDetailActions } from "./use-detail-actions";

/** A store: the shopfront, its deals, and its whole shelf in one place. */
export function StoreView({ data }: { data: StoreDetail }) {
  const { store, products, deals, reviews, area } = data;
  const [term, setTerm] = useState("");
  const [category, setCategory] = useState<string | null>(null);
  const actions = useDetailActions({
    kind: "store",
    id: store.id,
    name: store.name,
    href: `/s/${store.slug}`,
  });

  const chips = useMemo(() => {
    const unique = new Map<string, string>();
    for (const product of products) unique.set(product.category, STORE_CATEGORY_LABELS[product.category]);
    return [...unique.entries()];
  }, [products]);

  const visible = products.filter((product) => {
    if (category && product.category !== category) return false;
    if (!term.trim()) return true;
    const needle = term.trim().toLowerCase();
    return (
      product.name.toLowerCase().includes(needle) ||
      product.description.toLowerCase().includes(needle)
    );
  });

  return (
    <div className="mx-auto w-full max-w-6xl px-4 pb-10 sm:px-6">
      <div className="relative aspect-[21/9] w-full overflow-hidden rounded-b-lg bg-surface-muted">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={store.cover_url} alt="" className="size-full object-cover" />
      </div>

      <div className="relative -mt-8 flex flex-wrap items-end gap-4 px-2">
        <span className="size-20 overflow-hidden rounded-lg border-4 border-surface bg-surface shadow-sm">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={store.logo_url} alt="" className="size-full object-cover" />
        </span>
        <div className="min-w-0 flex-1">
          <h1 className="text-h1 font-semibold text-balance text-ink">{store.name}</h1>
          <p className="text-body text-ink-muted">{store.tagline}</p>
        </div>
        <div className="flex gap-2">
          {store.verification.map((level) => (
            <VerificationBadge key={level} level={level} showLabel size="md" />
          ))}
        </div>
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 text-body-sm text-ink-muted">
        <RatingStars value={store.rating} count={store.review_count} />
        <IntegrityScore score={store.integrity_score} size="sm" />
        <span>{store.product_count} products</span>
        <span>{area?.name ?? "Calabar"}</span>
        <span className="inline-flex items-center gap-1">
          <Clock aria-hidden="true" className="size-3.5" />
          {store.opens_at} – {store.closes_at}
        </span>
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-2">
        <Button
          variant={actions.saved ? "secondary" : "outline"}
          size="sm"
          onClick={actions.toggleSave}
        >
          {actions.saved ? "Following" : "Follow"}
        </Button>
        <Button variant="ghost" size="sm" onClick={actions.chat}>
          Message the store
        </Button>
        <div className="ml-auto flex flex-wrap gap-1.5">
          <Chip selected={false}>
            <Truck aria-hidden="true" className="mr-1 size-3.5" />
            {formatKobo(store.delivery_fee_kobo)} delivery
          </Chip>
          <Chip selected={false}>
            <Bike aria-hidden="true" className="mr-1 size-3.5" />
            {store.delivery_radius_km} km radius
          </Chip>
          <Chip selected={false}>
            <PackageCheck aria-hidden="true" className="mr-1 size-3.5" />
            Pickup free
          </Chip>
        </div>
      </div>

      {deals.length > 0 ? (
        <section aria-labelledby="deals-heading" className="mt-6 flex flex-col gap-2">
          <h2 id="deals-heading" className="text-h2 font-semibold text-ink">
            Deals at this store
          </h2>
          <ul className="flex gap-2 overflow-x-auto pb-1">
            {deals.map((deal) => (
              <li key={deal.id} className="min-w-64 shrink-0">
                <Card className="flex h-full flex-col gap-1 p-3">
                  <Badge tone="lime" size="sm">
                    {deal.badge_label}
                  </Badge>
                  <p className="text-body font-semibold text-ink">{deal.title}</p>
                  <p className="text-caption text-ink-muted">{deal.subtitle}</p>
                  {deal.minimum_spend_kobo ? (
                    <p className="mt-auto text-caption text-ink-muted">
                      From {formatKobo(deal.minimum_spend_kobo)} spend
                    </p>
                  ) : null}
                </Card>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      <section aria-labelledby="shelf-heading" className="mt-6 flex flex-col gap-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 id="shelf-heading" className="text-h2 font-semibold text-ink">
            In this store
          </h2>
          <div className="w-full sm:w-64">
            <Input
              type="search"
              aria-label="Search this store"
              leadingIcon={<Search aria-hidden="true" />}
              placeholder="Search this store"
              value={term}
              onChange={(event) => setTerm(event.target.value)}
            />
          </div>
        </div>

        {chips.length > 1 ? (
          <div className="flex flex-wrap gap-1.5">
            <Chip selected={category === null} onClick={() => setCategory(null)}>
              All
            </Chip>
            {chips.map(([value, label]) => (
              <Chip key={value} selected={category === value} onClick={() => setCategory(value)}>
                {label}
              </Chip>
            ))}
          </div>
        ) : null}

        {visible.length === 0 ? (
          <p className="rounded-md border border-line bg-surface-muted px-3 py-6 text-center text-body-sm text-ink-muted">
            Nothing in this store matches “{term}”. Try fewer words or clear the category.
          </p>
        ) : (
          <ul className={cn("grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4")}>
            {visible.map((product) => (
              <li key={product.id} className="min-w-0">
                <ProductCard product={product} href={buildDemoHref("products", product.slug)} />
              </li>
            ))}
          </ul>
        )}
      </section>

      <div className="mt-8">
        <ReviewSection
          reviews={reviews}
          rating={store.rating}
          reviewCount={store.review_count}
          heading="What customers say about the store"
          showBars={false}
        />
      </div>

      <footer className="mt-8 flex flex-wrap items-center gap-3 border-t border-line pt-4">
        <Button variant="ghost" size="sm" onClick={actions.report}>
          Report this store
        </Button>
        <Link href="/search?type=products" className="text-body-sm font-semibold text-orange-600 hover:underline">
          Browse more shops
        </Link>
      </footer>
    </div>
  );
}

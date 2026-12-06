"use client";

import {
  CONDITION_GRADE_LABELS,
  PLACE_CATEGORY_LABELS,
  PROFESSIONAL_CATEGORY_LABELS,
  RENTAL_CATEGORY_LABELS,
  SPACE_TYPE_LABELS,
  STORE_CATEGORY_LABELS,
  formatNaira,
  type Place,
  type Product,
  type Professional,
  type RentalItem,
  type Space,
  type Store,
  type UsedItem,
} from "@proximart/shared";
import { Heart, Home, ImageOff, MapPin, Package, Users } from "lucide-react";
import { useState, type ReactNode } from "react";
import { cn } from "../lib/cn";
import { Avatar } from "./avatar";
import { Badge, DemoBadge } from "./badge";
import { IntegrityScore } from "./integrity-score";
import { PriceTag } from "./price-tag";
import { RatingStars } from "./rating-stars";
import { VerificationList } from "./verification-badge";
import { useLinkRenderer } from "./link-provider";

/* -------------------------------------------------------------------------- */
/* Shared media                                                               */
/* -------------------------------------------------------------------------- */

function Media({
  src,
  alt,
  ratio,
  className,
  children,
}: {
  src: string | null | undefined;
  alt: string;
  ratio: string;
  className?: string;
  children?: ReactNode;
}) {
  const [failed, setFailed] = useState(false);
  const show = Boolean(src) && !failed;

  return (
    <div className={cn("relative overflow-hidden bg-surface-muted", ratio, className)}>
      {show ? (
        <img
          src={src ?? ""}
          alt={alt}
          loading="lazy"
          decoding="async"
          onError={() => setFailed(true)}
          className="size-full object-cover transition-transform duration-[var(--duration-slow)] ease-out group-hover:scale-[1.03] motion-reduce:transform-none"
        />
      ) : (
        <div
          role="img"
          aria-label={`${alt} — image unavailable`}
          className="flex size-full flex-col items-center justify-center gap-1 bg-beige text-ink-muted"
        >
          <ImageOff aria-hidden="true" className="size-6" strokeWidth={1.5} />
          <span className="text-caption">No photo yet</span>
        </div>
      )}
      {children}
    </div>
  );
}

function DemoFlag({ show }: { show?: boolean }) {
  if (!show) return null;
  return (
    <span className="absolute top-2 left-2 z-10">
      <DemoBadge />
    </span>
  );
}

function CardShell({
  children,
  className,
  interactive = true,
}: {
  children: ReactNode;
  className?: string;
  interactive?: boolean;
}) {
  return (
    <article
      className={cn(
        "group relative flex flex-col",
        interactive &&
          "transition-[transform,box-shadow,border-color] duration-[var(--duration-base)] ease-out",
        className,
      )}
    >
      {children}
    </article>
  );
}

/** One link stretches across the card; anything else sits above it in z-order. */
const stretchedLink = "after:absolute after:inset-0 after:content-['']";

/* -------------------------------------------------------------------------- */
/* Professional                                                               */
/* -------------------------------------------------------------------------- */

export type ProfessionalCardProps = {
  professional: Professional;
  href: string;
  areaLabel?: string;
  cityLabel?: string;
  onFavorite?: (id: string) => void;
  isFavorite?: boolean;
  showDemoBadge?: boolean;
  /** Small overlay label, e.g. "New provider". Rendered above the media area. */
  badge?: ReactNode;
  className?: string;
};

export function ProfessionalCard({
  professional,
  href,
  areaLabel,
  cityLabel,
  onFavorite,
  isFavorite = false,
  showDemoBadge,
  badge,
  className,
}: ProfessionalCardProps) {
  const Link = useLinkRenderer();
  const place = [areaLabel, cityLabel].filter(Boolean).join(", ");

  return (
    <CardShell
      className={cn(
        "overflow-hidden rounded-lg border border-line bg-surface shadow-sm focus-within:shadow-md hover:-translate-y-0.5 hover:border-line-strong hover:shadow-md motion-reduce:transform-none",
        className,
      )}
    >
      <DemoFlag show={showDemoBadge && professional.is_demo} />
      {badge ? (
        <span className="absolute top-3 right-3 z-10">
          <Badge tone="lime" size="sm">
            {badge}
          </Badge>
        </span>
      ) : null}
      <div className="flex items-start gap-3 p-4">
        <Avatar
          name={professional.display_name}
          src={professional.avatar_url}
          size="lg"
          status={professional.is_available ? "online" : "offline"}
        />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <h3 className="truncate text-title leading-snug font-semibold text-ink">
              {Link({
                href,
                className: cn(
                  "rounded-sm hover:text-brand focus-visible:focus-ring focus-visible:outline-none",
                  stretchedLink,
                ),
                children: professional.display_name,
              })}
            </h3>
            <VerificationList levels={professional.verification} max={3} />
          </div>
          <p className="mt-0.5 text-body-sm text-ink-muted">
            {PROFESSIONAL_CATEGORY_LABELS[professional.category]}
            {professional.business_name ? ` · ${professional.business_name}` : ""}
          </p>
          <p className="mt-1 line-clamp-2 text-body-sm text-ink">{professional.headline}</p>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2 border-t border-line px-4 py-2.5">
        <RatingStars value={professional.rating} count={professional.review_count} size="sm" />
        <span className="inline-flex items-center gap-1 text-caption text-ink-muted">
          <MapPin aria-hidden="true" className="size-3.5" strokeWidth={1.75} />
          {place || "Calabar"}
        </span>
      </div>

      <div className="flex items-center justify-between gap-3 border-t border-line px-4 py-2.5">
        <div className="flex items-center gap-2">
          <IntegrityScore score={professional.integrity_score} size="sm" compact />
          <span className="text-caption text-ink-muted">
            {professional.jobs_completed} jobs done
          </span>
        </div>
        <div className="flex items-center gap-2">
          <PriceTag
            priceKobo={professional.starting_price_kobo}
            from
            unit={
              professional.price_unit === "fixed" || professional.price_unit === "job"
                ? undefined
                : professional.price_unit
            }
            size="md"
          />
          {onFavorite ? (
            <button
              type="button"
              aria-label={isFavorite ? "Remove from saved" : "Save professional"}
              aria-pressed={isFavorite}
              onClick={() => onFavorite(professional.id)}
              className="relative z-10 flex size-11 items-center justify-center rounded-full text-ink-muted hover:bg-surface-muted hover:text-danger"
            >
              <Heart
                aria-hidden="true"
                className={cn("size-5", isFavorite && "fill-danger text-danger")}
                strokeWidth={1.75}
              />
            </button>
          ) : null}
        </div>
      </div>
    </CardShell>
  );
}

/* -------------------------------------------------------------------------- */
/* Product                                                                    */
/* -------------------------------------------------------------------------- */

export type ProductCardProps = {
  product: Product | UsedItem;
  href: string;
  onFavorite?: (id: string) => void;
  isFavorite?: boolean;
  showDemoBadge?: boolean;
  onAddToCart?: (id: string) => void;
  /** Used listings are negotiated, not added to a cart. */
  onMakeOffer?: (id: string) => void;
  /** Extra badge stacked under the condition badge, e.g. "New arrival". */
  mediaBadge?: ReactNode;
  className?: string;
};

export function ProductCard({
  product,
  href,
  onFavorite,
  isFavorite = false,
  showDemoBadge,
  onAddToCart,
  onMakeOffer,
  mediaBadge,
  className,
}: ProductCardProps) {
  const Link = useLinkRenderer();
  const isUsed = "item_kind" in product;
  const image = product.images[0];
  const price = product.price_kobo;
  // A used item has no store, no compare-at price and no stock counter; it is
  // always a single unit, so we normalise it once instead of branching in JSX.
  const compare = isUsed ? null : product.compare_at_price_kobo;
  const storeName = isUsed ? product.seller_name : product.store_name;
  const title = isUsed ? product.title : product.name;
  const stock = isUsed ? 1 : product.stock;
  const rating = isUsed ? 0 : product.rating;
  const reviewCount = isUsed ? 0 : product.review_count;
  const condition = isUsed ? null : product.condition;

  return (
    <CardShell
      className={cn(
        "overflow-hidden rounded-lg border border-line bg-surface shadow-sm focus-within:shadow-md hover:-translate-y-0.5 hover:border-line-strong hover:shadow-md motion-reduce:transform-none",
        className,
      )}
    >
      <Media src={image?.url} alt={image?.alt ?? title} ratio="aspect-square">
        <DemoFlag show={showDemoBadge && product.is_demo} />
        <div className="absolute top-2 left-2 flex flex-col items-start gap-1">
          {isUsed ? (
            <Badge tone="outline" size="sm">
              {CONDITION_GRADE_LABELS[product.condition_grade]}
            </Badge>
          ) : condition === "new" && compare && compare > price ? (
            <Badge tone="accent" size="sm">
              Deal
            </Badge>
          ) : null}
          {mediaBadge}
        </div>
        {onFavorite ? (
          <button
            type="button"
            aria-label={isFavorite ? "Remove from saved" : "Save item"}
            aria-pressed={isFavorite}
            onClick={() => onFavorite(product.id)}
            className="absolute top-1.5 right-1.5 z-10 flex size-11 items-center justify-center rounded-full bg-surface/90 text-ink-muted shadow-sm backdrop-blur-[2px] hover:text-danger"
          >
            <Heart
              aria-hidden="true"
              className={cn("size-5", isFavorite && "fill-danger text-danger")}
              strokeWidth={1.75}
            />
          </button>
        ) : null}
        {stock === 0 ? (
          <div className="absolute inset-0 flex items-center justify-center bg-surface/70">
            <Badge tone="neutral" size="md">
              Sold out
            </Badge>
          </div>
        ) : null}
      </Media>

      <div className="flex flex-1 flex-col gap-1 p-3">
        <span className="truncate text-caption text-ink-muted">{storeName}</span>
        <h3 className="line-clamp-2 text-body-sm leading-snug font-medium text-ink">
          {Link({
            href,
            className: cn(
              "rounded-sm hover:text-brand focus-visible:focus-ring focus-visible:outline-none",
              stretchedLink,
            ),
            children: title,
          })}
        </h3>
        <div className="mt-auto flex flex-col gap-1 pt-1">
          <PriceTag priceKobo={price} compareAtKobo={compare} showDiscount size="md" />
          <div className="flex items-center justify-between gap-2">
            <RatingStars value={rating} count={reviewCount} size="sm" showValue={false} />
            {isUsed && onMakeOffer ? (
              <button
                type="button"
                onClick={() => onMakeOffer(product.id)}
                className="relative z-10 flex h-9 items-center gap-1 rounded-sm px-2 text-caption font-medium text-brand hover:bg-teal-50"
              >
                Make an offer
              </button>
            ) : null}
            {!isUsed && onAddToCart && stock > 0 ? (
              <button
                type="button"
                onClick={() => onAddToCart(product.id)}
                className="relative z-10 flex h-9 items-center gap-1 rounded-sm px-2 text-caption font-medium text-brand hover:bg-teal-50"
              >
                Add to cart
              </button>
            ) : null}
          </div>
        </div>
      </div>
    </CardShell>
  );
}

/* -------------------------------------------------------------------------- */
/* Rental                                                                     */
/* -------------------------------------------------------------------------- */

export type RentalCardProps = {
  rental: RentalItem;
  href: string;
  areaLabel?: string;
  showDemoBadge?: boolean;
  className?: string;
};

export function RentalCard({ rental, href, areaLabel, showDemoBadge, className }: RentalCardProps) {
  const Link = useLinkRenderer();
  const image = rental.images[0];

  return (
    <CardShell
      className={cn(
        "overflow-hidden rounded-lg border border-line bg-surface shadow-sm focus-within:shadow-md hover:-translate-y-0.5 hover:border-line-strong hover:shadow-md motion-reduce:transform-none",
        className,
      )}
    >
      <Media src={image?.url} alt={image?.alt ?? rental.name} ratio="aspect-[4/3]">
        <DemoFlag show={showDemoBadge && rental.is_demo} />
        <span className="absolute bottom-2 left-2">
          <Badge tone="solid" size="sm">
            {RENTAL_CATEGORY_LABELS[rental.category]}
          </Badge>
        </span>
      </Media>
      <div className="flex flex-1 flex-col gap-1 p-3">
        <h3 className="line-clamp-2 text-body font-semibold text-ink">
          {Link({
            href,
            className: cn(
              "rounded-sm hover:text-brand focus-visible:focus-ring focus-visible:outline-none",
              stretchedLink,
            ),
            children: rental.name,
          })}
        </h3>
        <p className="text-caption text-ink-muted">
          {rental.owner_name}
          {areaLabel ? ` · ${areaLabel}` : ""}
        </p>
        <div className="mt-auto flex flex-wrap items-end justify-between gap-2 pt-1">
          <PriceTag priceKobo={rental.price_per_day_kobo} unit="day" size="lg" />
          <RatingStars
            value={rental.rating}
            count={rental.review_count}
            size="sm"
            showValue={false}
          />
        </div>
        <p className="text-caption text-ink-muted">
          Refundable deposit {formatNaira(rental.deposit_kobo)}
        </p>
      </div>
    </CardShell>
  );
}

/* -------------------------------------------------------------------------- */
/* Space                                                                      */
/* -------------------------------------------------------------------------- */

export type SpaceCardProps = {
  space: Space;
  href: string;
  areaLabel?: string;
  showDemoBadge?: boolean;
  /** e.g. "Free Sat 12 – Sun 13" — availability comes from the booking calendar. */
  availabilityLabel?: string;
  className?: string;
};

export function SpaceCard({
  space,
  href,
  areaLabel,
  showDemoBadge,
  availabilityLabel,
  className,
}: SpaceCardProps) {
  const Link = useLinkRenderer();
  const image = space.images[0];

  return (
    <CardShell
      className={cn(
        "overflow-hidden rounded-lg border border-line bg-surface shadow-sm focus-within:shadow-md hover:-translate-y-0.5 hover:border-line-strong hover:shadow-md motion-reduce:transform-none",
        className,
      )}
    >
      <Media src={image?.url} alt={image?.alt ?? space.name} ratio="aspect-[4/3]">
        <DemoFlag show={showDemoBadge && space.is_demo} />
        <div className="absolute bottom-2 left-2 flex gap-1">
          <Badge tone="solid" size="sm">
            {SPACE_TYPE_LABELS[space.type]}
          </Badge>
          {space.instant_book ? (
            <Badge tone="lime" size="sm">
              Instant book
            </Badge>
          ) : null}
        </div>
      </Media>
      <div className="flex flex-1 flex-col gap-1 p-3">
        <h3 className="line-clamp-2 text-body font-semibold text-ink">
          {Link({
            href,
            className: cn(
              "rounded-sm hover:text-brand focus-visible:focus-ring focus-visible:outline-none",
              stretchedLink,
            ),
            children: space.name,
          })}
        </h3>
        <p className="inline-flex items-center gap-1 text-caption text-ink-muted">
          <Users aria-hidden="true" className="size-3.5" strokeWidth={1.75} />
          Up to {space.capacity}
          {areaLabel ? ` · ${areaLabel}` : ""}
        </p>
        {availabilityLabel ? (
          <p className="text-caption font-medium text-success-ink">{availabilityLabel}</p>
        ) : null}
        <div className="mt-auto flex items-end justify-between gap-2 pt-1">
          <PriceTag priceKobo={space.price_kobo} unit={space.price_unit} size="lg" />
          <RatingStars
            value={space.rating}
            count={space.review_count}
            size="sm"
            showValue={false}
          />
        </div>
      </div>
    </CardShell>
  );
}

/* -------------------------------------------------------------------------- */
/* Place                                                                      */
/* -------------------------------------------------------------------------- */

export type PlaceCardProps = {
  place: Place;
  href?: string;
  showDemoBadge?: boolean;
  className?: string;
};

export function PlaceCard({ place, href, showDemoBadge, className }: PlaceCardProps) {
  const Link = useLinkRenderer();

  return (
    <CardShell
      className={cn(
        "overflow-hidden rounded-lg border border-line bg-surface shadow-sm focus-within:shadow-md hover:-translate-y-0.5 hover:border-line-strong hover:shadow-md motion-reduce:transform-none",
        className,
      )}
    >
      <Media src={place.image_url} alt={place.name} ratio="aspect-[16/9]">
        <DemoFlag show={showDemoBadge && place.is_demo} />
        <span className="absolute top-2 right-2">
          <Badge tone={place.is_open_now ? "lime" : "neutral"} size="sm" dot>
            {place.is_open_now ? "Open now" : "Closed"}
          </Badge>
        </span>
      </Media>
      <div className="flex flex-1 flex-col gap-1 p-3">
        <div className="flex items-start justify-between gap-2">
          <h3 className="line-clamp-1 text-body font-semibold text-ink">
            {href
              ? Link({
                  href,
                  className: cn(
                    "rounded-sm hover:text-brand focus-visible:focus-ring focus-visible:outline-none",
                    stretchedLink,
                  ),
                  children: place.name,
                })
              : place.name}
          </h3>
          <span
            className="text-caption text-ink-muted"
            aria-label={`Price level ${place.price_level} of 4`}
          >
            {"₦".repeat(place.price_level)}
          </span>
        </div>
        <p className="text-caption text-ink-muted">
          {PLACE_CATEGORY_LABELS[place.category]} · {place.address}
        </p>
        <div className="mt-auto flex items-center justify-between gap-2 pt-1">
          <RatingStars value={place.rating} count={place.review_count} size="sm" />
          {place.opens_at && place.closes_at ? (
            <span className="text-caption text-ink-muted">
              {place.opens_at}–{place.closes_at}
            </span>
          ) : null}
        </div>
      </div>
    </CardShell>
  );
}

/* -------------------------------------------------------------------------- */
/* Store                                                                      */
/* -------------------------------------------------------------------------- */

export type StoreCardProps = {
  store: Store;
  href: string;
  areaLabel?: string;
  showDemoBadge?: boolean;
  className?: string;
};

export function StoreCard({ store, href, areaLabel, showDemoBadge, className }: StoreCardProps) {
  const Link = useLinkRenderer();

  return (
    <CardShell
      className={cn(
        "overflow-hidden rounded-lg border border-line bg-surface shadow-sm focus-within:shadow-md hover:-translate-y-0.5 hover:border-line-strong hover:shadow-md motion-reduce:transform-none",
        className,
      )}
    >
      <Media src={store.cover_url} alt={`${store.name} storefront`} ratio="aspect-[16/9]">
        <DemoFlag show={showDemoBadge && store.is_demo} />
      </Media>
      <div className="flex flex-1 flex-col gap-2 p-3">
        <div className="flex items-start gap-2.5">
          <Avatar
            name={store.name}
            src={store.logo_url}
            size="md"
            className="-mt-8 ring-4 ring-surface"
          />
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1.5">
              <h3 className="truncate text-body font-semibold text-ink">
                {Link({
                  href,
                  className: cn(
                    "rounded-sm hover:text-brand focus-visible:focus-ring focus-visible:outline-none",
                    stretchedLink,
                  ),
                  children: store.name,
                })}
              </h3>
            </div>
            <p className="truncate text-caption text-ink-muted">
              {STORE_CATEGORY_LABELS[store.category]}
              {areaLabel ? ` · ${areaLabel}` : ""}
            </p>
          </div>
        </div>
        <p className="line-clamp-2 text-body-sm text-ink">{store.tagline}</p>
        <div className="mt-auto flex items-center justify-between gap-2 border-t border-line pt-2">
          <RatingStars value={store.rating} count={store.review_count} size="sm" />
          <span className="inline-flex items-center gap-1 text-caption text-ink-muted">
            <Package aria-hidden="true" className="size-3.5" strokeWidth={1.75} />
            {store.product_count} items
          </span>
        </div>
        <div className="flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1 text-caption text-ink-muted">
            <Home aria-hidden="true" className="size-3.5" strokeWidth={1.75} />
            {store.delivery_fee_kobo === 0 ? "Free delivery" : "Delivery available"}
          </span>
          <VerificationList levels={store.verification} max={2} />
        </div>
      </div>
    </CardShell>
  );
}

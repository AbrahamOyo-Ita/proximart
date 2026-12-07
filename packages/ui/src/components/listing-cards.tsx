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
import { ArrowUpRight, Heart, ImageOff, MapPin, Package, Star, Truck, Users } from "lucide-react";
import { useState, type ReactNode } from "react";
import { cn } from "../lib/cn";
import { initialsFrom } from "./avatar";
import { DemoBadge } from "./badge";
import { IntegrityScore } from "./integrity-score";
import { PriceTag } from "./price-tag";
import { VerificationList } from "./verification-badge";
import { useLinkRenderer } from "./link-provider";

/*
 * One card language for every listing:
 *
 *   a white card with an 8px inset, the picture in its own rounded frame,
 *   white pills on the picture for status, a title and a place line, a short
 *   row of facts, and the price against a quiet "View" pill at the bottom.
 *
 * The title link stretches over the whole card; real actions (save, add to
 * cart, make an offer) sit above it in z-order and stay separate buttons.
 */

/* -------------------------------------------------------------------------- */
/* Shared pieces                                                              */
/* -------------------------------------------------------------------------- */

const shellClass =
  "group relative flex h-full flex-col rounded-2xl bg-surface p-2 ring-1 ring-line transition-[box-shadow,transform] duration-[var(--duration-base)] ease-out hover:-translate-y-0.5 hover:shadow-lg focus-within:shadow-lg motion-reduce:transform-none";

/** One link stretches across the card; anything else sits above it in z-order. */
const stretchedLink = "after:absolute after:inset-0 after:rounded-2xl after:content-['']";

const titleLink =
  "rounded-sm text-ink transition-colors hover:text-brand focus-visible:focus-ring focus-visible:outline-none";

const pillClass =
  "inline-flex items-center gap-1.5 rounded-full bg-surface/95 px-2.5 py-1 text-caption font-medium text-ink shadow-sm backdrop-blur";

function Media({
  src,
  alt,
  ratio,
  position = "object-center",
  fallback,
  children,
}: {
  src: string | null | undefined;
  alt: string;
  ratio: string;
  position?: string;
  /** What to draw when there is no picture; defaults to a quiet "No photo yet". */
  fallback?: ReactNode;
  children?: ReactNode;
}) {
  const [failed, setFailed] = useState(false);
  const show = Boolean(src) && !failed;

  return (
    <div className={cn("relative overflow-hidden rounded-xl bg-surface-muted", ratio)}>
      {show ? (
        <img
          src={src ?? ""}
          alt={alt}
          loading="lazy"
          decoding="async"
          onError={() => setFailed(true)}
          className={cn(
            "size-full object-cover transition-transform duration-[var(--duration-slow)] ease-out group-hover:scale-[1.04] motion-reduce:transform-none",
            position,
          )}
        />
      ) : (
        (fallback ?? (
          <div
            role="img"
            aria-label={`${alt} — image unavailable`}
            className="flex size-full flex-col items-center justify-center gap-1 bg-beige text-ink-muted"
          >
            <ImageOff aria-hidden="true" className="size-6" strokeWidth={1.5} />
            <span className="text-caption">No photo yet</span>
          </div>
        ))
      )}
      {children}
    </div>
  );
}

function DemoFlag({ show }: { show?: boolean }) {
  if (!show) return null;
  return (
    <span className="absolute bottom-2 left-2 z-10">
      <DemoBadge />
    </span>
  );
}

function SaveButton({
  saved,
  label,
  onClick,
}: {
  saved: boolean;
  label: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      aria-label={saved ? "Remove from saved" : label}
      aria-pressed={saved}
      onClick={onClick}
      className="absolute top-1 right-1 z-10 flex size-11 items-center justify-center rounded-full focus-visible:focus-ring focus-visible:outline-none"
    >
      <span className="flex size-8 items-center justify-center rounded-full bg-surface/95 text-ink shadow-sm backdrop-blur transition-colors hover:text-danger">
        <Heart
          aria-hidden="true"
          className={cn("size-4", saved && "fill-danger text-danger")}
          strokeWidth={1.75}
        />
      </span>
    </button>
  );
}

function PlaceLine({ children }: { children: ReactNode }) {
  return (
    <p className="flex min-w-0 items-center gap-1 text-caption text-ink-muted">
      <MapPin aria-hidden="true" className="size-3.5 shrink-0" strokeWidth={1.75} />
      <span className="truncate">{children}</span>
    </p>
  );
}

/** A short row of facts separated by hairlines. */
function Facts({ items }: { items: ReactNode[] }) {
  return (
    <ul className="flex min-w-0 flex-wrap items-center gap-x-2.5 gap-y-1 text-caption text-ink-muted">
      {items.map((item, index) => (
        <li key={index} className="flex items-center gap-2.5">
          {index > 0 ? <span aria-hidden="true" className="h-3 w-px bg-line" /> : null}
          {item}
        </li>
      ))}
    </ul>
  );
}

function Rating({ value, count }: { value: number; count?: number }) {
  if (!count && value === 0) return <span>No reviews yet</span>;
  return (
    <span className="inline-flex items-center gap-1">
      <Star aria-hidden="true" className="size-3.5 fill-ink text-ink" strokeWidth={0} />
      <span className="font-medium text-ink tabular">{value.toFixed(1)}</span>
      {count !== undefined ? <span className="tabular">({count})</span> : null}
      <span className="sr-only">out of 5</span>
    </span>
  );
}

function Footer({
  children,
  cta,
  action,
}: {
  children: ReactNode;
  cta?: string;
  /** A real button (add to cart, make an offer) shown instead of the View pill. */
  action?: ReactNode;
}) {
  return (
    <div className="mt-auto flex items-center justify-between gap-3 border-t border-line pt-3">
      <div className="min-w-0">{children}</div>
      {action ?? (cta ? (
        <span
          aria-hidden="true"
          className="inline-flex h-9 shrink-0 items-center gap-1 rounded-full border border-line-strong/40 px-3 text-caption font-medium text-ink transition-colors group-hover:border-ink group-hover:bg-ink group-hover:text-surface"
        >
          {cta}
          <ArrowUpRight className="size-3.5" strokeWidth={2} />
        </span>
      ) : null)}
    </div>
  );
}

function CardAction({ onClick, children }: { onClick: () => void; children: ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="relative z-10 inline-flex h-9 shrink-0 items-center gap-1 rounded-full bg-ink px-3.5 text-caption font-medium text-surface transition-colors hover:bg-brand focus-visible:focus-ring focus-visible:outline-none"
    >
      {children}
    </button>
  );
}

const bodyClass = "flex flex-1 flex-col gap-2.5 px-2 pt-3 pb-1.5";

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
  /** Small status label on the picture, e.g. "New provider". */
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
  const unit =
    professional.price_unit === "fixed" || professional.price_unit === "job"
      ? undefined
      : professional.price_unit;

  return (
    <article className={cn(shellClass, className)}>
      <Media
        src={professional.avatar_url}
        alt=""
        ratio="aspect-[4/3]"
        position="object-[center_28%]"
        fallback={
          <div
            aria-hidden="true"
            className="flex size-full items-center justify-center bg-teal-50 text-h1 font-semibold text-brand"
          >
            {initialsFrom(professional.display_name)}
          </div>
        }
      >
        <div className="absolute top-2 left-2 flex flex-col items-start gap-1.5">
          {badge ? <span className={pillClass}>{badge}</span> : null}
        </div>
        {onFavorite ? (
          <SaveButton
            saved={isFavorite}
            label="Save professional"
            onClick={() => onFavorite(professional.id)}
          />
        ) : null}
        <span className={cn(pillClass, "absolute bottom-2 left-2")}>
          <span
            aria-hidden="true"
            className={cn(
              "size-1.5 rounded-full",
              professional.is_available ? "bg-lime-500" : "bg-line-strong",
            )}
          />
          {professional.is_available ? "Available this week" : "Booked this week"}
        </span>
        <DemoFlag show={showDemoBadge && professional.is_demo} />
      </Media>

      <div className={bodyClass}>
        <div className="flex flex-col gap-1">
          <div className="flex min-w-0 items-center gap-2">
            <h3 className="min-w-0 truncate text-title font-semibold">
              {Link({
                href,
                className: cn(titleLink, stretchedLink),
                children: professional.display_name,
              })}
            </h3>
            <VerificationList levels={professional.verification} max={3} className="shrink-0" />
          </div>
          <p className="truncate text-body-sm text-ink-muted">
            {PROFESSIONAL_CATEGORY_LABELS[professional.category]}
            {professional.business_name ? ` · ${professional.business_name}` : ""}
          </p>
        </div>

        <p className="line-clamp-2 text-body-sm text-pretty text-ink">{professional.headline}</p>

        <div className="flex items-center justify-between gap-3">
          <Facts
            items={[
              <Rating key="rating" value={professional.rating} count={professional.review_count} />,
              <span key="jobs" className="tabular">
                {professional.jobs_completed} jobs
              </span>,
            ]}
          />
          <IntegrityScore score={professional.integrity_score} size="sm" compact />
        </div>

        <PlaceLine>{place || "Calabar"}</PlaceLine>

        <Footer cta="View profile">
          <PriceTag priceKobo={professional.starting_price_kobo} from unit={unit} size="md" />
        </Footer>
      </div>
    </article>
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
  const sellerName = isUsed ? product.seller_name : product.store_name;
  const title = isUsed ? product.title : product.name;
  const stock = isUsed ? 1 : product.stock;
  const rating = isUsed ? 0 : product.rating;
  const reviewCount = isUsed ? 0 : product.review_count;
  const isDeal = !isUsed && product.condition === "new" && compare !== null && compare > price;

  return (
    <article className={cn(shellClass, className)}>
      <Media src={image?.url} alt={image?.alt ?? title} ratio="aspect-[4/3]">
        <div className="absolute top-2 left-2 flex flex-col items-start gap-1.5">
          {isUsed ? (
            <span className={pillClass}>{CONDITION_GRADE_LABELS[product.condition_grade]}</span>
          ) : isDeal ? (
            <span className={cn(pillClass, "bg-accent text-ink")}>Deal</span>
          ) : null}
          {mediaBadge}
        </div>
        {onFavorite ? (
          <SaveButton saved={isFavorite} label="Save item" onClick={() => onFavorite(product.id)} />
        ) : null}
        {stock === 0 ? (
          <div className="absolute inset-0 flex items-center justify-center bg-surface/70">
            <span className={pillClass}>Sold out</span>
          </div>
        ) : null}
        <DemoFlag show={showDemoBadge && product.is_demo} />
      </Media>

      <div className={bodyClass}>
        <div className="flex flex-col gap-1">
          <h3 className="line-clamp-2 text-body font-semibold">
            {Link({ href, className: cn(titleLink, stretchedLink), children: title })}
          </h3>
          <p className="truncate text-caption text-ink-muted">
            {isUsed ? `Sold by ${sellerName}` : sellerName}
          </p>
        </div>

        <Facts
          items={
            isUsed
              ? [
                  STORE_CATEGORY_LABELS[product.category],
                  product.negotiable ? "Negotiable" : "Fixed price",
                ]
              : [
                  <Rating key="rating" value={rating} count={reviewCount} />,
                  stock > 0 && stock <= 3 ? `Only ${stock} left` : "In stock",
                ]
          }
        />

        <Footer
          cta="View"
          action={
            isUsed && onMakeOffer ? (
              <CardAction onClick={() => onMakeOffer(product.id)}>Make an offer</CardAction>
            ) : !isUsed && onAddToCart && stock > 0 ? (
              <CardAction onClick={() => onAddToCart(product.id)}>Add to cart</CardAction>
            ) : undefined
          }
        >
          <PriceTag priceKobo={price} compareAtKobo={compare} showDiscount size="md" />
        </Footer>
      </div>
    </article>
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
    <article className={cn(shellClass, className)}>
      <Media src={image?.url} alt={image?.alt ?? rental.name} ratio="aspect-[4/3]">
        <span className={cn(pillClass, "absolute top-2 left-2")}>
          {RENTAL_CATEGORY_LABELS[rental.category]}
        </span>
        <DemoFlag show={showDemoBadge && rental.is_demo} />
      </Media>
      <div className={bodyClass}>
        <div className="flex flex-col gap-1">
          <h3 className="line-clamp-2 text-body font-semibold">
            {Link({ href, className: cn(titleLink, stretchedLink), children: rental.name })}
          </h3>
          <PlaceLine>
            {rental.owner_name}
            {areaLabel ? ` · ${areaLabel}` : ""}
          </PlaceLine>
        </div>
        <Facts
          items={[
            <Rating key="rating" value={rental.rating} count={rental.review_count} />,
            `${formatNaira(rental.deposit_kobo)} deposit`,
          ]}
        />
        <Footer cta="Rent">
          <PriceTag priceKobo={rental.price_per_day_kobo} unit="day" size="md" />
        </Footer>
      </div>
    </article>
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
    <article className={cn(shellClass, className)}>
      <Media src={image?.url} alt={image?.alt ?? space.name} ratio="aspect-[4/3]">
        <div className="absolute top-2 left-2 flex flex-wrap gap-1.5">
          <span className={pillClass}>{SPACE_TYPE_LABELS[space.type]}</span>
          {space.instant_book ? <span className={cn(pillClass, "bg-lime-100")}>Instant book</span> : null}
        </div>
        {availabilityLabel ? (
          <span className={cn(pillClass, "absolute bottom-2 left-2")}>
            <span aria-hidden="true" className="size-1.5 rounded-full bg-lime-500" />
            {availabilityLabel}
          </span>
        ) : null}
        <DemoFlag show={showDemoBadge && space.is_demo} />
      </Media>
      <div className={bodyClass}>
        <div className="flex flex-col gap-1">
          <h3 className="line-clamp-2 text-body font-semibold">
            {Link({ href, className: cn(titleLink, stretchedLink), children: space.name })}
          </h3>
          {areaLabel ? <PlaceLine>{areaLabel}</PlaceLine> : null}
        </div>
        <Facts
          items={[
            <span key="cap" className="inline-flex items-center gap-1">
              <Users aria-hidden="true" className="size-3.5" strokeWidth={1.75} />
              Up to {space.capacity}
            </span>,
            <Rating key="rating" value={space.rating} count={space.review_count} />,
          ]}
        />
        <Footer cta="See dates">
          <PriceTag priceKobo={space.price_kobo} unit={space.price_unit} size="md" />
        </Footer>
      </div>
    </article>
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
    <article className={cn(shellClass, className)}>
      <Media src={place.image_url} alt={place.name} ratio="aspect-[16/10]">
        <span className={cn(pillClass, "absolute top-2 left-2")}>
          <span
            aria-hidden="true"
            className={cn("size-1.5 rounded-full", place.is_open_now ? "bg-lime-500" : "bg-line-strong")}
          />
          {place.is_open_now ? "Open now" : "Closed"}
        </span>
        <DemoFlag show={showDemoBadge && place.is_demo} />
      </Media>
      <div className={bodyClass}>
        <div className="flex flex-col gap-1">
          <div className="flex items-start justify-between gap-2">
            <h3 className="line-clamp-1 text-body font-semibold">
              {href
                ? Link({ href, className: cn(titleLink, stretchedLink), children: place.name })
                : place.name}
            </h3>
            <span
              className="shrink-0 text-caption text-ink-muted"
              aria-label={`Price level ${place.price_level} of 4`}
            >
              {"₦".repeat(place.price_level)}
            </span>
          </div>
          <PlaceLine>{place.address}</PlaceLine>
        </div>
        <Facts
          items={[
            PLACE_CATEGORY_LABELS[place.category],
            <Rating key="rating" value={place.rating} count={place.review_count} />,
            ...(place.opens_at && place.closes_at ? [`${place.opens_at}–${place.closes_at}`] : []),
          ]}
        />
        {href ? <Footer cta="Directions & hours">{null}</Footer> : null}
      </div>
    </article>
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
    <article className={cn(shellClass, className)}>
      <Media src={store.cover_url} alt={`${store.name} storefront`} ratio="aspect-[16/10]">
        <span className={cn(pillClass, "absolute top-2 left-2")}>
          {STORE_CATEGORY_LABELS[store.category]}
        </span>
        <DemoFlag show={showDemoBadge && store.is_demo} />
      </Media>
      <div className={bodyClass}>
        <div className="flex flex-col gap-1">
          <div className="flex min-w-0 items-center gap-2">
            <h3 className="min-w-0 truncate text-body font-semibold">
              {Link({ href, className: cn(titleLink, stretchedLink), children: store.name })}
            </h3>
            <VerificationList levels={store.verification} max={2} className="shrink-0" />
          </div>
          {areaLabel ? <PlaceLine>{areaLabel}</PlaceLine> : null}
        </div>
        <p className="line-clamp-2 text-body-sm text-pretty text-ink">{store.tagline}</p>
        <Facts
          items={[
            <Rating key="rating" value={store.rating} count={store.review_count} />,
            <span key="items" className="inline-flex items-center gap-1">
              <Package aria-hidden="true" className="size-3.5" strokeWidth={1.75} />
              {store.product_count} items
            </span>,
          ]}
        />
        <Footer cta="Visit store">
          <span className="inline-flex items-center gap-1.5 text-body-sm font-medium text-ink">
            <Truck aria-hidden="true" className="size-4 text-brand" strokeWidth={1.75} />
            {store.delivery_fee_kobo === 0
              ? "Free delivery"
              : `Delivery ${formatNaira(store.delivery_fee_kobo)}`}
          </span>
        </Footer>
      </div>
    </article>
  );
}

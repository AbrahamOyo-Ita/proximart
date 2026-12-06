"use client";

import {
  Badge,
  PlaceCard,
  ProductCard,
  ProfessionalCard,
  RentalCard,
  SpaceCard,
  cn,
} from "@proximart/ui";
import type { Place, Product, Professional, RentalItem, Space, UsedItem } from "@proximart/shared";
import { buildDemoHref } from "@/lib/routes";
import { nextFreeWeekend } from "@/data";

/** 1 / 2 / 3 / 4 columns at 360 / 640 / 1024 / 1280. */
export const LISTING_GRID = "grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4";

type CardActions = {
  savedIds: string[];
  onFavorite: (id: string) => void;
  areaName: (areaId: string | undefined) => string | undefined;
};

export function ProfessionalGrid({
  items,
  actions,
  newProviderId,
  className,
}: {
  items: Professional[];
  actions: CardActions;
  newProviderId?: string;
  className?: string;
}) {
  return (
    <ul className={cn(LISTING_GRID, className)}>
      {items.map((professional) => (
        <li key={professional.id} className="min-w-0">
          <ProfessionalCard
            professional={professional}
            href={buildDemoHref("professionals", professional.slug)}
            areaLabel={actions.areaName(professional.area_id)}
            onFavorite={actions.onFavorite}
            isFavorite={actions.savedIds.includes(professional.id)}
            badge={
              professional.id === newProviderId ? (
                <Badge tone="lime" size="sm">
                  New provider
                </Badge>
              ) : undefined
            }
          />
        </li>
      ))}
    </ul>
  );
}

export function ProductGrid({
  items,
  actions,
  className,
}: {
  items: (Product | UsedItem)[];
  actions: CardActions & {
    onAddToCart: (product: Product) => void;
    onMakeOffer: (item: UsedItem) => void;
  };
  className?: string;
}) {
  return (
    <ul className={cn(LISTING_GRID, className)}>
      {items.map((item) => (
        <li key={item.id} className="min-w-0">
          {"item_kind" in item ? (
            <ProductCard
              product={item}
              href={buildDemoHref("used", item.slug)}
              onFavorite={actions.onFavorite}
              isFavorite={actions.savedIds.includes(item.id)}
              onMakeOffer={item.negotiable ? () => actions.onMakeOffer(item) : undefined}
            />
          ) : (
            <ProductCard
              product={item}
              href={buildDemoHref("products", item.slug)}
              onFavorite={actions.onFavorite}
              isFavorite={actions.savedIds.includes(item.id)}
              onAddToCart={() => actions.onAddToCart(item)}
            />
          )}
        </li>
      ))}
    </ul>
  );
}

export function RentalGrid({
  items,
  actions,
  className,
}: {
  items: RentalItem[];
  actions: CardActions;
  className?: string;
}) {
  return (
    <ul className={cn(LISTING_GRID, className)}>
      {items.map((rental) => (
        <li key={rental.id} className="min-w-0">
          <RentalCard
            rental={rental}
            href={buildDemoHref("rentals", rental.slug)}
            areaLabel={actions.areaName(rental.area_id)}
          />
        </li>
      ))}
    </ul>
  );
}

export function SpaceGrid({
  items,
  actions,
  className,
}: {
  items: Space[];
  actions: CardActions;
  className?: string;
}) {
  return (
    <ul className={cn(LISTING_GRID, className)}>
      {items.map((space) => (
        <li key={space.id} className="min-w-0">
          <SpaceCard
            space={space}
            href={buildDemoHref("spaces", space.slug)}
            areaLabel={actions.areaName(space.area_id)}
            availabilityLabel={nextFreeWeekend(space.id)}
          />
        </li>
      ))}
    </ul>
  );
}

export function PlaceGrid({
  items,
  className,
}: {
  items: Place[];
  className?: string;
}) {
  return (
    <ul className={cn(LISTING_GRID, className)}>
      {items.map((place) => (
        <li key={place.id} className="min-w-0">
          <PlaceCard place={place} href={buildDemoHref("places", place.slug)} />
        </li>
      ))}
    </ul>
  );
}

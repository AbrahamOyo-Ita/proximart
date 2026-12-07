"use client";

import {
  BILL_NETWORK_LABELS,
  CONDITION_GRADE_LABELS,
  PROFESSIONAL_CATEGORY_LABELS,
  RENTAL_CATEGORY_LABELS,
  SPACE_TYPE_LABELS,
  STORE_CATEGORY_LABELS,
  formatNaira,
  type CitySlug,
} from "@proximart/shared";
import { useMemo } from "react";
import { useProfessionals } from "@/features/professionals/queries";
import { useStores, useUsedItems } from "@/features/catalog/queries";
import { useRentals, useSpaces } from "@/features/listings/queries";
import { useBillProducts } from "@/features/pay/queries";
import { useAreaLookup } from "@/features/geo/queries";
import { buildDemoHref } from "@/lib/routes";
import type { SceneId } from "./landing-scenes";

/** One pin on the hero map, already shaped for the popover card. */
export type MapNode = {
  id: string;
  image: string | null;
  /** Initials for nodes without art (bill providers). */
  monogram: string;
  title: string;
  place: string;
  facts: string[];
  price: string;
  priceNote: string | null;
  badge: string | null;
  cta: string;
  href: string;
  requiresAccount: boolean;
};

export type SceneNodes = {
  nodes: MapNode[];
  total: number;
  status: "pending" | "error" | "success";
  retry: () => void;
};

const NODE_COUNT = 10;

/**
 * The ten pins for each scene, from the same feature hooks the rest of the
 * home page uses. All six load together so switching scenes is instant; the
 * mock answers in under a second and the real API will cache per city.
 */
export function useSceneNodes(citySlug: CitySlug): Record<SceneId, SceneNodes> {
  const base = { city_slug: citySlug, limit: NODE_COUNT, cursor: null };
  const professionals = useProfessionals({ ...base, sort: "rating" });
  const used = useUsedItems({ ...base, sort: "newest" });
  const rentals = useRentals({ ...base, sort: "recommended" });
  const spaces = useSpaces({ ...base, sort: "recommended" });
  const stores = useStores({ ...base, sort: "rating" });
  const bills = useBillProducts({});
  const { areaName } = useAreaLookup();
  const city = citySlug === "uyo" ? "Uyo" : "Calabar";

  return useMemo(() => {
    const place = (areaId: string | undefined) => {
      const area = areaName(areaId);
      return area ? `${area}, ${city}` : city;
    };
    const status = (query: { isPending: boolean; isError: boolean }) =>
      query.isError ? "error" : query.isPending ? "pending" : "success";

    return {
      professionals: {
        status: status(professionals),
        retry: () => void professionals.refetch(),
        total: professionals.data?.total ?? 0,
        nodes: (professionals.data?.items ?? []).map((item, index) => ({
          id: item.id,
          image: item.avatar_url || null,
          monogram: item.display_name.slice(0, 1),
          title: item.display_name,
          place: place(item.area_id),
          facts: [
            PROFESSIONAL_CATEGORY_LABELS[item.category],
            `★ ${item.rating.toFixed(1)}`,
            `${item.jobs_completed} jobs`,
          ],
          price: formatNaira(item.starting_price_kobo),
          priceNote: "starting",
          badge: index === 0 ? "Top rated" : item.is_available ? "Available" : null,
          cta: "View profile",
          href: buildDemoHref("professionals", item.slug),
          requiresAccount: false,
        })),
      },
      used: {
        status: status(used),
        retry: () => void used.refetch(),
        total: used.data?.total ?? 0,
        nodes: (used.data?.items ?? []).map((item) => ({
          id: item.id,
          image: item.images[0]?.url ?? null,
          monogram: item.title.slice(0, 1),
          title: item.title,
          place: place(item.area_id),
          facts: [
            CONDITION_GRADE_LABELS[item.condition_grade],
            STORE_CATEGORY_LABELS[item.category],
            item.negotiable ? "Negotiable" : "Fixed price",
          ],
          price: formatNaira(item.price_kobo),
          priceNote: null,
          badge: "Used",
          cta: "View item",
          href: buildDemoHref("used", item.slug),
          requiresAccount: false,
        })),
      },
      rentals: {
        status: status(rentals),
        retry: () => void rentals.refetch(),
        total: rentals.data?.total ?? 0,
        nodes: (rentals.data?.items ?? []).map((item) => ({
          id: item.id,
          image: item.images[0]?.url ?? null,
          monogram: item.name.slice(0, 1),
          title: item.name,
          place: place(item.area_id),
          facts: [
            RENTAL_CATEGORY_LABELS[item.category],
            `★ ${item.rating.toFixed(1)}`,
            `${formatNaira(item.deposit_kobo)} deposit`,
          ],
          price: formatNaira(item.price_per_day_kobo),
          priceNote: "per day",
          badge: null,
          cta: "Rent this",
          href: buildDemoHref("rentals", item.slug),
          requiresAccount: false,
        })),
      },
      spaces: {
        status: status(spaces),
        retry: () => void spaces.refetch(),
        total: spaces.data?.total ?? 0,
        nodes: (spaces.data?.items ?? []).map((item) => ({
          id: item.id,
          image: item.images[0]?.url ?? null,
          monogram: item.name.slice(0, 1),
          title: item.name,
          place: place(item.area_id),
          facts: [
            SPACE_TYPE_LABELS[item.type],
            `Up to ${item.capacity}`,
            `★ ${item.rating.toFixed(1)}`,
          ],
          price: formatNaira(item.price_kobo),
          priceNote: `per ${item.price_unit}`,
          badge: item.instant_book ? "Instant book" : null,
          cta: "See dates",
          href: buildDemoHref("spaces", item.slug),
          requiresAccount: false,
        })),
      },
      stores: {
        status: status(stores),
        retry: () => void stores.refetch(),
        total: stores.data?.total ?? 0,
        nodes: (stores.data?.items ?? []).map((item) => ({
          id: item.id,
          image: item.cover_url || null,
          monogram: item.name.slice(0, 1),
          title: item.name,
          place: place(item.area_id),
          facts: [
            STORE_CATEGORY_LABELS[item.category],
            `★ ${item.rating.toFixed(1)}`,
            `${item.product_count} items`,
          ],
          price: item.delivery_fee_kobo === 0 ? "Free" : formatNaira(item.delivery_fee_kobo),
          priceNote: "delivery",
          badge: null,
          cta: "Visit store",
          href: `/s/${item.slug}`,
          requiresAccount: false,
        })),
      },
      pay: {
        status: status(bills),
        retry: () => void bills.refetch(),
        total: bills.data?.length ?? 0,
        nodes: (bills.data ?? []).slice(0, NODE_COUNT).map((item) => ({
          id: item.id,
          image: null,
          monogram: (BILL_NETWORK_LABELS[item.provider] ?? item.provider_name).slice(0, 2).toUpperCase(),
          title: item.name,
          place: item.provider_name,
          facts: [
            item.category === "tv" ? "Cable TV" : item.category[0]!.toUpperCase() + item.category.slice(1),
            item.validity_days ? `${item.validity_days} days` : "Instant",
            item.discount_percent > 0 ? `${item.discount_percent}% off` : "No fee",
          ],
          price: item.amount_kobo === null ? "Any amount" : formatNaira(item.amount_kobo),
          priceNote: null,
          badge: item.discount_percent > 0 ? "Deal" : null,
          cta: "Buy now",
          href: `/pay?category=${item.category}&network=${item.provider}`,
          requiresAccount: true,
        })),
      },
    };
  }, [areaName, bills, city, professionals, rentals, spaces, stores, used]);
}

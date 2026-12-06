"use client";

import { useMemo } from "react";
import type { CitySlug } from "@proximart/shared";
import { useProfessionals } from "@/features/professionals/queries";
import { useProducts, useStores, useUsedItems } from "@/features/catalog/queries";
import { usePlaces, useRentals, useSpaces } from "@/features/listings/queries";

export type SuggestionKind = "professional" | "product" | "rental" | "space" | "place" | "store";

export type Suggestion = {
  id: string;
  kind: SuggestionKind;
  title: string;
  subtitle: string;
  imageUrl: string | null;
  href: string;
};

export type SuggestionGroup = {
  kind: SuggestionKind;
  label: string;
  items: Suggestion[];
};

/**
 * One query fans out to the six listing repositories, each capped at three
 * results. Queries are independent, so a single failing type only empties its
 * own group — the palette still works.
 */
export function useSearchSuggestions(term: string, citySlug: CitySlug, enabled: boolean) {
  const query = term.trim();
  const active = enabled && query.length >= 2;
  const base = { city_slug: citySlug, query: active ? query : undefined, limit: 3, cursor: null };

  const professionals = useProfessionals({ ...base, sort: "recommended" });
  const products = useProducts({ ...base, sort: "recommended" });
  const used = useUsedItems({ ...base, sort: "recommended" });
  const rentals = useRentals({ ...base, sort: "recommended" });
  const spaces = useSpaces({ ...base, sort: "recommended" });
  const places = usePlaces({ ...base, sort: "recommended" });
  const stores = useStores({ ...base, sort: "recommended" });

  const groups = useMemo<SuggestionGroup[]>(() => {
    if (!active) return [];

    const list: SuggestionGroup[] = [
      {
        kind: "professional",
        label: "Professionals",
        items: (professionals.data?.items ?? []).map((item) => ({
          id: item.id,
          kind: "professional" as const,
          title: item.display_name,
          subtitle: item.headline,
          imageUrl: item.avatar_url,
          href: "/explore?tab=professionals",
        })),
      },
      {
        kind: "product",
        label: "Products",
        items: (products.data?.items ?? []).map((item) => ({
          id: item.id,
          kind: "product" as const,
          title: item.name,
          subtitle: item.store_name,
          imageUrl: item.images[0]?.url ?? null,
          href: "/explore?tab=products",
        })),
      },
      {
        kind: "product",
        label: "Used items",
        items: (used.data?.items ?? []).map((item) => ({
          id: item.id,
          kind: "product" as const,
          title: item.title,
          subtitle: `${item.seller_name} · used`,
          imageUrl: item.images[0]?.url ?? null,
          href: "/explore?tab=used",
        })),
      },
      {
        kind: "rental",
        label: "Rentals",
        items: (rentals.data?.items ?? []).map((item) => ({
          id: item.id,
          kind: "rental" as const,
          title: item.name,
          subtitle: item.owner_name,
          imageUrl: item.images[0]?.url ?? null,
          href: "/explore?tab=rentals",
        })),
      },
      {
        kind: "space",
        label: "Spaces",
        items: (spaces.data?.items ?? []).map((item) => ({
          id: item.id,
          kind: "space" as const,
          title: item.name,
          subtitle: `${item.capacity} guests`,
          imageUrl: item.images[0]?.url ?? null,
          href: "/explore?tab=spaces",
        })),
      },
      {
        kind: "place",
        label: "Places",
        items: (places.data?.items ?? []).map((item) => ({
          id: item.id,
          kind: "place" as const,
          title: item.name,
          subtitle: item.address,
          imageUrl: item.image_url,
          href: "/explore?tab=places",
        })),
      },
      {
        kind: "store",
        label: "Stores",
        items: (stores.data?.items ?? []).map((item) => ({
          id: item.id,
          kind: "store" as const,
          title: item.name,
          subtitle: item.tagline,
          imageUrl: item.logo_url,
          href: "/explore?tab=stores",
        })),
      },
    ];

    return list.filter((group) => group.items.length > 0);
  }, [
    active,
    professionals.data,
    products.data,
    used.data,
    rentals.data,
    spaces.data,
    places.data,
    stores.data,
  ]);

  return {
    groups,
    total: groups.reduce((sum, group) => sum + group.items.length, 0),
    isFetching:
      professionals.isFetching ||
      products.isFetching ||
      used.isFetching ||
      rentals.isFetching ||
      spaces.isFetching ||
      places.isFetching ||
      stores.isFetching,
    isError:
      professionals.isError &&
      products.isError &&
      used.isError &&
      rentals.isError &&
      spaces.isError &&
      places.isError &&
      stores.isError,
  };
}

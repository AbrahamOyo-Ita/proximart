"use client";

import { EmptyState, toast, cn } from "@proximart/ui";
import { MapPin } from "lucide-react";
import { useEffect, useMemo, useRef } from "react";
import type { Place, Product, Professional, RentalItem, Space, UsedItem } from "@proximart/shared";
import { useAreaLookup } from "@/features/geo/queries";
import { coordsForArea } from "@/lib/area-coords";
import type { BrowseKind } from "@/lib/home-params";
import { AreaMap } from "@/components/map/area-map";
import type { MapPin as MapPinData } from "@/components/map/map-canvas";
import { ResultsGrid } from "./vertical-results";
import type { useListingActions } from "@/components/home/use-listing-actions";

type Item = Professional | Product | UsedItem | RentalItem | Space | Place;

type Actions = ReturnType<typeof useListingActions> & {
  areaName: (areaId: string | undefined) => string | undefined;
};

function areaSlugOf(kind: BrowseKind, item: Item): string | null {
  if (kind === "places") return (item as Place).area_id ?? null;
  return (item as { area_id?: string }).area_id ?? null;
}

/**
 * Map + cards, married to each other.
 *
 * Choosing a pin scrolls its card into view and marks it; choosing a card moves
 * the map. On a phone the cards sit in a snap carousel under the map, which is
 * the only way a 360px screen can show both without lying about either.
 */
export function MapResults({
  kind,
  items,
  citySlug,
  selectedId,
  onSelect,
  actions,
  emptyBody,
}: {
  kind: BrowseKind;
  items: Item[];
  citySlug: "calabar" | "uyo";
  selectedId: string | null;
  onSelect: (id: string | null) => void;
  actions: Actions;
  emptyBody: string;
}) {
  const { areas } = useAreaLookup();
  const listRef = useRef<HTMLDivElement | null>(null);

  // Pins live on area centroids. One pin per area keeps a single plumber from
  // advertising which flat on Marian Road he lives in.
  const pins = useMemo<MapPinData[]>(() => {
    const byArea = new Map<string, MapPinData>();
    for (const item of items) {
      const areaId = areaSlugOf(kind, item);
      const area = areaId ? areas.get(areaId) : undefined;
      if (!area) continue;
      const existing = byArea.get(area.slug);
      if (existing) {
        existing.count += 1;
        continue;
      }
      const point = coordsForArea(area.slug, citySlug, area.slug);
      byArea.set(area.slug, {
        ...point,
        id: area.slug,
        label: area.name,
        areaLabel: area.name,
        count: 1,
      });
    }
    return [...byArea.values()];
  }, [areas, citySlug, items, kind]);

  const selected = items.find((item) => item.id === selectedId) ?? null;

  // A pin is an area, a card is a listing: pick the first listing in that area.
  const onPinSelect = (pinId: string) => {
    const area = [...areas.values()].find((entry) => entry.slug === pinId);
    const match = items.find((item) => areaSlugOf(kind, item) === area?.id);
    if (match) {
      onSelect(match.id);
      return;
    }
    toast.info(`${area?.name ?? "This area"}`, {
      description: "Nothing here matches the current filters.",
    });
  };

  useEffect(() => {
    if (!selectedId) return;
    const node = listRef.current?.querySelector<HTMLElement>(`[data-card="${selectedId}"]`);
    node?.scrollIntoView({ behavior: "smooth", inline: "center", block: "nearest" });
  }, [selectedId]);

  if (items.length === 0) {
    return <EmptyState illustration="no-results" title="No pins to show" body={emptyBody} />;
  }

  return (
    <div className="flex flex-col gap-4 lg:grid lg:grid-cols-[minmax(0,22rem)_minmax(0,1fr)] lg:items-start">
      <div className="lg:order-2 lg:sticky lg:top-[calc(var(--header-height)+1rem)]">
        <AreaMap
          pins={pins}
          citySlug={citySlug}
          selectedId={null}
          onSelect={onPinSelect}
          onSearchArea={() => {
            toast.info("Searching around this point", {
              description:
                "Mock data still covers the whole city; distance filtering arrives with the live database.",
            });
            void listRef.current?.scrollTo({ left: 0 });
          }}
        />
      </div>

      <div className="lg:order-1">
        <p className="mb-2 flex items-center gap-1.5 text-caption text-ink-muted">
          <MapPin aria-hidden="true" className="size-3.5" />
          {pins.length} area{pins.length === 1 ? "" : "s"} · {items.length} result
          {items.length === 1 ? "" : "s"} · exact addresses hidden
        </p>
        <div
          ref={listRef}
          className={cn(
            "-mx-4 flex snap-x snap-mandatory gap-3 overflow-x-auto px-4 pb-2",
            "lg:mx-0 lg:max-h-[32rem] lg:flex-col lg:overflow-y-auto lg:overflow-x-hidden lg:px-0",
          )}
        >
          {items.map((item) => (
            <div
              key={item.id}
              data-card={item.id}
              className={cn(
                "w-[17rem] shrink-0 snap-start rounded-lg lg:w-full",
                selectedId === item.id && "ring-2 ring-brand ring-offset-2 ring-offset-canvas",
              )}
            >
              <ResultsGrid kind={kind} items={[item]} className="grid-cols-1" />
            </div>
          ))}
        </div>
        {selected ? (
          <p className="sr-only" aria-live="polite">
            Selected {actions.areaName(areaSlugOf(kind, selected) ?? undefined) ?? "result"}
          </p>
        ) : null}
      </div>
    </div>
  );
}

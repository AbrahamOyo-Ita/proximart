"use client";

import { EmptyState } from "@proximart/ui";
import dynamic from "next/dynamic";
import { useState } from "react";
import type { Point } from "@/lib/area-coords";
import type { MapPin } from "./map-canvas";

/** The bundle is only fetched when the map tab is chosen. */
const MapCanvas = dynamic(() => import("./map-canvas").then((mod) => mod.MapCanvas), {
  ssr: false,
  loading: () => (
    <div className="flex h-[60svh] items-center justify-center rounded-lg border border-line bg-surface-muted sm:h-[32rem]">
      <p className="text-body-sm font-medium text-ink-muted">Loading the map…</p>
    </div>
  ),
});

export function AreaMap({
  pins,
  citySlug,
  selectedId,
  onSelect,
  onSearchArea,
}: {
  pins: MapPin[];
  citySlug: string;
  selectedId: string | null;
  onSelect: (id: string) => void;
  onSearchArea: (centre: Point) => void;
}) {
  const [unavailable, setUnavailable] = useState(false);

  if (unavailable) {
    return (
      <EmptyState
        illustration="no-results"
        title="The map needs WebGL"
        body="Your browser cannot draw the map, but the list has exactly the same results, filters and prices."
      />
    );
  }

  if (pins.length === 0) {
    return (
      <EmptyState
        illustration="no-results"
        title="Nothing to pin here yet"
        body="No results in this area for these filters. Widen the filters or search again."
      />
    );
  }

  return (
    <MapCanvas
      pins={pins}
      citySlug={citySlug}
      selectedId={selectedId}
      onSelect={onSelect}
      onSearchArea={onSearchArea}
      onFallback={() => setUnavailable(true)}
    />
  );
}

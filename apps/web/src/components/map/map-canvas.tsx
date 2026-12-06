"use client";

import "maplibre-gl/dist/maplibre-gl.css";
import type { GeoJSONSource, Map as MapLibreMap, MapGeoJSONFeature } from "maplibre-gl";
import { useEffect, useRef, useState } from "react";
import { OSM_STYLE_URL, cityCentre, type Point } from "@/lib/area-coords";

export type MapPin = Point & {
  id: string;
  label: string;
  areaLabel: string;
  count: number;
};

type Props = {
  pins: MapPin[];
  citySlug: string;
  selectedId: string | null;
  onSelect: (id: string) => void;
  onSearchArea: (centre: Point) => void;
  onFallback: () => void;
};

/**
 * MapLibre on a free OpenFreeMap style: no key, no bill, no tracker.
 *
 * Pins are generated per area and clustered, so "12 in Marian" is one circle
 * until you zoom in far enough to want twelve separate ones. Nothing here ever
 * receives a home coordinate — the caller passes area centroids.
 */
export function MapCanvas({ pins, citySlug, selectedId, onSelect, onSearchArea, onFallback }: Props) {
  const holder = useRef<HTMLDivElement | null>(null);
  const map = useRef<MapLibreMap | null>(null);
  const [ready, setReady] = useState(false);
  const [panning, setPanning] = useState(false);
  const callbacks = useRef({ onSelect, onSearchArea });

  // Kept current in an effect: the map's listeners are registered once, so they
  // must read the latest props without re-creating the map.
  useEffect(() => {
    callbacks.current = { onSelect, onSearchArea };
  }, [onSelect, onSearchArea]);

  useEffect(() => {
    let cancelled = false;
    const node = holder.current;
    if (!node) return;

    // WebGL is the line between a map and a grey box. Check before loading 200 KB.
    const probe = document.createElement("canvas");
    const hasWebgl =
      Boolean(probe.getContext("webgl2")) || Boolean(probe.getContext("webgl"));
    if (!hasWebgl) {
      onFallback();
      return;
    }

    void (async () => {
      const maplibregl = (await import("maplibre-gl")).default;
      if (cancelled || !holder.current) return;

      let instance: MapLibreMap;
      try {
        instance = new maplibregl.Map({
          container: holder.current,
          style: OSM_STYLE_URL,
          center: [cityCentre(citySlug).lng, cityCentre(citySlug).lat],
          zoom: 11.6,
          attributionControl: { compact: true },
        });
      } catch {
        onFallback();
        return;
      }

      map.current = instance;
      instance.addControl(new maplibregl.NavigationControl({ showCompass: false }), "top-right");

      instance.on("load", () => {
        if (cancelled) return;
        instance.addSource("results", {
          type: "geojson",
          data: { type: "FeatureCollection", features: [] },
          cluster: true,
          clusterRadius: 44,
          clusterMaxZoom: 13,
        });

        instance.addLayer({
          id: "clusters",
          type: "circle",
          source: "results",
          filter: ["has", "point_count"],
          paint: {
            "circle-color": "#0e4937",
            "circle-radius": ["step", ["get", "point_count"], 18, 6, 22, 12, 28],
            "circle-stroke-width": 2,
            "circle-stroke-color": "#ffffff",
          },
        });
        instance.addLayer({
          id: "cluster-count",
          type: "symbol",
          source: "results",
          filter: ["has", "point_count"],
          layout: { "text-field": "{point_count_abbreviated}", "text-size": 12 },
          paint: { "text-color": "#ffffff" },
        });
        instance.addLayer({
          id: "pins",
          type: "circle",
          source: "results",
          filter: ["!", ["has", "point_count"]],
          paint: {
            "circle-color": "#72bf00",
            "circle-radius": 10,
            "circle-stroke-width": 3,
            "circle-stroke-color": "#ffffff",
          },
        });
        instance.addLayer({
          id: "pin-labels",
          type: "symbol",
          source: "results",
          filter: ["!", ["has", "point_count"]],
          layout: {
            "text-field": ["get", "label"],
            "text-size": 11,
            "text-offset": [0, 1.6],
            "text-anchor": "top",
          },
          paint: { "text-color": "#101a14", "text-halo-color": "#ffffff", "text-halo-width": 1.5 },
        });

        const selectFeature = (event: { features?: MapGeoJSONFeature[] }) => {
          const feature = event.features?.[0];
          if (!feature) return;
          if (feature.properties?.cluster) {
            const clusterId = feature.properties.cluster_id as number;
            const source = instance.getSource("results") as GeoJSONSource | undefined;
            if (source) {
              void source
                .getClusterExpansionZoom(clusterId)
                .then((zoom: number) =>
                  instance.easeTo({
                    center: (feature.geometry as GeoJSON.Point).coordinates as [number, number],
                    zoom,
                  }),
                )
                .catch(() => undefined);
            }
            return;
          }
          const id = feature.properties?.id;
          if (typeof id === "string") callbacks.current.onSelect(id);
        };

        instance.on("click", "clusters", selectFeature);
        instance.on("click", "pins", selectFeature);
        instance.on("mouseenter", "clusters", () => (instance.getCanvas().style.cursor = "pointer"));
        instance.on("mouseleave", "clusters", () => (instance.getCanvas().style.cursor = ""));
        instance.on("mouseenter", "pins", () => (instance.getCanvas().style.cursor = "pointer"));
        instance.on("mouseleave", "pins", () => (instance.getCanvas().style.cursor = ""));
        instance.on("moveend", () => setPanning(true));

        setReady(true);
      });
    })();

    return () => {
      cancelled = true;
      map.current?.remove();
      map.current = null;
    };
    // The map is created once; pins stream in through the effect below.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [citySlug]);

  useEffect(() => {
    if (!ready) return;
    const source = map.current?.getSource("results") as GeoJSONSource | undefined;
    if (!source) return;
    source.setData({
      type: "FeatureCollection",
      features: pins.map((pin) => ({
        type: "Feature",
        geometry: { type: "Point", coordinates: [pin.lng, pin.lat] },
        properties: {
          id: pin.id,
          label: `${pin.count > 1 ? `${pin.count} ` : ""}${pin.areaLabel}`,
          area: pin.areaLabel,
        },
      })),
    });
  }, [pins, ready]);

  useEffect(() => {
    const instance = map.current;
    if (!ready || !instance) return;
    const pin = pins.find((entry) => entry.id === selectedId);
    if (pin) instance.easeTo({ center: [pin.lng, pin.lat], zoom: Math.max(instance.getZoom(), 13) });
  }, [pins, ready, selectedId]);

  return (
    <div className="relative overflow-hidden rounded-lg border border-line">
      <div ref={holder} className="h-[60svh] w-full bg-surface-muted sm:h-[32rem]" />
      {!ready ? (
        <div className="absolute inset-0 flex items-center justify-center bg-surface-muted/80">
          <p className="text-body-sm font-medium text-ink-muted">Drawing the map…</p>
        </div>
      ) : null}
      {panning ? (
        <div className="absolute top-3 left-1/2 z-10 -translate-x-1/2">
          <button
            type="button"
            className="rounded-full bg-surface px-4 py-2 text-body-sm font-semibold text-ink shadow-lg focus-visible:focus-ring"
            onClick={() => {
              const centre = map.current?.getCenter();
              setPanning(false);
              if (centre) callbacks.current.onSearchArea({ lat: centre.lat, lng: centre.lng });
            }}
          >
            Search this area
          </button>
        </div>
      ) : null}
      <p className="pointer-events-none absolute bottom-2 left-2 z-10 rounded bg-surface/90 px-2 py-1 text-caption text-ink-muted">
        Approximate areas only — never a home address
      </p>
    </div>
  );
}

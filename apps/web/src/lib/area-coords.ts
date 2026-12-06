/**
 * Area centroids for the map.
 *
 * Pins sit on the middle of a neighbourhood, never on a home. That is a privacy
 * requirement before it is a technical one: the most a visitor can learn from
 * the map is "there is a plumber in Marian", which is what a noticeboard tells
 * you and what a doorbell does not.
 */
export type Point = { lat: number; lng: number };

const CALABAR_CENTRE: Point = { lat: 4.9757, lng: 8.3417 };
const UYO_CENTRE: Point = { lat: 5.0377, lng: 7.9128 };

const AREA_COORDS: Record<string, Point> = {
  // Calabar
  marian: { lat: 4.9631, lng: 8.3374 },
  "state-housing": { lat: 4.9563, lng: 8.3251 },
  "etta-agbor": { lat: 4.9724, lng: 8.3452 },
  "calabar-south": { lat: 4.9487, lng: 8.3172 },
  "8-miles": { lat: 5.0364, lng: 8.4155 },
  "satellite-town": { lat: 4.9901, lng: 8.3698 },
  "unical-area": { lat: 4.9536, lng: 8.3496 },
  // Uyo
  "shelter-afrique": { lat: 5.0203, lng: 7.9412 },
  "ewet-housing": { lat: 5.0281, lng: 7.9267 },
  "ikot-ekpene-road": { lat: 5.0442, lng: 7.8941 },
  "akwa-ibom-university": { lat: 5.0293, lng: 7.9141 },
};

/** Small deterministic offset so two pins in one area do not sit on top of each other. */
function jitter(seed: string): Point {
  let hash = 7;
  for (let index = 0; index < seed.length; index += 1) hash = (hash * 31 + seed.charCodeAt(index)) % 9_973;
  const angle = ((hash % 360) * Math.PI) / 180;
  // 700 m to 1.4 km from the centroid: inside the area, not on a door.
  const radiusKm = 0.7 + ((hash % 7) / 10);
  return {
    lat: (radiusKm * Math.cos(angle)) / 111,
    lng: (radiusKm * Math.sin(angle)) / 109,
  };
}

export function coordsForArea(areaSlug: string, citySlug: "calabar" | "uyo", seed: string): Point {
  const base = AREA_COORDS[areaSlug] ?? (citySlug === "uyo" ? UYO_CENTRE : CALABAR_CENTRE);
  const offset = jitter(seed);
  return { lat: base.lat + offset.lat, lng: base.lng + offset.lng };
}

export function cityCentre(citySlug: string): Point {
  return citySlug === "uyo" ? UYO_CENTRE : CALABAR_CENTRE;
}

/** Free, no-API-key vector style on OpenFreeMap. */
export const OSM_STYLE_URL = "https://tiles.openfreemap.org/styles/liberty";

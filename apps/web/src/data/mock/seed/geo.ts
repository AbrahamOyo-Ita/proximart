import type { Area, City } from "@proximart/shared";

/**
 * Two cities, fourteen areas. These ids are stable and referenced by every
 * other seed file, so they are written literally instead of generated.
 */
export const CITIES: City[] = [
  {
    id: "11111111-1111-4111-8111-111111111111",
    slug: "calabar",
    name: "Calabar",
    state: "Cross River State",
    state_code: "CR",
    currency: "NGN",
    timezone: "Africa/Lagos",
    latitude: 4.9757,
    longitude: 8.3417,
  },
  {
    id: "22222222-2222-4222-8222-222222222222",
    slug: "uyo",
    name: "Uyo",
    state: "Akwa Ibom State",
    state_code: "AK",
    currency: "NGN",
    timezone: "Africa/Lagos",
    latitude: 5.0377,
    longitude: 7.9128,
  },
];

const calabar = CITIES[0]!;
const uyo = CITIES[1]!;

export const AREAS: Area[] = [
  {
    id: "0a000001-0000-4000-8000-000000000001",
    city_id: calabar.id,
    city_slug: "calabar",
    name: "Marian",
    slug: "marian",
    blurb: "Quiet residential streets close to Marian Market and the highway.",
  },
  {
    id: "0a000002-0000-4000-8000-000000000002",
    city_id: calabar.id,
    city_slug: "calabar",
    name: "State Housing",
    slug: "state-housing",
    blurb: "Family estates, schools and the calm end of town.",
  },
  {
    id: "0a000003-0000-4000-8000-000000000003",
    city_id: calabar.id,
    city_slug: "calabar",
    name: "Etta Agbor",
    slug: "etta-agbor",
    blurb: "Busy commercial road linking Watt Market to the university gate.",
  },
  {
    id: "0a000004-0000-4000-8000-000000000004",
    city_id: calabar.id,
    city_slug: "calabar",
    name: "Calabar South",
    slug: "calabar-south",
    blurb: "Old town energy, waterfront streets and heritage buildings.",
  },
  {
    id: "0a000005-0000-4000-8000-000000000005",
    city_id: calabar.id,
    city_slug: "calabar",
    name: "8 Miles",
    slug: "8-miles",
    blurb: "The airport road: new estates, big compounds, easy parking.",
  },
  {
    id: "0a000006-0000-4000-8000-000000000006",
    city_id: calabar.id,
    city_slug: "calabar",
    name: "Satellite Town",
    slug: "satellite-town",
    blurb: "Dense, lively and close to the market, schools and churches.",
  },
  {
    id: "0a000007-0000-4000-8000-000000000007",
    city_id: calabar.id,
    city_slug: "calabar",
    name: "UNICAL area",
    slug: "unical-area",
    blurb: "Student housing, print shops and late-night food around the gate.",
  },
  {
    id: "0b000001-0000-4000-8000-000000000001",
    city_id: uyo.id,
    city_slug: "uyo",
    name: "Shelter Afrique",
    slug: "shelter-afrique",
    blurb: "Planned estate with wide roads and plenty of short lets.",
  },
  {
    id: "0b000002-0000-4000-8000-000000000002",
    city_id: uyo.id,
    city_slug: "uyo",
    name: "Ewet Housing",
    slug: "ewet-housing",
    blurb: "Central, established and walking distance to banks and eateries.",
  },
  {
    id: "0b000003-0000-4000-8000-000000000003",
    city_id: uyo.id,
    city_slug: "uyo",
    name: "Oron Road",
    slug: "oron-road",
    blurb: "Long commercial stretch with workshops, plazas and showrooms.",
  },
  {
    id: "0b000004-0000-4000-8000-000000000004",
    city_id: uyo.id,
    city_slug: "uyo",
    name: "Aka Road",
    slug: "aka-road",
    blurb: "Traders, tailors and fabric shops from morning till late.",
  },
  {
    id: "0b000005-0000-4000-8000-000000000005",
    city_id: uyo.id,
    city_slug: "uyo",
    name: "Nwaniba Road",
    slug: "nwaniba-road",
    blurb: "Hills, hotels and the road out towards the river.",
  },
  {
    id: "0b000006-0000-4000-8000-000000000006",
    city_id: uyo.id,
    city_slug: "uyo",
    name: "Ikot Ekpene Road",
    slug: "ikot-ekpene-road",
    blurb: "Warehouses, car shops and big-ticket equipment rentals.",
  },
  {
    id: "0b000007-0000-4000-8000-000000000007",
    city_id: uyo.id,
    city_slug: "uyo",
    name: "UNIUYO area",
    slug: "uniuo-area",
    blurb: "Campus-side hostels, studios and affordable places to eat.",
  },
];

export function areasForCity(citySlug: "calabar" | "uyo"): Area[] {
  return AREAS.filter((area) => area.city_slug === citySlug);
}

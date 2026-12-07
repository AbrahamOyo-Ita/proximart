import type {
  PlaceCategory,
  ProfessionalCategory,
  RentalCategory,
  SpaceType,
  StoreCategory,
} from "@proximart/shared";

/**
 * Imagery for seeded records.
 *
 * Every slot is a photograph under `/public/images/photos`. These are
 * AI-generated demo photographs, not licensed stock — the production build
 * still needs real photography of Nigerian people and places (see
 * docs/design-system.md § Imagery). Every URL lives in this one file, so
 * swapping in licensed photography with the same filenames is a one-file (or
 * zero-file) change.
 */
const art = (key: string) => `/images/photos/${key}.jpg`;

/**
 * Job photos and evidence shots. Five documentary images cover the sixteen
 * `plate-*` slots; anything that asks for a plate gets a stable one.
 */
export const PLATE_COUNT = 5;
export const platePhoto = (index: number) =>
  art(`plate-${String(((Math.max(1, Math.floor(index)) - 1) % PLATE_COUNT) + 1).padStart(2, "0")}`);

const cover = (index: number) => platePhoto(index);

export const COVERS = {
  services: [art("work-tools"), art("work-electric"), art("work-paint"), art("work-craft")],
  products: [art("shop-perfumes"), art("shop-fashion"), art("shop-shoes"), art("shop-electronics")],
  rentals: [art("rental-camera"), art("rental-sound")],
  spaces: [art("space-short_let"), art("space-event_hall")],
  places: [art("place-restaurant"), art("place-hotel")],
  stores: [art("store-front"), art("store-front-2")],
  plates: [cover(1), cover(2)],
} as const;

export function rentalArt(category: RentalCategory): string {
  return art(`rental-${category}`);
}

export function spaceArt(type: SpaceType): string {
  return art(`space-${type}`);
}

/** Products and used items share store categories; electronics alternate phone and laptop. */
/** Item names that deserve a closer picture than their category's. */
const ITEM_ART: [RegExp, string][] = [
  [/sewing|yards|off-cuts/i, "work-craft"],
  [/generator/i, "rental-generator"],
  [/speaker/i, "rental-sound"],
  [/solar|inverter|charger|power bank|fan\b/i, "work-electric"],
  [/tailoring/i, "work-craft"],
  [/luggage/i, "shop-bags"],
  [/macbook|laptop|\btv\b|inch/i, "shop-electronics-2"],
  [/iphone|phone/i, "shop-electronics"],
  [/corolla|toyota/i, "rental-vehicle"],
  [/desk|bookshelf|dining|cot\b|chair/i, "rental-furniture"],
];

export function shopArt(category: StoreCategory, index = 0, name = ""): string {
  const match = ITEM_ART.find(([pattern]) => pattern.test(name));
  if (match) return art(match[1]);
  if (category === "electronics" && index % 2 === 1) return art("shop-electronics-2");
  return art(`shop-${category}`);
}

export function storeArt(category: StoreCategory, index = 0): string {
  if (category === "electronics") return art("store-electronics");
  return art(index % 2 === 0 ? "store-front" : "store-front-2");
}

/** A supermarket aisle and a grocery stall are the same place to a shopper. */
const PLACE_PHOTO_ALIASES: Partial<Record<PlaceCategory, string>> = {
  supermarket: "shop-groceries",
};

export function placeArt(category: PlaceCategory): string {
  return art(PLACE_PHOTO_ALIASES[category] ?? `place-${category}`);
}

const WORK_ART: Record<ProfessionalCategory, [string, string, string]> = {
  electrician: ["work-electric", "work-tools", "rental-generator"],
  plumber: ["work-tools", "work-paint", "shop-home"],
  carpenter: ["work-tools", "rental-furniture", "space-co_working"],
  cleaner: ["work-paint", "shop-home", "space-short_let"],
  painter: ["work-paint", "work-tools", "space-short_let"],
  makeup_artist: ["shop-beauty", "work-craft", "shop-perfumes"],
  photographer: ["work-photo", "rental-lighting", "rental-camera"],
  tailor: ["work-craft", "shop-fashion", "shop-bags"],
  tiler: ["work-tools", "work-paint", "space-short_let"],
  ac_technician: ["work-tools", "work-electric", "shop-home"],
  generator_repair: ["rental-generator", "work-tools", "work-electric"],
  caterer: ["work-food", "place-restaurant", "rental-event"],
  hairstylist: ["work-craft", "shop-beauty", "shop-perfumes"],
  welder: ["work-tools", "work-electric", "rental-furniture"],
  mover: ["rental-vehicle", "work-tools", "rental-furniture"],
  event_planner: ["rental-event", "space-event_hall", "rental-sound"],
};

/** Portfolio photos for a trade: three pictures of that trade's work, nothing generic. */
export function workArt(category: ProfessionalCategory): string[] {
  return WORK_ART[category].map(art);
}

/*
 * Portrait photographs. Pools follow the first name so a face never
 * contradicts it; names used for anyone get the neutral pool.
 */
const FEMININE = new Set([
  "Mma", "Ekaette", "Grace", "Blessing", "Comfort", "Mercy", "Hannah", "Precious", "Ngozi",
  "Abasiama", "Aisha", "Emmanuella", "Rebecca", "Peace", "Nse",
]);
const NEUTRAL = new Set(["Idongesit", "Iniobong", "Idorenyin", "Mfon", "Itoro"]);

/**
 * Deals portraits round-robin within each pool, in seed order, so two people
 * only share a face once a pool has gone all the way round.
 */
export function createPortraitPicker(): (fullName: string) => string {
  const next = { f: 0, m: 0, n: 0 };
  return (fullName) => {
    const first = fullName.split(" ")[0] ?? fullName;
    if (first === "Aisha") return "/images/photos/people/f-05.jpg";
    const [pool, size] = FEMININE.has(first) ? (["f", 7] as const) : NEUTRAL.has(first) ? (["n", 4] as const) : (["m", 7] as const);
    // f-05 (hijab) is kept for Aisha; skip it in the rotation.
    let pick = (next[pool] % size) + 1;
    next[pool] += 1;
    if (pool === "f" && pick === 5) {
      pick = (next.f % size) + 1;
      next.f += 1;
    }
    return `/images/photos/people/${pool}-${String(pick).padStart(2, "0")}.jpg`;
  };
}

export function imageAlt(label: string, context: string): string {
  return `${label} — ${context}`;
}

import {
  PROFESSIONAL_CATEGORY_LABELS,
  RENTAL_CATEGORY_LABELS,
  SPACE_TYPE_LABELS,
  STORE_CATEGORY_LABELS,
} from "@proximart/shared";
import { Building2, Camera, Recycle, Store, Wrench, Zap, type LucideIcon } from "lucide-react";
import { EMPTY_FILTERS, serializeHomeParams, type HomeFilters, type HomeTabId } from "@/lib/home-params";

export type SceneId = "professionals" | "used" | "rentals" | "spaces" | "stores" | "pay";

export type FieldOption = { value: string; label: string };

/**
 * One search field. Every option maps to a real filter — a field that changes
 * nothing would be a control that lies.
 */
export type SceneField = {
  id: string;
  label: string;
  options: FieldOption[];
};

export type Scene = {
  id: SceneId;
  label: string;
  icon: LucideIcon;
  /** The headline is two halves with a small picture set between them. */
  before: string;
  after: string;
  art: string;
  artAlt: string;
  description: string;
  /** Shown before the city field is filled in, e.g. "Search plumbers, tailors…". */
  placeholder: string;
  /** Pay has no location: bills are national. */
  usesLocation: boolean;
  fields: SceneField[];
  /** Noun for the "24 professionals in Calabar" chip on the map. */
  noun: string;
  /** Builds the destination from the chosen values (keyed by field id). */
  destination: (values: Record<string, string>) => string;
  /** Destinations behind sign-in carry an auth intent instead of a plain link. */
  requiresAccount?: boolean;
};

const ANY = "any";

function options<T extends string>(labels: Record<T, string>, keys: T[], anyLabel: string): FieldOption[] {
  return [{ value: ANY, label: anyLabel }, ...keys.map((key) => ({ value: key, label: labels[key] }))];
}

function browse(tab: HomeTabId, patch: Partial<HomeFilters>): string {
  return `${serializeHomeParams(tab, { ...EMPTY_FILTERS, ...patch })}#services`;
}

const category = (value: string | undefined) => (value && value !== ANY ? value : null);

export const SCENES: Scene[] = [
  {
    id: "professionals",
    label: "Professionals",
    icon: Wrench,
    before: "Book trusted hands",
    after: "right around the corner.",
    art: "/images/photos/people/m-01.jpg",
    artAlt: "",
    description:
      "Verified electricians, plumbers, tailors and more in Calabar and Uyo. Compare quotes, pay safely, and release the money only when the job is done.",
    placeholder: "Try “plumber in Marian” or “AC repair”",
    usesLocation: true,
    noun: "professionals",
    fields: [
      {
        id: "category",
        label: "Service",
        options: options(
          PROFESSIONAL_CATEGORY_LABELS,
          ["electrician", "plumber", "carpenter", "cleaner", "tailor", "ac_technician", "generator_repair", "photographer", "makeup_artist", "hairstylist"],
          "Any service",
        ),
      },
      {
        id: "available",
        label: "Availability",
        options: [
          { value: ANY, label: "Any time" },
          { value: "1", label: "Free this week" },
        ],
      },
    ],
    destination: (values) =>
      browse("services", {
        category: category(values.category),
        availableOnly: values.available === "1",
      }),
  },
  {
    id: "used",
    label: "Used items",
    icon: Recycle,
    before: "Sell what you don’t need,",
    after: "buy what you do.",
    art: "/images/photos/shop-electronics.jpg",
    artAlt: "",
    description:
      "Phones, laptops, furniture and more from people near you. Every listing shows its condition and known faults — no surprises at handover.",
    placeholder: "Try “iPhone 12” or “office chair”",
    usesLocation: true,
    noun: "used items",
    fields: [
      {
        id: "category",
        label: "Category",
        options: options(STORE_CATEGORY_LABELS, ["electronics", "fashion", "home", "shoes", "bags"], "Everything"),
      },
      {
        id: "sort",
        label: "Sort by",
        options: [
          { value: "newest", label: "Newest first" },
          { value: "price_asc", label: "Lowest price" },
          { value: "price_desc", label: "Highest price" },
        ],
      },
    ],
    destination: (values) =>
      browse("used", {
        category: category(values.category),
        sort: values.sort === "price_asc" || values.sort === "price_desc" ? values.sort : "newest",
      }),
  },
  {
    id: "rentals",
    label: "Gear rentals",
    icon: Camera,
    before: "Rent the gear,",
    after: "skip the price tag.",
    art: "/images/photos/rental-camera.jpg",
    artAlt: "",
    description:
      "Cameras, lights, sound systems and generators by the day. Deposits and handovers are handled in the app, so nobody argues at the door.",
    placeholder: "Try “Sony A7” or “10kVA generator”",
    usesLocation: true,
    noun: "rentals",
    fields: [
      {
        id: "category",
        label: "Gear",
        options: options(
          RENTAL_CATEGORY_LABELS,
          ["camera", "lighting", "drone", "sound", "generator", "event", "furniture", "vehicle"],
          "All gear",
        ),
      },
      {
        id: "verified",
        label: "Owner",
        options: [
          { value: ANY, label: "Any owner" },
          { value: "1", label: "Verified only" },
        ],
      },
    ],
    destination: (values) =>
      browse("rentals", { category: category(values.category), verifiedOnly: values.verified === "1" }),
  },
  {
    id: "spaces",
    label: "Spaces",
    icon: Building2,
    before: "Find a space",
    after: "that is free this weekend.",
    art: "/images/photos/space-event_hall.jpg",
    artAlt: "",
    description:
      "Short lets, event halls, photo studios and co-working desks with live availability. See the calendar before you call anyone.",
    placeholder: "Try “hall for 200 guests”",
    usesLocation: true,
    noun: "spaces",
    fields: [
      {
        id: "category",
        label: "Space type",
        options: options(SPACE_TYPE_LABELS, ["short_let", "event_hall", "studio", "co_working"], "Any space"),
      },
      {
        id: "rating",
        label: "Rating",
        options: [
          { value: ANY, label: "Any rating" },
          { value: "4", label: "4 stars and up" },
        ],
      },
    ],
    destination: (values) =>
      browse("spaces", { category: category(values.category), minRating: values.rating === "4" ? 4 : null }),
  },
  {
    id: "stores",
    label: "Local stores",
    icon: Store,
    before: "Shop the vendors",
    after: "your city already loves.",
    art: "/images/photos/shop-perfumes.jpg",
    artAlt: "",
    description:
      "Perfumes, fashion, shoes and electronics from verified local stores. Delivery to your door or pickup on your way home.",
    placeholder: "Try “oud perfume” or “ankara”",
    usesLocation: true,
    noun: "stores",
    fields: [
      {
        id: "category",
        label: "Category",
        options: options(
          STORE_CATEGORY_LABELS,
          ["perfumes", "fashion", "shoes", "bags", "electronics", "home", "beauty", "groceries"],
          "All stores",
        ),
      },
      {
        id: "sort",
        label: "Sort by",
        options: [
          { value: "recommended", label: "Recommended" },
          { value: "newest", label: "Newest" },
          { value: "price_asc", label: "Lowest price" },
        ],
      },
    ],
    destination: (values) =>
      browse("marketplace", {
        category: category(values.category),
        sort: values.sort === "newest" || values.sort === "price_asc" ? values.sort : "recommended",
      }),
  },
  {
    id: "pay",
    label: "Proximart Pay",
    icon: Zap,
    before: "Data, airtime and light,",
    after: "sorted in seconds.",
    art: "/images/photos/work-electric.jpg",
    artAlt: "",
    description:
      "Top up any network and pay electricity and TV bills in naira. A receipt for every purchase, and points on every one.",
    placeholder: "Try “MTN 10GB” or “PHED token”",
    usesLocation: false,
    noun: "bill products",
    requiresAccount: true,
    fields: [
      {
        id: "category",
        label: "Service",
        options: [
          { value: "data", label: "Data" },
          { value: "airtime", label: "Airtime" },
          { value: "electricity", label: "Electricity" },
          { value: "tv", label: "Cable TV" },
        ],
      },
      {
        id: "network",
        label: "Network",
        options: [
          { value: "mtn", label: "MTN" },
          { value: "airtel", label: "Airtel" },
          { value: "glo", label: "Glo" },
          { value: "9mobile", label: "9mobile" },
        ],
      },
    ],
    destination: (values) =>
      `/pay?category=${encodeURIComponent(values.category ?? "data")}&network=${encodeURIComponent(values.network ?? "mtn")}`,
  },
];

export const SCENE_CYCLE_MS = 7000;

export function defaultValues(scene: Scene): Record<string, string> {
  return Object.fromEntries(scene.fields.map((field) => [field.id, field.options[0]?.value ?? ANY]));
}

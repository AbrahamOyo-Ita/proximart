import { Building2, Camera, Recycle, Store, Wrench, Zap, type LucideIcon } from "lucide-react";
import type { AuthIntent } from "@/stores/auth-intent-store";

export type HeroCta =
  | { kind: "link"; label: string; href: string }
  | { kind: "action"; label: string; intent: AuthIntent };

export type HeroSlide = {
  id: string;
  eyebrow: string;
  icon: LucideIcon;
  /** Full headline. `highlight` must appear in it exactly once. */
  headline: string;
  highlight: string;
  description: string;
  primary: HeroCta;
  secondary: HeroCta;
  image: {
    /** Public path — the file the design team supplies. */
    src: string;
    alt: string;
  };
};

/**
 * The six ways into Proximart. Copy is fixed by the brief; the only thing a
 * developer changes here is a destination.
 *
 * Actions that need an account carry an `intent` instead of an `href`, so the
 * AuthSheet opens with the right headline and the visitor lands on the right
 * screen after signing in.
 */
export const HERO_SLIDES: HeroSlide[] = [
  {
    id: "professionals",
    eyebrow: "Professionals",
    icon: Wrench,
    headline: "Trusted hands, right around the corner.",
    highlight: "Trusted",
    description:
      "Find verified electricians, plumbers, carpenters and more in Calabar and Uyo. Compare quotes and pay safely.",
    primary: { kind: "link", label: "Find a professional", href: "/explore?tab=professionals" },
    secondary: {
      kind: "action",
      label: "Post a request",
      intent: { type: "request_quote", target: "a job", next: "/explore?tab=professionals" },
    },
    image: {
      src: "/images/hero/professionals.jpg",
      alt: "An electrician testing wiring in a Nigerian home",
    },
  },
  {
    id: "used-items",
    eyebrow: "Used items",
    icon: Recycle,
    headline: "Sell what you don't need. Buy what you do.",
    highlight: "Sell",
    description:
      "Phones, laptops, furniture and more from people near you. Every listing shows its condition and known faults.",
    primary: { kind: "link", label: "Shop used items", href: "/explore?tab=used" },
    secondary: {
      kind: "action",
      label: "Sell an item",
      intent: { type: "sell", target: "an item", next: "/sign-up?role=seller" },
    },
    image: {
      src: "/images/hero/used-items.jpg",
      alt: "A phone and a laptop laid out on a table, ready to sell",
    },
  },
  {
    id: "rentals",
    eyebrow: "Gear rentals",
    icon: Camera,
    headline: "Rent the gear. Skip the price tag.",
    highlight: "Rent",
    description:
      "Cameras, lights, drones, sound systems and generators by the hour or day. Deposits and handovers handled in the app.",
    primary: { kind: "link", label: "Browse rentals", href: "/explore?tab=rentals" },
    secondary: {
      kind: "action",
      label: "List your gear",
      intent: { type: "list", target: "gear", next: "/sign-up?role=seller" },
    },
    image: {
      src: "/images/hero/rentals.jpg",
      alt: "A videographer holding a cinema camera on a lit set",
    },
  },
  {
    id: "spaces",
    eyebrow: "Spaces",
    icon: Building2,
    headline: "Find a space that is free this weekend.",
    highlight: "free",
    description:
      "Short lets, event halls, photo studios and co-working desks with live availability.",
    primary: { kind: "link", label: "Find a space", href: "/explore?tab=spaces" },
    secondary: {
      kind: "action",
      label: "List a space",
      intent: { type: "list", target: "a space", next: "/sign-up?role=host" },
    },
    image: {
      src: "/images/hero/spaces.jpg",
      alt: "A bright, empty event hall set up for a celebration",
    },
  },
  {
    id: "stores",
    eyebrow: "Local stores",
    icon: Store,
    headline: "Shop the vendors your city already loves.",
    highlight: "loves",
    description: "Perfumes, fashion, shoes and electronics from verified local stores. Delivery or pickup.",
    primary: { kind: "link", label: "Explore stores", href: "/explore?tab=stores" },
    secondary: {
      kind: "action",
      label: "Open a store",
      intent: { type: "sell", target: "a store", next: "/sign-up?role=vendor" },
    },
    image: {
      src: "/images/hero/stores.jpg",
      alt: "A perfume vendor arranging bottles in a small shop",
    },
  },
  {
    id: "pay",
    eyebrow: "Proximart Pay",
    icon: Zap,
    headline: "Data, airtime and light. Sorted in seconds.",
    highlight: "seconds",
    description:
      "Top up any network and pay electricity and TV bills. Earn points on every purchase.",
    primary: {
      kind: "action",
      label: "Buy data",
      intent: { type: "buy_data", target: "data", next: "/pay?category=data" },
    },
    secondary: {
      kind: "action",
      label: "Pay a bill",
      intent: { type: "pay_bill", target: "a bill", next: "/pay?category=electricity" },
    },
    image: {
      src: "/images/hero/pay.jpg",
      alt: "A hand topping up airtime on a phone",
    },
  },
];

/** Trust row, identical on every slide. */
export const HERO_TRUST = [
  { label: "Verified providers", icon: "shield" },
  { label: "Secure payments", icon: "lock" },
  { label: "Resolution Centre", icon: "lifebuoy" },
] as const;

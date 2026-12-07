import type {
  PriceUnit,
  Professional,
  ProfessionalCategory,
  Service,
  VerificationLevel,
} from "@proximart/shared";
import { CITIES, AREAS } from "./geo";
import { createPortraitPicker, imageAlt, workArt } from "../media";
import { coordsForArea } from "@/lib/area-coords";
import { DEMO_NOW, createIdFactory, createRng, daysFrom, slugify } from "../random";

/**
 * Forty hand-written professionals — real Calabar and Uyo neighbourhoods, real
 * trade mixes, believable prices in naira. Names and businesses are fictional;
 * the phrasing is deliberately local ("small chops", "tank installation",
 * "burglary proofing") because that is how people actually search.
 */

type ProfSeed = {
  name: string;
  business?: string;
  category: ProfessionalCategory;
  city: "calabar" | "uyo";
  area: string;
  headline: string;
  /** Naira, converted to kobo once. */
  price: number;
  unit: PriceUnit;
  years: number;
};

const SEEDS: ProfSeed[] = [
  // ---------------------------------------------------------------- Calabar
  {
    name: "Aniekan Effiong",
    business: "Effiong Electrical Works",
    category: "electrician",
    city: "calabar",
    area: "marian",
    headline: "Certified electrician for homes, shops and small factories",
    price: 15000,
    unit: "job",
    years: 12,
  },
  {
    name: "Mma Bassey",
    business: "Mma's Kitchen",
    category: "caterer",
    city: "calabar",
    area: "state-housing",
    headline: "Calabar soups, small chops and full event catering",
    price: 45000,
    unit: "job",
    years: 9,
  },
  {
    name: "Ubong Etim",
    business: "Shine Deep Cleaning",
    category: "cleaner",
    city: "calabar",
    area: "etta-agbor",
    headline: "Deep cleaning for homes, offices and post-construction",
    price: 20000,
    unit: "job",
    years: 6,
  },
  {
    name: "Nse Asuquo",
    business: "Studio Nse",
    category: "photographer",
    city: "calabar",
    area: "calabar-south",
    headline: "Portraits, weddings and documentary photography",
    price: 80000,
    unit: "day",
    years: 8,
  },
  {
    name: "Ekaette Inyang",
    business: "Ekaette Glam",
    category: "makeup_artist",
    city: "calabar",
    area: "marian",
    headline: "Bridal makeup, gele and photo-ready finishing",
    price: 35000,
    unit: "job",
    years: 7,
  },
  {
    name: "Etim Okon",
    business: "Okon Plumbing Services",
    category: "plumber",
    city: "calabar",
    area: "8-miles",
    headline: "Leak repair, tank installation and bathroom fit-outs",
    price: 12000,
    unit: "job",
    years: 15,
  },
  {
    name: "Idongesit Udo",
    business: "Idy's Woodworks",
    category: "carpenter",
    city: "calabar",
    area: "satellite-town",
    headline: "Custom furniture, kitchen cabinets and solid doors",
    price: 60000,
    unit: "job",
    years: 10,
  },
  {
    name: "Emmanuel Nwosu",
    business: "BrightSpark AC",
    category: "ac_technician",
    city: "calabar",
    area: "unical-area",
    headline: "AC installation, servicing and gas refill",
    price: 18000,
    unit: "job",
    years: 5,
  },
  {
    name: "Grace Ekpo",
    business: "Grace Stitches",
    category: "tailor",
    city: "calabar",
    area: "etta-agbor",
    headline: "Bespoke native wear, agbada and bridal alterations",
    price: 25000,
    unit: "job",
    years: 11,
  },
  {
    name: "Victor Edet",
    business: "Edet Generators",
    category: "generator_repair",
    city: "calabar",
    area: "8-miles",
    headline: "Generator servicing, rewiring and changeover installation",
    price: 15000,
    unit: "job",
    years: 13,
  },
  {
    name: "Blessing Ansa",
    business: "Blessing's Touch",
    category: "hairstylist",
    city: "calabar",
    area: "marian",
    headline: "Braids, frontal installs and children's styling",
    price: 15000,
    unit: "job",
    years: 6,
  },
  {
    name: "Samuel Duke",
    business: "Duke Interiors & Paint",
    category: "painter",
    city: "calabar",
    area: "state-housing",
    headline: "Interior painting, screeding and POP finishing",
    price: 40000,
    unit: "job",
    years: 9,
  },
  {
    name: "Comfort Nsa",
    business: "Comfort Clean Co",
    category: "cleaner",
    city: "calabar",
    area: "satellite-town",
    headline: "Weekly home cleaning and laundry, same team every visit",
    price: 12000,
    unit: "job",
    years: 4,
  },
  {
    name: "Peter Ekanem",
    business: "Ekanem Tiles & Marble",
    category: "tiler",
    city: "calabar",
    area: "calabar-south",
    headline: "Floor and wall tiling, marble cutting and polishing",
    price: 35000,
    unit: "job",
    years: 14,
  },
  {
    name: "Mercy Effiong",
    business: "Mercy Events",
    category: "event_planner",
    city: "calabar",
    area: "marian",
    headline: "Weddings, traditional ceremonies and corporate events",
    price: 150000,
    unit: "job",
    years: 8,
  },
  {
    name: "Isaac Umo",
    business: "Umo Metal Works",
    category: "welder",
    city: "calabar",
    area: "8-miles",
    headline: "Gates, burglary proofing and general metal fabrication",
    price: 55000,
    unit: "job",
    years: 17,
  },
  {
    name: "Hannah Bassey",
    business: "Hannah's Studio",
    category: "photographer",
    city: "calabar",
    area: "state-housing",
    headline: "Newborn, family and graduation sessions",
    price: 45000,
    unit: "day",
    years: 5,
  },
  {
    name: "Daniel Okpo",
    business: "ProMove Logistics",
    category: "mover",
    city: "calabar",
    area: "etta-agbor",
    headline: "House and office moves with careful packing",
    price: 30000,
    unit: "job",
    years: 7,
  },
  {
    name: "Precious Etim",
    business: "Precious Braids",
    category: "hairstylist",
    city: "calabar",
    area: "unical-area",
    headline: "Student-friendly braiding and wig styling",
    price: 8000,
    unit: "job",
    years: 3,
  },
  {
    name: "Kingsley Asuquo",
    business: "Kingsley Plumbing",
    category: "plumber",
    city: "calabar",
    area: "calabar-south",
    headline: "Emergency leaks and pump repairs, seven days a week",
    price: 10000,
    unit: "job",
    years: 9,
  },
  // -------------------------------------------------------------------- Uyo
  {
    name: "Emeka Okafor",
    business: "Emeka Power Solutions",
    category: "electrician",
    city: "uyo",
    area: "ewet-housing",
    headline: "Solar inverters, house wiring and meter upgrades",
    price: 22000,
    unit: "job",
    years: 10,
  },
  {
    name: "Ngozi Eze",
    business: "Ngozi Hair Studio",
    category: "hairstylist",
    city: "uyo",
    area: "aka-road",
    headline: "Wig installation, styling and scalp treatment",
    price: 12000,
    unit: "job",
    years: 7,
  },
  {
    name: "Iniobong Akpan",
    business: "Iniobong Homes",
    category: "cleaner",
    city: "uyo",
    area: "shelter-afrique",
    headline: "Move-in and move-out deep cleaning for short lets",
    price: 18000,
    unit: "job",
    years: 5,
  },
  {
    name: "Chinedu Nnamdi",
    business: "Chuks AC & Cooling",
    category: "ac_technician",
    city: "uyo",
    area: "oron-road",
    headline: "Split AC servicing, installation and cold room repair",
    price: 20000,
    unit: "job",
    years: 8,
  },
  {
    name: "Idorenyin Udo",
    business: "Idy Udo Photo",
    category: "photographer",
    city: "uyo",
    area: "nwaniba-road",
    headline: "Weddings and pre-wedding storytelling, two cameras",
    price: 120000,
    unit: "day",
    years: 12,
  },
  {
    name: "Abasiama Etim",
    business: "Aba's Glam Studio",
    category: "makeup_artist",
    city: "uyo",
    area: "ewet-housing",
    headline: "Bridal, photoshoot and owambe makeup",
    price: 40000,
    unit: "job",
    years: 6,
  },
  {
    name: "Aniefiok Bassey",
    business: "Aniefiok Carpentry",
    category: "carpenter",
    city: "uyo",
    area: "ikot-ekpene-road",
    headline: "Wardrobes, TV consoles and office fit-out",
    price: 70000,
    unit: "job",
    years: 15,
  },
  {
    name: "Tunde Adeyemi",
    business: "Tunde Electricals",
    category: "electrician",
    city: "uyo",
    area: "aka-road",
    headline: "Home wiring and industrial control panels",
    price: 25000,
    unit: "job",
    years: 11,
  },
  {
    name: "Mfon Okon",
    business: "Mfon's Kitchen",
    category: "caterer",
    city: "uyo",
    area: "uniuo-area",
    headline: "Small chops, jollof trays and student catering",
    price: 25000,
    unit: "job",
    years: 4,
  },
  {
    name: "Aisha Ibrahim",
    business: "Aisha's Stitches",
    category: "tailor",
    city: "uyo",
    area: "oron-road",
    headline: "Kaftans, abayas and corporate wear",
    price: 22000,
    unit: "job",
    years: 9,
  },
  {
    name: "Godwin Etim",
    business: "Godwin Plumbing & Pumps",
    category: "plumber",
    city: "uyo",
    area: "shelter-afrique",
    headline: "Borehole pumps, overhead tanks and pipework",
    price: 18000,
    unit: "job",
    years: 13,
  },
  {
    name: "Itoro Akpan",
    business: "Itoro Tiles",
    category: "tiler",
    city: "uyo",
    area: "nwaniba-road",
    headline: "Bathrooms, kitchens and large-format tiles",
    price: 40000,
    unit: "job",
    years: 8,
  },
  {
    name: "Emmanuella Udo",
    business: "Ella Events",
    category: "event_planner",
    city: "uyo",
    area: "ewet-housing",
    headline: "Weddings, conferences and decor with a fixed budget",
    price: 200000,
    unit: "job",
    years: 7,
  },
  {
    name: "Solomon Etim",
    business: "Solomon Welding",
    category: "welder",
    city: "uyo",
    area: "ikot-ekpene-road",
    headline: "Stainless railings, gates and car canopies",
    price: 65000,
    unit: "job",
    years: 16,
  },
  {
    name: "Rebecca Nwankwo",
    business: "Becky's Clean Team",
    category: "cleaner",
    city: "uyo",
    area: "aka-road",
    headline: "Office cleaning contracts and post-party clear-outs",
    price: 15000,
    unit: "job",
    years: 6,
  },
  {
    name: "Victor Akpan",
    business: "Akpan Auto & Generator",
    category: "generator_repair",
    city: "uyo",
    area: "oron-road",
    headline: "Diesel generator overhaul, servicing and parts",
    price: 18000,
    unit: "job",
    years: 14,
  },
  {
    name: "Grace Ita",
    business: "Grace Photography",
    category: "photographer",
    city: "uyo",
    area: "uniuo-area",
    headline: "Graduation, portrait and content-day shoots",
    price: 50000,
    unit: "day",
    years: 4,
  },
  {
    name: "Anselem Okoro",
    business: "Okoro Paint Works",
    category: "painter",
    city: "uyo",
    area: "shelter-afrique",
    headline: "Texture finishes and weather-proof exterior coating",
    price: 45000,
    unit: "job",
    years: 10,
  },
  {
    name: "Peace Etim",
    business: "Peace Movers",
    category: "mover",
    city: "uyo",
    area: "nwaniba-road",
    headline: "Relocations across Uyo, Ikot Ekpene and Calabar",
    price: 35000,
    unit: "job",
    years: 5,
  },
  {
    name: "Christopher Bassey",
    business: "Chris Makeovers",
    category: "makeup_artist",
    city: "uyo",
    area: "nwaniba-road",
    headline: "Editorial makeup and brand content creation",
    price: 30000,
    unit: "job",
    years: 3,
  },
];

const CRAFT: Record<ProfessionalCategory, string> = {
  electrician: "wiring homes and shops",
  plumber: "fixing leaks and fitting bathrooms",
  carpenter: "building furniture that lasts",
  cleaner: "resetting homes and offices",
  painter: "finishing walls properly",
  makeup_artist: "doing bridal and event makeup",
  photographer: "shooting weddings and portraits",
  tailor: "cutting and sewing native wear",
  tiler: "laying floors and walls",
  ac_technician: "servicing and installing ACs",
  generator_repair: "keeping generators running",
  caterer: "cooking for events",
  hairstylist: "styling hair",
  welder: "fabricating gates and railings",
  mover: "moving people's homes safely",
  event_planner: "running events end to end",
};

const SERVICES: Record<
  ProfessionalCategory,
  { name: string; multiplier: number; unit: PriceUnit; duration: number }[]
> = {
  electrician: [
    { name: "Fault finding and repair", multiplier: 0.7, unit: "job", duration: 120 },
    { name: "Full house wiring", multiplier: 4.5, unit: "job", duration: 1440 },
    { name: "Socket and light installation", multiplier: 0.5, unit: "job", duration: 90 },
  ],
  plumber: [
    { name: "Leak repair", multiplier: 0.8, unit: "job", duration: 90 },
    { name: "Overhead tank installation", multiplier: 2.4, unit: "job", duration: 300 },
    { name: "Bathroom fit-out", multiplier: 5, unit: "job", duration: 1440 },
  ],
  carpenter: [
    { name: "Kitchen cabinets", multiplier: 3.2, unit: "job", duration: 2880 },
    { name: "Wardrobe build", multiplier: 2.6, unit: "job", duration: 2160 },
    { name: "Door repair", multiplier: 0.4, unit: "job", duration: 120 },
  ],
  cleaner: [
    { name: "Standard home cleaning", multiplier: 1, unit: "job", duration: 240 },
    { name: "Deep clean", multiplier: 1.8, unit: "job", duration: 360 },
    { name: "Post-construction clean", multiplier: 2.6, unit: "job", duration: 480 },
  ],
  painter: [
    { name: "Room repaint", multiplier: 0.8, unit: "job", duration: 480 },
    { name: "Full apartment paint", multiplier: 3, unit: "job", duration: 2880 },
    { name: "Screeding and POP finishing", multiplier: 1.6, unit: "job", duration: 1440 },
  ],
  makeup_artist: [
    { name: "Bridal makeup", multiplier: 1.4, unit: "job", duration: 120 },
    { name: "Photos shoot glam", multiplier: 1, unit: "job", duration: 90 },
    { name: "Bridesmaids (per person)", multiplier: 0.35, unit: "job", duration: 60 },
  ],
  photographer: [
    { name: "Portrait session", multiplier: 0.6, unit: "day", duration: 180 },
    { name: "Wedding coverage", multiplier: 2.2, unit: "day", duration: 720 },
    { name: "Event coverage", multiplier: 1.3, unit: "day", duration: 480 },
  ],
  tailor: [
    { name: "Native wear (2-piece)", multiplier: 0.9, unit: "job", duration: 720 },
    { name: "Agbada set", multiplier: 1.8, unit: "job", duration: 1440 },
    { name: "Alterations", multiplier: 0.3, unit: "job", duration: 240 },
  ],
  tiler: [
    { name: "Bathroom tiling", multiplier: 1, unit: "job", duration: 1440 },
    { name: "Living room floor", multiplier: 1.6, unit: "job", duration: 2160 },
    { name: "Marble polishing", multiplier: 0.7, unit: "job", duration: 480 },
  ],
  ac_technician: [
    { name: "AC servicing", multiplier: 0.6, unit: "job", duration: 90 },
    { name: "AC installation", multiplier: 1.2, unit: "job", duration: 180 },
    { name: "Gas refill", multiplier: 0.8, unit: "job", duration: 60 },
  ],
  generator_repair: [
    { name: "Generator servicing", multiplier: 0.7, unit: "job", duration: 120 },
    { name: "Fault diagnosis and repair", multiplier: 1.2, unit: "job", duration: 180 },
    { name: "Changeover installation", multiplier: 2, unit: "job", duration: 240 },
  ],
  caterer: [
    { name: "Small chops tray", multiplier: 0.4, unit: "job", duration: 240 },
    { name: "Jollof and protein tray", multiplier: 0.6, unit: "job", duration: 300 },
    { name: "Full event catering (per 50 guests)", multiplier: 2.4, unit: "job", duration: 720 },
  ],
  hairstylist: [
    { name: "Braids", multiplier: 1, unit: "job", duration: 240 },
    { name: "Wig installation", multiplier: 1.4, unit: "job", duration: 180 },
    { name: "Wash and treatment", multiplier: 0.4, unit: "job", duration: 75 },
  ],
  welder: [
    { name: "Gate fabrication", multiplier: 2.6, unit: "job", duration: 2880 },
    { name: "Burglary proofing", multiplier: 1.4, unit: "job", duration: 1440 },
    { name: "On-site welding repair", multiplier: 0.5, unit: "job", duration: 120 },
  ],
  mover: [
    { name: "1-bedroom move", multiplier: 1, unit: "job", duration: 300 },
    { name: "3-bedroom move", multiplier: 2, unit: "job", duration: 600 },
    { name: "Office relocation", multiplier: 3, unit: "job", duration: 720 },
  ],
  event_planner: [
    { name: "Wedding coordination", multiplier: 1, unit: "job", duration: 2880 },
    { name: "Traditional ceremony", multiplier: 0.75, unit: "job", duration: 1440 },
    { name: "Corporate event", multiplier: 0.6, unit: "job", duration: 720 },
  ],
};

const FIRST_NAMES = new Set(SEEDS.map((seed) => seed.name.split(" ")[0]));

function verificationFor(rng: ReturnType<typeof createRng>, years: number): VerificationLevel[] {
  const levels: VerificationLevel[] = ["phone"];
  if (rng.chance(0.85)) levels.push("identity");
  if (rng.chance(0.45)) levels.push("business");
  if (rng.chance(years >= 8 ? 0.5 : 0.25)) levels.push("category");
  if (rng.chance(0.3)) levels.push("field");
  return levels;
}

function buildProfessionals(): Professional[] {
  const rng = createRng(20_261_106);
  const nextId = createIdFactory(9_001_337);
  const now = DEMO_NOW;
  const portraitOf = createPortraitPicker();

  return SEEDS.map((seed, index) => {
    const area = AREAS.find((candidate) => candidate.slug === seed.area);
    const city = CITIES.find((candidate) => candidate.slug === seed.city);
    if (!area || !city) throw new Error(`Unknown area/city for ${seed.name}`);

    const firstName = seed.name.split(" ")[0] ?? seed.name;
    const isAvailable = rng.chance(0.82);
    const years = seed.years;
    const reviewCount = rng.int(9, 40) + years * rng.int(2, 7);
    const rating = Math.min(
      5,
      Math.round((4.1 + rng.float(0, 0.9) - (years < 4 ? 0.1 : 0)) * 10) / 10,
    );
    const baseKobo = seed.price * 100;
    const integrity = Math.min(97, 52 + Math.round(years * 1.6) + rng.int(0, 12));
    const id = nextId();

    const services: Service[] = SERVICES[seed.category].map((template) => ({
      id: nextId(),
      professional_id: id,
      name: template.name,
      description: `${template.name} by ${seed.business ?? seed.name}, covering ${area.name} and nearby streets.`,
      price_kobo: Math.max(5_000, Math.round((baseKobo * template.multiplier) / 500) * 500),
      price_unit: template.unit,
      duration_minutes: template.duration,
    }));

    return {
      id,
      slug: `${slugify(seed.name)}-${seed.category.replace(/_/g, "-")}-${index + 1}`,
      display_name: seed.name,
      business_name: seed.business ?? null,
      headline: seed.headline,
      bio: `${firstName} has spent ${years} years ${CRAFT[seed.category]} around ${area.name}${
        seed.city === "calabar" ? ", Calabar" : ", Uyo"
      }. ${
        seed.business
          ? `${seed.business} takes on jobs of every size and quotes before starting.`
          : "Works directly with clients and quotes before starting."
      } Payment through Proximart Pay is welcome and covered by the Resolution Centre.`,
      category: seed.category,
      city_id: city.id,
      area_id: area.id,
      // Illustrated portraits, never unlicensed photos; see media.ts.
      avatar_url: portraitOf(seed.name),
      rating,
      review_count: reviewCount,
      jobs_completed: Math.round(reviewCount * rng.float(1.4, 2.6)),
      starting_price_kobo: baseKobo,
      price_unit: seed.unit,
      verification: verificationFor(rng, years),
      integrity_score: integrity,
      response_time_minutes: rng.pick([5, 10, 15, 20, 30, 45, 60, 90]),
      years_experience: years,
      languages: rng.chance(0.5) ? ["English", "Efik", "Ibibio"] : ["English", "Pidgin"],
      is_available: isAvailable,
      is_demo: true,
      created_at: daysFrom(now, -rng.int(30, 700)),
      services,
      // Detail-page trust: a portfolio, fixed-price packages, the week ahead and
      // the two percentages that tell you whether people come back.
      portfolio: workArt(seed.category).map((url, position) => ({
        url,
        alt: imageAlt(position === 0 ? "Finished work" : "On the job", `${seed.name}, ${area.name}`),
        width: 1200,
        height: 800,
      })),
      packages: services.slice(0, 2).map((service, position) => ({
        id: nextId(),
        name: position === 0 ? `${service.name} — standard` : `${service.name} — same day`,
        description:
          position === 0
            ? "Materials agreed before starting. Two-week correction window."
            : "Arrives within three hours. A call-out fee applies after 8pm.",
        price_kobo: Math.round((service.price_kobo * (position === 0 ? 1 : 1.35)) / 500) * 500,
        includes:
          position === 0
            ? ["Inspection", "Labour", "Clean-up"]
            : ["Same-day arrival", "Inspection", "Labour", "Clean-up"],
      })),
      availability: (["mon", "tue", "wed", "thu", "fri", "sat", "sun"] as const).map((day) => ({
        day,
        from: day === "sun" && rng.chance(0.5) ? null : rng.pick(["07:00", "08:00", "09:00"]),
        to: day === "sun" && rng.chance(0.5) ? null : rng.pick(["17:00", "18:00", "19:00"]),
      })),
      response_rate_percent: rng.int(72, 99),
      repeat_customer_percent: rng.int(24, 68),
      member_since: daysFrom(now, -rng.int(120, 900)),
      latitude: coordsForArea(area.slug, seed.city, `${seed.name}-${area.slug}`).lat,
      longitude: coordsForArea(area.slug, seed.city, `${seed.name}-${area.slug}`).lng,
    };
  });
}

export const PROFESSIONALS: Professional[] = buildProfessionals();

export const PROFESSIONAL_COUNT = PROFESSIONALS.length;

/** A stable lookup used by other seed files (bookings, reviews, conversations). */
export function professionalsByCategory(category: ProfessionalCategory): Professional[] {
  return PROFESSIONALS.filter((professional) => professional.category === category);
}

export { FIRST_NAMES };

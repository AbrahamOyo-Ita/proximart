import type { Product, Store, StoreCategory, UsedItem, VerificationLevel } from "@proximart/shared";
import { AREAS, CITIES } from "./geo";
import { COVERS } from "../media";
import { createIdFactory, createRng, daysFrom, slugify } from "../random";

/**
 * Twelve stores and sixty products (44 new, 16 pre-owned) plus twenty
 * individual used listings. Prices are Calabar/Uyo street prices in naira,
 * converted to kobo once at the bottom of each record.
 */

type StoreSeed = {
  name: string;
  tagline: string;
  description: string;
  category: StoreCategory;
  city: "calabar" | "uyo";
  area: string;
  opens: string;
  closes: string;
  deliveryFee: number;
};

const STORE_SEEDS: StoreSeed[] = [
  {
    name: "Zee's Fragrance Room",
    tagline: "Oud, bakhoor and designer oils, decanted fresh",
    description:
      "A small fragrance shop in Ewet Housing with a tester for everything on the shelf. Oils are decanted after you pay, so nothing has been opened and sitting.",
    category: "perfumes",
    city: "uyo",
    area: "ewet-housing",
    opens: "09:00",
    closes: "20:00",
    deliveryFee: 1500,
  },
  {
    name: "Calabar Oud & Co",
    tagline: "Middle Eastern perfumes with same-day delivery in Calabar",
    description:
      "Family-run perfume counter at Marian since 2016. Ask for the sampler set if you are buying a gift.",
    category: "perfumes",
    city: "calabar",
    area: "marian",
    opens: "08:30",
    closes: "19:30",
    deliveryFee: 1200,
  },
  {
    name: "Ankara & Co",
    tagline: "Fabric, ready-to-wear and tailoring under one roof",
    description:
      "Aka Road fabric shop with a sewing room upstairs. Buy the material, get measured, collect in four days.",
    category: "fashion",
    city: "uyo",
    area: "aka-road",
    opens: "08:00",
    closes: "19:00",
    deliveryFee: 2000,
  },
  {
    name: "Marian Fabrics",
    tagline: "Ankara, lace and aso-oke by the yard",
    description:
      "Three generations of fabric traders in Marian Market. Bulk discounts for wedding parties.",
    category: "fashion",
    city: "calabar",
    area: "marian",
    opens: "07:30",
    closes: "18:30",
    deliveryFee: 1000,
  },
  {
    name: "Sole House Uyo",
    tagline: "Sneakers, loafers and palm slippers that fit properly",
    description:
      "Oron Road shoe shop with sizes 38 to 47 on display. Try before you pay, exchange within three days.",
    category: "shoes",
    city: "uyo",
    area: "oron-road",
    opens: "09:00",
    closes: "20:00",
    deliveryFee: 1500,
  },
  {
    name: "Kickz & Kicks",
    tagline: "Street sneakers and school shoes in Calabar",
    description:
      "Etta Agbor shop known for not selling fake — every pair comes with the box and an authenticity card.",
    category: "shoes",
    city: "calabar",
    area: "etta-agbor",
    opens: "09:00",
    closes: "20:30",
    deliveryFee: 1200,
  },
  {
    name: "Bag Bar Calabar",
    tagline: "Work bags, travel luggage and evening purses",
    description:
      "Calabar South bag shop. Leather repairs and zip replacement done in-house within two days.",
    category: "bags",
    city: "calabar",
    area: "calabar-south",
    opens: "09:00",
    closes: "19:00",
    deliveryFee: 1000,
  },
  {
    name: "Uyo Gadget Hub",
    tagline: "Phones, power banks and chargers with real warranties",
    description:
      "Ewet Housing gadget store. Every item is tested in front of you and carries a six-month shop warranty.",
    category: "electronics",
    city: "uyo",
    area: "ewet-housing",
    opens: "08:30",
    closes: "20:00",
    deliveryFee: 2000,
  },
  {
    name: "PowerLine Electronics",
    tagline: "Inverters, fans and home appliances, installed",
    description:
      "8 Miles showroom with installation included on fans, TVs and inverters inside Calabar.",
    category: "electronics",
    city: "calabar",
    area: "8-miles",
    opens: "08:00",
    closes: "19:30",
    deliveryFee: 2500,
  },
  {
    name: "Amaka Home Essentials",
    tagline: "Bedding, curtains and kitchenware for new homes",
    description:
      "Satellite Town home store. Popular with people moving into a new flat — ask for the starter bundle.",
    category: "home",
    city: "calabar",
    area: "satellite-town",
    opens: "08:30",
    closes: "19:00",
    deliveryFee: 1500,
  },
  {
    name: "Glow Naturals",
    tagline: "Shea butter, black soap and oils, made in Akwa Ibom",
    description:
      "Shelter Afrique beauty shop sourcing from women's cooperatives in Ikot Ekpene. Refill your own jar for a discount.",
    category: "beauty",
    city: "uyo",
    area: "shelter-afrique",
    opens: "09:00",
    closes: "19:00",
    deliveryFee: 1000,
  },
  {
    name: "Mama Eka Groceries",
    tagline: "Garri, palm oil and peppers from the village, weekly",
    description:
      "State Housing grocery run by Mama Eka herself. Fresh stock arrives every Tuesday and Friday morning.",
    category: "groceries",
    city: "calabar",
    area: "state-housing",
    opens: "07:00",
    closes: "18:00",
    deliveryFee: 800,
  },
];

type ProductSeed = {
  store: string;
  category: StoreCategory;
  name: string;
  /** Naira. */
  price: number;
  compareAt?: number;
  condition?: "new" | "used";
  stock?: number;
  description: string;
  tags: string[];
};

const PRODUCT_SEEDS: ProductSeed[] = [
  // Zee's Fragrance Room (Uyo)
  {
    store: "Zee's Fragrance Room",
    category: "perfumes",
    name: "Oud Royal 100ml",
    price: 18500,
    compareAt: 22000,
    description:
      "Warm oud with a vanilla base that settles after twenty minutes. Long-wearing in Uyo heat; two sprays is enough.",
    tags: ["oud", "unisex", "long lasting"],
  },
  {
    store: "Zee's Fragrance Room",
    category: "perfumes",
    name: "Bakhoor Gift Set (3 pieces)",
    price: 24000,
    description:
      "Three bakhoor blends with a small burner, boxed for gifting. Popular for house-warmings and new babies.",
    tags: ["bakhoor", "gift", "home"],
  },
  {
    store: "Zee's Fragrance Room",
    category: "perfumes",
    name: "Shea & Amber Body Oil 200ml",
    price: 7500,
    description: "Light body oil for after-bath use. Non-greasy, faint amber scent.",
    tags: ["body oil", "shea", "everyday"],
  },
  {
    store: "Zee's Fragrance Room",
    category: "perfumes",
    name: "Designer Oil Sampler (5 × 6ml)",
    price: 12000,
    compareAt: 15000,
    description:
      "Five decanted designer-inspired oils in roll-ons. The easiest way to find what suits you before buying a full bottle.",
    tags: ["sampler", "roll-on", "gift"],
  },
  {
    store: "Zee's Fragrance Room",
    category: "perfumes",
    name: "Vanilla Musk Perfume Oil 30ml",
    price: 9800,
    description: "Soft vanilla musk, alcohol-free, and safe on sensitive skin.",
    tags: ["vanilla", "alcohol free"],
  },
  // Calabar Oud & Co
  {
    store: "Calabar Oud & Co",
    category: "perfumes",
    name: "Amber Nights Eau de Parfum 50ml",
    price: 16000,
    compareAt: 19500,
    description:
      "Amber, cardamom and a little smoke. A good evening scent that still reads clean in daytime.",
    tags: ["amber", "evening"],
  },
  {
    store: "Calabar Oud & Co",
    category: "perfumes",
    name: "Fresh Citrus Cologne 100ml",
    price: 11000,
    description: "Sharp citrus opening for hot afternoons. Comes in a spray bottle with a cap.",
    tags: ["citrus", "fresh"],
  },
  {
    store: "Calabar Oud & Co",
    category: "perfumes",
    name: "Oud Mubakhar 60ml",
    price: 27500,
    description: "Smoky oud, decanted to order. Allow a week if you want it gift-wrapped.",
    tags: ["oud", "smoky", "premium"],
  },
  {
    store: "Calabar Oud & Co",
    category: "perfumes",
    name: "Rose Attar 12ml",
    price: 13500,
    description: "Concentrated rose attar in a glass roll-on. Two dabs on the wrist lasts the day.",
    tags: ["rose", "attar", "roll-on"],
  },
  {
    store: "Calabar Oud & Co",
    category: "perfumes",
    name: "Car Diffuser & Refill",
    price: 6500,
    description: "Clip-on diffuser with one refill. Keeps a car smelling new for about six weeks.",
    tags: ["car", "diffuser"],
  },
  // Ankara & Co (Uyo)
  {
    store: "Ankara & Co",
    category: "fashion",
    name: "Premium Ankara (6 yards)",
    price: 22000,
    description:
      "Wax-print cotton, six yards, colour-fast after washing. Enough for a two-piece and a matching bag.",
    tags: ["ankara", "fabric", "6 yards"],
  },
  {
    store: "Ankara & Co",
    category: "fashion",
    name: "Ready-to-wear Kaftan",
    price: 28000,
    compareAt: 34000,
    description: "Cotton kaftan with side slits and a mandarin collar. Sizes M to XXL on the rail.",
    tags: ["kaftan", "men", "ready to wear"],
  },
  {
    store: "Ankara & Co",
    category: "fashion",
    name: "Aso-Oke Head Tie",
    price: 9500,
    description: "Handwoven aso-oke gele, stiff enough to hold a tall tie without starch.",
    tags: ["aso-oke", "gele", "traditional"],
  },
  {
    store: "Ankara & Co",
    category: "fashion",
    name: "Lace Fabric (5 yards)",
    price: 38000,
    description:
      "Swiss-style lace with matching trim. Order before Wednesday for weekend collection.",
    tags: ["lace", "wedding", "fabric"],
  },
  {
    store: "Ankara & Co",
    category: "fashion",
    name: "Pre-owned Denim Jacket",
    price: 12000,
    compareAt: 18000,
    condition: "used",
    stock: 1,
    description:
      "Thrifted Levi's-style denim, size L, washed and pressed in-store. One piece only.",
    tags: ["thrift", "denim", "unisex"],
  },
  // Marian Fabrics (Calabar)
  {
    store: "Marian Fabrics",
    category: "fashion",
    name: "Ankara Off-Cuts Bundle (10 pieces)",
    price: 8500,
    description:
      "Ten mixed off-cuts, each at least one yard. Good for bags, head ties and children's wear.",
    tags: ["ankara", "off-cuts", "bundle"],
  },
  {
    store: "Marian Fabrics",
    category: "fashion",
    name: "Hollandais Wax (6 yards)",
    price: 32000,
    compareAt: 36000,
    description: "Genuine Hollandais wax, six yards. Holds colour after repeated washing.",
    tags: ["wax", "premium", "6 yards"],
  },
  {
    store: "Marian Fabrics",
    category: "fashion",
    name: "Bridal Satin (4 yards)",
    price: 26000,
    description: "Heavy bridal satin with a soft sheen. Matches our ivory and champagne shades.",
    tags: ["bridal", "satin"],
  },
  {
    store: "Marian Fabrics",
    category: "fashion",
    name: "Cotton Voile (5 yards)",
    price: 14000,
    description: "Breathable cotton voile for the hot season. Slightly sheer, line it for dresses.",
    tags: ["cotton", "voile", "light"],
  },
  {
    store: "Marian Fabrics",
    category: "fashion",
    name: "Pre-owned Sewing Machine",
    price: 65000,
    compareAt: 95000,
    condition: "used",
    stock: 1,
    description:
      "Butterfly straight-stitch machine, serviced and tested. Ideal for a starter tailoring setup.",
    tags: ["thrift", "sewing", "equipment"],
  },
  // Sole House Uyo
  {
    store: "Sole House Uyo",
    category: "shoes",
    name: "Everyday Leather Sneakers",
    price: 32000,
    compareAt: 40000,
    description: "Soft leather sneakers with a cushioned insole. Sizes 39 to 46 in stock.",
    tags: ["sneakers", "leather", "unisex"],
  },
  {
    store: "Sole House Uyo",
    category: "shoes",
    name: "Palm Slippers (Handmade)",
    price: 12000,
    description: "Hand-stitched palm slippers from Ikot Ekpene. They soften after a week of wear.",
    tags: ["slippers", "handmade", "local"],
  },
  {
    store: "Sole House Uyo",
    category: "shoes",
    name: "Oxford Dress Shoes",
    price: 45000,
    description: "Polished oxfords for court, church and weddings. Free shoe-horn with every pair.",
    tags: ["formal", "oxford", "men"],
  },
  {
    store: "Sole House Uyo",
    category: "shoes",
    name: "Block Heels",
    price: 26000,
    compareAt: 31000,
    description: "Comfortable 3-inch block heels — the kind you can stand in for a whole event.",
    tags: ["heels", "women", "event"],
  },
  {
    store: "Sole House Uyo",
    category: "shoes",
    name: "Pre-owned Air Max (size 43)",
    price: 38000,
    compareAt: 85000,
    condition: "used",
    stock: 1,
    description: "Barely worn, sole still clean. Bought abroad, one pair only, no box.",
    tags: ["thrift", "sneakers", "size 43"],
  },
  // Kickz & Kicks (Calabar)
  {
    store: "Kickz & Kicks",
    category: "shoes",
    name: "Canvas Low Tops",
    price: 18000,
    description: "Classic canvas lows, rubber sole, machine washable. Comes with spare laces.",
    tags: ["canvas", "sneakers", "casual"],
  },
  {
    store: "Kickz & Kicks",
    category: "shoes",
    name: "School Shoes (Black)",
    price: 15000,
    description: "Hard-wearing black school shoes that survive a full term. Sizes 32 to 42.",
    tags: ["school", "kids", "black"],
  },
  {
    store: "Kickz & Kicks",
    category: "shoes",
    name: "Football Boots",
    price: 24000,
    compareAt: 28000,
    description: "Firm-ground boots, lightweight upper. Popular with the UNICAL league teams.",
    tags: ["football", "sport", "boots"],
  },
  {
    store: "Kickz & Kicks",
    category: "shoes",
    name: "Slippers (Unisex)",
    price: 6500,
    description: "Everyday rubber slippers, sizes 38 to 45. Buy two and get free delivery.",
    tags: ["slippers", "everyday", "cheap"],
  },
  {
    store: "Kickz & Kicks",
    category: "shoes",
    name: "Chunky Dad Sneakers",
    price: 36000,
    description:
      "Heavy sole, breathable mesh. True to size, but go up half if you wear thick socks.",
    tags: ["sneakers", "chunky", "street"],
  },
  // Bag Bar Calabar
  {
    store: "Bag Bar Calabar",
    category: "bags",
    name: "Leather Work Tote",
    price: 42000,
    compareAt: 52000,
    description: "Fits a 15-inch laptop, a notebook and a water bottle. Reinforced base.",
    tags: ["tote", "work", "leather"],
  },
  {
    store: "Bag Bar Calabar",
    category: "bags",
    name: "Travel Cabin Luggage",
    price: 58000,
    description:
      "Cabin-size hard shell with a TSA lock. Airline-carry compliant for local flights.",
    tags: ["luggage", "travel", "cabin"],
  },
  {
    store: "Bag Bar Calabar",
    category: "bags",
    name: "Evening Clutch",
    price: 18500,
    description: "Satin clutch with a detachable chain. Fits a phone, powder and keys.",
    tags: ["clutch", "evening", "women"],
  },
  {
    store: "Bag Bar Calabar",
    category: "bags",
    name: "School Backpack",
    price: 16000,
    description:
      "Padded straps, two bottle pockets, water-resistant base. Survives primary school.",
    tags: ["backpack", "school", "kids"],
  },
  {
    store: "Bag Bar Calabar",
    category: "bags",
    name: "Pre-owned Designer Handbag",
    price: 75000,
    compareAt: 210000,
    condition: "used",
    stock: 1,
    description:
      "Authenticated pre-owned handbag with dust bag. Light wear on the handle, photographed honestly.",
    tags: ["thrift", "designer", "authenticated"],
  },
  // Uyo Gadget Hub
  {
    store: "Uyo Gadget Hub",
    category: "electronics",
    name: "20,000mAh Power Bank",
    price: 28000,
    compareAt: 35000,
    description: "Fast-charges two phones at once. Real capacity tested in-store before purchase.",
    tags: ["power bank", "charging", "travel"],
  },
  {
    store: "Uyo Gadget Hub",
    category: "electronics",
    name: "Bluetooth Speaker (Waterproof)",
    price: 35000,
    description: "Loud enough for a small compound, waterproof enough for the pool side.",
    tags: ["speaker", "bluetooth", "audio"],
  },
  {
    store: "Uyo Gadget Hub",
    category: "electronics",
    name: "Rechargeable Standing Fan",
    price: 68000,
    compareAt: 78000,
    description: "Runs six hours on a charge with three speeds. Popular during power cuts.",
    tags: ["fan", "rechargeable", "home"],
  },
  {
    store: "Uyo Gadget Hub",
    category: "electronics",
    name: "USB-C Fast Charger 65W",
    price: 18500,
    description: "Charges a laptop or two phones. Comes with a braided cable.",
    tags: ["charger", "usb-c", "laptop"],
  },
  {
    store: "Uyo Gadget Hub",
    category: "electronics",
    name: "Pre-owned iPhone 12 (128GB)",
    price: 385000,
    compareAt: 520000,
    condition: "used",
    stock: 1,
    description:
      "Battery health 88%, no cracks, comes with a charger. Tested and screen-checked in front of you.",
    tags: ["thrift", "iphone", "phone"],
  },
  // PowerLine Electronics (Calabar)
  {
    store: "PowerLine Electronics",
    category: "electronics",
    name: "1.5KVA Inverter",
    price: 265000,
    compareAt: 310000,
    description: "Pure sine wave inverter with installation inside Calabar included in the price.",
    tags: ["inverter", "power", "installation"],
  },
  {
    store: "PowerLine Electronics",
    category: "electronics",
    name: "32-inch Smart TV",
    price: 145000,
    description: "Fits a small parlour, has Netflix and YouTube built in. Wall bracket included.",
    tags: ["tv", "smart", "home"],
  },
  {
    store: "PowerLine Electronics",
    category: "electronics",
    name: "Electric Kettle 1.8L",
    price: 15500,
    description: "Stainless steel, auto shut-off. Boils in under five minutes.",
    tags: ["kettle", "kitchen", "everyday"],
  },
  {
    store: "PowerLine Electronics",
    category: "electronics",
    name: "Solar Panel 200W",
    price: 95000,
    description: "Monocrystalline panel with mounting brackets. Pair with a 1.5KVA inverter.",
    tags: ["solar", "panel", "power"],
  },
  {
    store: "PowerLine Electronics",
    category: "electronics",
    name: "Pre-owned Generator 2.5KVA",
    price: 165000,
    compareAt: 260000,
    condition: "used",
    stock: 1,
    description:
      "Serviced last month, new oil and plug. Sold because the owner moved to solar. Test run before you pay.",
    tags: ["thrift", "generator", "power"],
  },
  // Amaka Home Essentials (Calabar)
  {
    store: "Amaka Home Essentials",
    category: "home",
    name: "Cotton Bedsheet Set (4 pieces)",
    price: 24000,
    compareAt: 29000,
    description: "One duvet cover, one fitted sheet and two pillowcases. Fits a standard 6×6 bed.",
    tags: ["bedding", "cotton", "home"],
  },
  {
    store: "Amaka Home Essentials",
    category: "home",
    name: "Blackout Curtains (Pair)",
    price: 32000,
    description: "Blocks afternoon sun and keeps a room cooler. Includes hooks and tiebacks.",
    tags: ["curtains", "blackout", "home"],
  },
  {
    store: "Amaka Home Essentials",
    category: "home",
    name: "Non-stick Cookware Set (5 pieces)",
    price: 38000,
    description: "Suitable for electric and gas cookers. Wooden spoons included.",
    tags: ["cookware", "kitchen", "set"],
  },
  {
    store: "Amaka Home Essentials",
    category: "home",
    name: "Storage Jars (Set of 6)",
    price: 9500,
    description: "Airtight jars for garri, beans and rice. Keeps weevils out in the rainy season.",
    tags: ["storage", "kitchen", "jars"],
  },
  {
    store: "Amaka Home Essentials",
    category: "home",
    name: "Pre-owned Bookshelf",
    price: 28000,
    compareAt: 45000,
    condition: "used",
    stock: 1,
    description: "Solid wood shelf, five tiers, minor scuffs on one side. Collection only.",
    tags: ["thrift", "furniture", "shelf"],
  },
  // Glow Naturals (Uyo)
  {
    store: "Glow Naturals",
    category: "beauty",
    name: "Raw Shea Butter 500g",
    price: 6500,
    description:
      "Unrefined shea butter from Ikot Ekpene cooperatives. Bring your jar for a refill discount.",
    tags: ["shea", "natural", "skincare"],
  },
  {
    store: "Glow Naturals",
    category: "beauty",
    name: "African Black Soap Bar",
    price: 2500,
    description: "Traditional black soap for face and body. Slightly drying — follow with shea.",
    tags: ["black soap", "natural", "face"],
  },
  {
    store: "Glow Naturals",
    category: "beauty",
    name: "Hair Growth Oil 100ml",
    price: 5500,
    compareAt: 7000,
    description:
      "Castor, rosemary and coconut oil blend. Apply to the scalp two or three times a week.",
    tags: ["hair", "oil", "growth"],
  },
  {
    store: "Glow Naturals",
    category: "beauty",
    name: "Cocoa Butter Body Cream",
    price: 4800,
    description: "Thick cream for dry skin and stretch marks. Unscented, so it layers well.",
    tags: ["cocoa", "body", "cream"],
  },
  {
    store: "Glow Naturals",
    category: "beauty",
    name: "Essential Oil Set (4 × 10ml)",
    price: 12500,
    description: "Tea tree, lavender, eucalyptus and lemongrass. For diffusers and DIY blends.",
    tags: ["essential oil", "set", "gift"],
  },
  // Mama Eka Groceries (Calabar)
  {
    store: "Mama Eka Groceries",
    category: "groceries",
    name: "Garri (Ijebu) 5kg",
    price: 8500,
    description: "Fresh Ijebu garri, sieved fine. Sold in a sealed bag, not a market sack.",
    tags: ["garri", "staple", "5kg"],
  },
  {
    store: "Mama Eka Groceries",
    category: "groceries",
    name: "Palm Oil 5 litres",
    price: 18500,
    compareAt: 21000,
    description: "Deep red palm oil from Cross River villages, decanted into a 5-litre jerry can.",
    tags: ["palm oil", "cooking", "5 litres"],
  },
  {
    store: "Mama Eka Groceries",
    category: "groceries",
    name: "Atarodo Pepper Mix 1kg",
    price: 4500,
    description:
      "Blended pepper, onion and tomato base. Freeze what you will not use in three days.",
    tags: ["pepper", "stew", "fresh"],
  },
  {
    store: "Mama Eka Groceries",
    category: "groceries",
    name: "Local Honey 1 litre",
    price: 12000,
    description:
      "Raw honey from Bekwarra, not cut with syrup. Crystallises in the cold — that is normal.",
    tags: ["honey", "raw", "local"],
  },
  {
    store: "Mama Eka Groceries",
    category: "groceries",
    name: "Smoked Catfish (Pack of 5)",
    price: 9500,
    description: "Oven-smoked catfish, cleaned and ready for soup. Packed the same morning.",
    tags: ["fish", "protein", "smoked"],
  },
];

type UsedSeed = {
  seller: string;
  title: string;
  category: StoreCategory;
  city: "calabar" | "uyo";
  area: string;
  price: number;
  grade: "like-new" | "good" | "fair";
  negotiable: boolean;
  description: string;
};

const USED_SEEDS: UsedSeed[] = [
  {
    seller: "Okon Effiong",
    title: "Hisense 43-inch TV",
    category: "electronics",
    city: "calabar",
    area: "satellite-town",
    price: 120000,
    grade: "good",
    negotiable: true,
    description:
      "Used for two years in a parlour, no dead pixels. Selling because I bought a bigger one.",
  },
  {
    seller: "Blessing Udo",
    title: "Baby Cot with Mattress",
    category: "home",
    city: "calabar",
    area: "state-housing",
    price: 45000,
    grade: "like-new",
    negotiable: false,
    description: "Bought last December, used for five months. Mattress still firm, no stains.",
  },
  {
    seller: "Ifeanyi Okafor",
    title: "MacBook Air M1 (256GB)",
    category: "electronics",
    city: "uyo",
    area: "ewet-housing",
    price: 620000,
    grade: "good",
    negotiable: true,
    description:
      "Battery cycle count 210. Small scratch on the lid, screen perfect. Charger included.",
  },
  {
    seller: "Ekaette Nsa",
    title: "Wedding Gown (Size 10)",
    category: "fashion",
    city: "calabar",
    area: "marian",
    price: 180000,
    grade: "like-new",
    negotiable: true,
    description:
      "Worn once for the reception, dry-cleaned and boxed. Alterations possible at your tailor.",
  },
  {
    seller: "Aniekan Umo",
    title: "Office Desk (Solid Wood)",
    category: "home",
    city: "uyo",
    area: "aka-road",
    price: 55000,
    grade: "good",
    negotiable: true,
    description:
      "Sturdy desk with two drawers. Pick-up only from Aka Road — I can help you load it.",
  },
  {
    seller: "Peace Etim",
    title: "Toyota Corolla 2009",
    category: "electronics",
    city: "uyo",
    area: "ikot-ekpene-road",
    price: 4200000,
    grade: "fair",
    negotiable: true,
    description:
      "Registered, papers complete, AC working. Body has a dent on the rear door. Serious buyers only.",
  },
  {
    seller: "Daniel Okpo",
    title: "Dining Set (6 chairs)",
    category: "home",
    city: "calabar",
    area: "8-miles",
    price: 95000,
    grade: "good",
    negotiable: false,
    description:
      "Solid dining set, six chairs, one chair needs re-gluing. Moving abroad, must sell.",
  },
  {
    seller: "Ngozi Eze",
    title: "Professional Hair Dryer",
    category: "beauty",
    city: "uyo",
    area: "aka-road",
    price: 48000,
    grade: "good",
    negotiable: true,
    description: "Salon-grade dryer, used in my studio. Serviced in September, works perfectly.",
  },
  {
    seller: "Samuel Duke",
    title: "Air Compressor 50L",
    category: "electronics",
    city: "calabar",
    area: "state-housing",
    price: 110000,
    grade: "fair",
    negotiable: true,
    description:
      "Works but the pressure gauge is faulty. Good for spraying if you know the machine.",
  },
  {
    seller: "Comfort Nsa",
    title: "Washing Machine 7kg",
    category: "home",
    city: "calabar",
    area: "satellite-town",
    price: 135000,
    grade: "good",
    negotiable: true,
    description: "Front-load, spins well. Bought in 2023, receipt available. No leaks.",
  },
  {
    seller: "Chinedu Nnamdi",
    title: "Split AC 1.5HP",
    category: "electronics",
    city: "uyo",
    area: "oron-road",
    price: 165000,
    grade: "good",
    negotiable: true,
    description: "Removed from a shop I closed down. Gas refilled last month. Installation extra.",
  },
  {
    seller: "Aisha Ibrahim",
    title: "Mannequin (Full Body)",
    category: "fashion",
    city: "uyo",
    area: "oron-road",
    price: 25000,
    grade: "like-new",
    negotiable: false,
    description:
      "Fabric-covered mannequin from my shop. Clean, no chips. Ideal for a tailor starting up.",
  },
  {
    seller: "Godwin Etim",
    title: "Water Pump 1HP",
    category: "electronics",
    city: "uyo",
    area: "shelter-afrique",
    price: 42000,
    grade: "fair",
    negotiable: true,
    description:
      "Still pumps well but the starter box needs replacing. Sell as-is, price reflects it.",
  },
  {
    seller: "Mercy Effiong",
    title: "Chiavari Chairs (40 pieces)",
    category: "home",
    city: "calabar",
    area: "marian",
    price: 240000,
    grade: "good",
    negotiable: true,
    description: "Gold chiavari chairs from my event stock. Some cushions faded. Sold as a set.",
  },
  {
    seller: "Abasiama Etim",
    title: "Makeup Vanity Mirror",
    category: "beauty",
    city: "uyo",
    area: "ewet-housing",
    price: 38000,
    grade: "like-new",
    negotiable: false,
    description: "LED ring mirror with three light settings. Original box, barely used.",
  },
  {
    seller: "Tunde Adeyemi",
    title: "Industrial Fan",
    category: "home",
    city: "uyo",
    area: "aka-road",
    price: 65000,
    grade: "good",
    negotiable: true,
    description: "Heavy-duty standing fan from my workshop. Noisy but moves serious air.",
  },
  {
    seller: "Grace Ita",
    title: "Canon 700D with 18-55mm Lens",
    category: "electronics",
    city: "uyo",
    area: "uniuo-area",
    price: 210000,
    grade: "good",
    negotiable: true,
    description: "My first camera, still sharp. Shutter count around 40k. Two batteries and a bag.",
  },
  {
    seller: "Isaac Umo",
    title: "Welding Machine 200A",
    category: "electronics",
    city: "calabar",
    area: "8-miles",
    price: 75000,
    grade: "fair",
    negotiable: true,
    description: "Works, but the earth cable should be replaced. I can test it in front of you.",
  },
  {
    seller: "Mfon Okon",
    title: "Chest Freezer 200L",
    category: "home",
    city: "uyo",
    area: "uniuo-area",
    price: 145000,
    grade: "good",
    negotiable: true,
    description:
      "Freezes well, seals intact. Selling because my catering kitchen got a bigger one.",
  },
  {
    seller: "Victor Akpan",
    title: "Gen Set 5KVA (Diesel)",
    category: "electronics",
    city: "uyo",
    area: "oron-road",
    price: 285000,
    grade: "fair",
    negotiable: true,
    description:
      "Runs but smokes on start-up. Honest description — come and hear it run before paying.",
  },
];

function verificationForStore(rng: ReturnType<typeof createRng>): VerificationLevel[] {
  const levels: VerificationLevel[] = ["phone", "business"];
  if (rng.chance(0.75)) levels.push("identity");
  if (rng.chance(0.4)) levels.push("field");
  return levels;
}

function buildCatalog(): { stores: Store[]; products: Product[]; usedItems: UsedItem[] } {
  const rng = createRng(77_310_004);
  const nextId = createIdFactory(55_004_221);
  const now = "2026-11-15T09:00:00.000Z";

  const stores: Store[] = STORE_SEEDS.map((seed, index) => {
    const area = AREAS.find((candidate) => candidate.slug === seed.area);
    const city = CITIES.find((candidate) => candidate.slug === seed.city);
    if (!area || !city) throw new Error(`Unknown area for store ${seed.name}`);
    const productCount = PRODUCT_SEEDS.filter((product) => product.store === seed.name).length;

    return {
      id: nextId(),
      slug: `${slugify(seed.name)}-${index + 1}`,
      name: seed.name,
      tagline: seed.tagline,
      description: seed.description,
      category: seed.category,
      city_id: city.id,
      area_id: area.id,
      logo_url: "",
      cover_url: COVERS.stores[index % COVERS.stores.length] ?? COVERS.stores[0]!,
      rating: rng.rating(4, 4.9),
      review_count: rng.int(24, 260),
      product_count: productCount,
      verification: verificationForStore(rng),
      integrity_score: rng.int(68, 96),
      delivery_fee_kobo: seed.deliveryFee * 100,
      delivery_radius_km: rng.int(4, 12),
      opens_at: seed.opens,
      closes_at: seed.closes,
      is_demo: true,
      created_at: daysFrom(now, -rng.int(90, 900)),
    };
  });

  const products: Product[] = PRODUCT_SEEDS.map((seed, index) => {
    const store = stores.find((candidate) => candidate.name === seed.store);
    if (!store) throw new Error(`Unknown store ${seed.store}`);
    const plate = COVERS.products[index % COVERS.products.length] ?? COVERS.products[0]!;

    return {
      id: nextId(),
      slug: `${slugify(seed.name)}-${index + 1}`,
      store_id: store.id,
      store_name: store.name,
      name: seed.name,
      description: seed.description,
      category: seed.category,
      condition: seed.condition ?? "new",
      price_kobo: seed.price * 100,
      compare_at_price_kobo: seed.compareAt ? seed.compareAt * 100 : null,
      images: [{ url: plate, alt: `${seed.name} at ${store.name}` }],
      stock: seed.stock ?? rng.int(3, 24),
      rating: rng.rating(4, 5),
      review_count: rng.int(0, 90),
      city_id: store.city_id,
      area_id: store.area_id,
      tags: seed.tags,
      is_demo: true,
      created_at: daysFrom(now, -rng.int(1, 200)),
    };
  });

  const usedItems: UsedItem[] = USED_SEEDS.map((seed, index) => {
    const area = AREAS.find((candidate) => candidate.slug === seed.area);
    const city = CITIES.find((candidate) => candidate.slug === seed.city);
    if (!area || !city) throw new Error(`Unknown area for used item ${seed.title}`);
    const plate = COVERS.products[(index + 2) % COVERS.products.length] ?? COVERS.products[0]!;

    return {
      id: nextId(),
      slug: `${slugify(seed.title)}-${index + 1}`,
      seller_id: nextId(),
      seller_name: seed.seller,
      title: seed.title,
      description: seed.description,
      category: seed.category,
      condition_grade: seed.grade,
      price_kobo: seed.price * 100,
      negotiable: seed.negotiable,
      images: [{ url: plate, alt: `${seed.title} listed by ${seed.seller}` }],
      city_id: city.id,
      area_id: area.id,
      verification: rng.chance(0.6) ? ["phone", "identity"] : ["phone"],
      views: rng.int(18, 900),
      is_demo: true,
      created_at: daysFrom(now, -rng.int(1, 60)),
      item_kind: "used",
    };
  });

  return { stores, products, usedItems };
}

const catalog = buildCatalog();

export const STORES = catalog.stores;
export const PRODUCTS = catalog.products;
export const USED_ITEMS = catalog.usedItems;

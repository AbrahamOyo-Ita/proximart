import type {
  BillPurchase,
  Booking,
  Conversation,
  Message,
  Notification,
  Order,
  Quote,
  Review,
  ServiceRequest,
} from "@proximart/shared";
import { PRODUCTS, STORES } from "./catalog";
import { PROFESSIONALS } from "./professionals";
import { DEMO_NOW, createIdFactory, createRng, daysFrom } from "../random";
import { COVERS } from "../media";

/**
 * Seeded activity for the signed-in customer. These are the records the
 * Activity tab, chat list and notification bell read. Everything belongs to
 * Ada Bassey (the demo customer) and is marked is_demo.
 */

export const DEMO_USER_IDS = {
  customer: "99999999-9999-4999-8999-999999999901",
  professional: "99999999-9999-4999-8999-999999999902",
  vendor: "99999999-9999-4999-8999-999999999903",
  admin: "99999999-9999-4999-8999-999999999904",
} as const;

const now = DEMO_NOW;

const REVIEW_AUTHORS = [
  "Blessing Akpan",
  "Ifeanyi Okafor",
  "Ngozi Eze",
  "Tunde Adeyemi",
  "Mfon Okon",
  "Ekaette Nsa",
  "Samuel Duke",
  "Aisha Ibrahim",
  "Precious Udo",
  "Emeka Nwankwo",
  "Grace Ita",
  "Victor Akpan",
];

const POSITIVE_BODIES = [
  "Came on time, did the job properly and cleaned up after. I will call him again.",
  "Very professional. Explained what was wrong before starting and the price did not change.",
  "Good work and fair price. Paid through Proximart and everything went smoothly.",
  "He finished faster than I expected and the finishing is neat. Recommended.",
  "Polite, organised and knew exactly what he was doing. No stories.",
  "Second time using this person. Same quality both times, which is why I came back.",
];

const MIXED_BODIES = [
  "The work was good but he arrived almost two hours late without calling.",
  "Quality is fine, communication could be better. Had to chase for a follow-up.",
  "Fair job for the price. I would use again for small work but not urgent jobs.",
  "Did what we agreed, though the finishing needed one more visit to fix.",
];

const PRODUCT_BODIES = [
  "Exactly as described and it arrived the same day. Packed well too.",
  "Good quality for the price. The rider called before coming, which I appreciated.",
  "Genuine item. I checked it in front of the seller and everything was complete.",
  "Slightly smaller than I expected but still worth it. Delivery was quick.",
];

function buildReviews() {
  const rng = createRng(13_579_246);
  const nextId = createIdFactory(24_680_135);
  const reviews: Review[] = [];

  for (const professional of PROFESSIONALS) {
    const count = rng.int(2, 4);
    for (let index = 0; index < count; index += 1) {
      const positive = rng.chance(0.82);
      const rating = positive ? rng.pick([4, 5, 5]) : rng.pick([3, 4]);
      reviews.push({
        id: nextId(),
        subject_type: "professional",
        subject_id: professional.id,
        author_id: nextId(),
        author_name: rng.pick(REVIEW_AUTHORS),
        author_avatar_url: null,
        rating,
        body: positive ? rng.pick(POSITIVE_BODIES) : rng.pick(MIXED_BODIES),
        created_at: daysFrom(now, -rng.int(2, 220)),
        from_verified_transaction: true,
        helpful_count: rng.int(0, 24),
        is_demo: true,
        sub_ratings: {
          quality: Math.max(1, Math.min(5, rating + (rng.chance(0.2) ? -1 : 0))),
          communication: Math.max(1, Math.min(5, rating)),
          punctuality: Math.max(1, Math.min(5, rating + (rng.chance(0.3) ? -1 : 0))),
          value: Math.max(1, Math.min(5, rating)),
        },
        photos: rng.chance(0.3)
          ? [
              {
                url: COVERS.services[index % COVERS.services.length] ?? COVERS.services[0]!,
                alt: `Work by ${professional.display_name}`,
                width: 1200,
                height: 800,
              },
            ]
          : undefined,
        response: rng.chance(0.4)
          ? {
              body: rng.pick([
                "Thank you. The gate is still under the two-week correction window if anything moves.",
                "Appreciated — I am around Marian Road most mornings if you need a hand.",
                "Glad it worked out. Send a photo if the pressure drops again.",
              ]),
              at: daysFrom(now, -rng.int(1, 120)),
            }
          : null,
      });
    }
  }

  for (const product of PRODUCTS.slice(0, 34)) {
    const count = rng.int(1, 3);
    for (let index = 0; index < count; index += 1) {
      reviews.push({
        id: nextId(),
        subject_type: "product",
        subject_id: product.id,
        author_id: nextId(),
        author_name: rng.pick(REVIEW_AUTHORS),
        author_avatar_url: null,
        rating: rng.pick([4, 4, 5, 5]),
        body: rng.pick(PRODUCT_BODIES),
        created_at: daysFrom(now, -rng.int(1, 120)),
        from_verified_transaction: true,
        helpful_count: rng.int(0, 18),
        is_demo: true,
      });
    }
  }

  return reviews;
}

function buildBookings(): Booking[] {
  const pick = (index: number) => PROFESSIONALS[index] ?? PROFESSIONALS[0]!;

  const seeds: {
    professionalIndex: number;
    serviceName: string;
    daysAhead: number;
    amount: number;
    status: Booking["status"];
    address: string;
  }[] = [
    {
      professionalIndex: 0,
      serviceName: "Fault finding and repair",
      daysAhead: 2,
      amount: 10500,
      status: "confirmed",
      address: "14 Marian Road, Calabar",
    },
    {
      professionalIndex: 2,
      serviceName: "Deep clean",
      daysAhead: 6,
      amount: 36000,
      status: "pending",
      address: "7 Etta Agbor, Calabar",
    },
    {
      professionalIndex: 5,
      serviceName: "Leak repair",
      daysAhead: -9,
      amount: 9600,
      status: "completed",
      address: "3 State Housing, Calabar",
    },
    {
      professionalIndex: 1,
      serviceName: "Full event catering (per 50 guests)",
      daysAhead: -24,
      amount: 108000,
      status: "completed",
      address: "Marian Event Ground, Calabar",
    },
  ];

  const nextId = createIdFactory(44_001_229);

  return seeds.map((seed, index) => {
    const professional = pick(seed.professionalIndex);
    const when = daysFrom(now, seed.daysAhead, 3);
    return {
      id: nextId(),
      reference: `PM-BK-${String(1042 + index)}`,
      customer_id: DEMO_USER_IDS.customer,
      professional_id: professional.id,
      professional_name: professional.display_name,
      professional_slug: professional.slug,
      professional_avatar_url: professional.avatar_url,
      service_name: seed.serviceName,
      scheduled_for: when,
      duration_minutes: 120,
      address: seed.address,
      amount_kobo: seed.amount * 100,
      status: seed.status,
      created_at: daysFrom(now, seed.daysAhead - 5),
      is_demo: true,
    } satisfies Booking;
  });
}

function buildOrders(): Order[] {
  const nextId = createIdFactory(66_122_079);
  const store = STORES[0]!;
  const store2 = STORES[7] ?? store;
  const productA = PRODUCTS[0]!;
  const productB = PRODUCTS[1]!;
  const productC = PRODUCTS[40] ?? PRODUCTS[2]!;

  return [
    {
      id: nextId(),
      reference: "PM-OD-8841",
      customer_id: DEMO_USER_IDS.customer,
      store_id: store.id,
      store_name: store.name,
      items: [
        {
          id: nextId(),
          item_id: productA.id,
          name: productA.name,
          image_url: productA.images[0]?.url ?? "",
          quantity: 1,
          unit_price_kobo: productA.price_kobo,
          line_total_kobo: productA.price_kobo,
        },
        {
          id: nextId(),
          item_id: productB.id,
          name: productB.name,
          image_url: productB.images[0]?.url ?? "",
          quantity: 1,
          unit_price_kobo: productB.price_kobo,
          line_total_kobo: productB.price_kobo,
        },
      ],
      subtotal_kobo: productA.price_kobo + productB.price_kobo,
      delivery_fee_kobo: store.delivery_fee_kobo,
      total_kobo: productA.price_kobo + productB.price_kobo + store.delivery_fee_kobo,
      status: "out_for_delivery",
      delivery_address: "14 Marian Road, Calabar",
      placed_at: daysFrom(now, -1, -4),
      eta: daysFrom(now, 0, 5),
      is_demo: true,
    },
    {
      id: nextId(),
      reference: "PM-OD-8712",
      customer_id: DEMO_USER_IDS.customer,
      store_id: store2.id,
      store_name: store2.name,
      items: [
        {
          id: nextId(),
          item_id: productC.id,
          name: productC.name,
          image_url: productC.images[0]?.url ?? "",
          quantity: 1,
          unit_price_kobo: productC.price_kobo,
          line_total_kobo: productC.price_kobo,
        },
      ],
      subtotal_kobo: productC.price_kobo,
      delivery_fee_kobo: store2.delivery_fee_kobo,
      total_kobo: productC.price_kobo + store2.delivery_fee_kobo,
      status: "delivered",
      delivery_address: "14 Marian Road, Calabar",
      placed_at: daysFrom(now, -12),
      eta: daysFrom(now, -11),
      is_demo: true,
    },
  ];
}

function buildConversations(): { conversations: Conversation[]; messages: Message[] } {
  const nextId = createIdFactory(12_345_678);
  const pros = [PROFESSIONALS[0]!, PROFESSIONALS[3]!, PROFESSIONALS[21]!];
  const store = STORES[0]!;

  const conversations: Conversation[] = [
    {
      id: nextId(),
      participant_id: pros[0]!.id,
      participant_name: pros[0]!.display_name,
      participant_avatar_url: pros[0]!.avatar_url,
      participant_role: "professional",
      subject: "Fault finding and repair — 17 Nov",
      last_message: "I will be there by 9am with the tester and spare breakers.",
      last_message_at: daysFrom(now, 0, -2),
      unread_count: 2,
      is_online: true,
      is_demo: true,
    },
    {
      id: nextId(),
      participant_id: pros[1]!.id,
      participant_name: pros[1]!.display_name,
      participant_avatar_url: pros[1]!.avatar_url,
      participant_role: "professional",
      subject: "Portrait session",
      last_message: "The edited gallery is ready — 42 images, sent to your email.",
      last_message_at: daysFrom(now, -1, -6),
      unread_count: 0,
      is_online: false,
      is_demo: true,
    },
    {
      id: nextId(),
      participant_id: store.id,
      participant_name: store.name,
      participant_avatar_url: store.logo_url,
      participant_role: "vendor",
      subject: "Order PM-OD-8841",
      last_message: "Your rider is on the way, he will call when he reaches Marian.",
      last_message_at: daysFrom(now, 0, -5),
      unread_count: 1,
      is_online: true,
      is_demo: true,
    },
    {
      id: nextId(),
      participant_id: "99999999-9999-4999-8999-999999999999",
      participant_name: "Proximart Support",
      participant_avatar_url: "",
      participant_role: "support",
      subject: "Resolution Centre",
      last_message: "Thanks for the photos — the vendor has been asked to respond within 24 hours.",
      last_message_at: daysFrom(now, -4, 2),
      unread_count: 0,
      is_online: true,
      is_demo: true,
    },
  ];

  const messages: Message[] = [
    {
      id: nextId(),
      conversation_id: conversations[0]!.id,
      sender_id: DEMO_USER_IDS.customer,
      body: "Good afternoon. The sockets in the parlour trip whenever I plug the freezer. Are you free on Tuesday?",
      sent_at: daysFrom(now, -1, -8),
      read_at: daysFrom(now, -1, -7),
      attachment_url: null,
    },
    {
      id: nextId(),
      conversation_id: conversations[0]!.id,
      sender_id: pros[0]!.id,
      body: "Good afternoon. That sounds like an overloaded circuit. Tuesday morning works. Is the freezer the only heavy appliance on that line?",
      sent_at: daysFrom(now, -1, -7),
      read_at: daysFrom(now, -1, -6),
      attachment_url: null,
    },
    {
      id: nextId(),
      conversation_id: conversations[0]!.id,
      sender_id: DEMO_USER_IDS.customer,
      body: "Yes, just the freezer and the microwave.",
      sent_at: daysFrom(now, 0, -3),
      read_at: null,
      attachment_url: null,
    },
    {
      id: nextId(),
      conversation_id: conversations[0]!.id,
      sender_id: pros[0]!.id,
      body: "I will be there by 9am with the tester and spare breakers.",
      sent_at: daysFrom(now, 0, -2),
      read_at: null,
      attachment_url: null,
    },
    {
      id: nextId(),
      conversation_id: conversations[1]!.id,
      sender_id: pros[1]!.id,
      body: "The edited gallery is ready — 42 images, sent to your email.",
      sent_at: daysFrom(now, -1, -6),
      read_at: daysFrom(now, -1, -5),
      attachment_url: null,
    },
    {
      id: nextId(),
      conversation_id: conversations[2]!.id,
      sender_id: store.id,
      body: "Your rider is on the way, he will call when he reaches Marian.",
      sent_at: daysFrom(now, 0, -5),
      read_at: null,
      attachment_url: null,
    },
  ];

  return { conversations, messages };
}

function buildNotifications(): Notification[] {
  const nextId = createIdFactory(98_765_432);
  const seeds: Omit<Notification, "id" | "user_id" | "is_demo">[] = [
    {
      type: "booking",
      title: "Booking confirmed",
      body: "Aniekan Effiong confirmed your electrical repair for 17 Nov at 9:00 am.",
      href: "/activity",
      created_at: daysFrom(now, 0, -1),
      read: false,
    },
    {
      type: "order",
      title: "Your order is on the way",
      body: "PM-OD-8841 left Zee's Fragrance Room. The rider will call on arrival.",
      href: "/activity",
      created_at: daysFrom(now, 0, -4),
      read: false,
    },
    {
      type: "message",
      title: "New message from Nse Asuquo",
      body: "The edited gallery is ready — 42 images.",
      href: "/activity",
      created_at: daysFrom(now, -1, -6),
      read: false,
    },
    {
      type: "payment",
      title: "Payment successful",
      body: "₦10,500 paid to Aniekan Effiong from your Proximart wallet.",
      href: "/activity",
      created_at: daysFrom(now, -1, -2),
      read: true,
    },
    {
      type: "trust",
      title: "Review published",
      body: "Your review of Etim Okon is live. It helps the next person in 8 Miles.",
      href: "/activity",
      created_at: daysFrom(now, -3, 4),
      read: true,
    },
    {
      type: "promo",
      title: "Free delivery this weekend",
      body: "Orders over ₦15,000 in Calabar and Uyo get free delivery until Sunday.",
      href: "/stores",
      created_at: daysFrom(now, -2, 1),
      read: true,
    },
  ];

  return seeds.map((seed) => ({
    ...seed,
    id: nextId(),
    user_id: DEMO_USER_IDS.customer,
    is_demo: true,
  }));
}

function buildRequests(): { requests: ServiceRequest[]; quotes: Quote[] } {
  const nextId = createIdFactory(54_321_098);
  const pro = PROFESSIONALS[6]!;

  const request: ServiceRequest = {
    id: nextId(),
    customer_id: DEMO_USER_IDS.customer,
    professional_id: pro.id,
    category: "carpentry",
    title: "Kitchen cabinets for a 3-bedroom flat",
    description:
      "Need cabinets along one wall, about 3 metres, with drawers under the counter and open shelves above.",
    area_id: pro.area_id,
    budget_min_kobo: 150_000 * 100,
    budget_max_kobo: 300_000 * 100,
    preferred_date: daysFrom(now, 21),
    status: "quoted",
    quote_count: 2,
    created_at: daysFrom(now, -3),
    is_demo: true,
  };

  const quotes: Quote[] = [
    {
      id: nextId(),
      request_id: request.id,
      professional_id: pro.id,
      professional_name: pro.display_name,
      amount_kobo: 245_000 * 100,
      message:
        "I can do it in marine board with soft-close hinges. That covers materials, labour and delivery to Marian.",
      valid_until: daysFrom(now, 11),
      status: "sent",
      created_at: daysFrom(now, -2),
      is_demo: true,
    },
    {
      id: nextId(),
      request_id: request.id,
      professional_id: PROFESSIONALS[26]!.id,
      professional_name: PROFESSIONALS[26]!.display_name,
      amount_kobo: 310_000 * 100,
      message:
        "Price includes solid wood fronts and installation. I would need to measure before starting.",
      valid_until: daysFrom(now, 8),
      status: "sent",
      created_at: daysFrom(now, -1),
      is_demo: true,
    },
  ];

  return { requests: [request], quotes };
}

function buildBillPurchases(): BillPurchase[] {
  const nextId = createIdFactory(33_221_100);
  return [
    {
      id: nextId(),
      user_id: DEMO_USER_IDS.customer,
      bill_product_id: "bill-product-airtime-mtn",
      provider_name: "MTN",
      product_name: "MTN airtime",
      category: "airtime",
      amount_kobo: 200_000,
      target: "08031234567",
      status: "successful",
      reference: "PM-PAY-77120",
      created_at: daysFrom(now, -2, 3),
      is_demo: true,
    },
    {
      id: nextId(),
      user_id: DEMO_USER_IDS.customer,
      bill_product_id: "bill-product-data-mtn",
      provider_name: "MTN",
      product_name: "MTN 6GB",
      category: "data",
      amount_kobo: 350_000,
      target: "08031234567",
      status: "successful",
      reference: "PM-PAY-76443",
      created_at: daysFrom(now, -9, 6),
      is_demo: true,
    },
    {
      id: nextId(),
      user_id: DEMO_USER_IDS.customer,
      bill_product_id: "bill-product-electricity-calabar",
      provider_name: "Port Harcourt Electric",
      product_name: "PHED prepaid — Calabar",
      category: "electricity",
      amount_kobo: 1_500_000,
      target: "45012345678",
      status: "successful",
      reference: "PM-PAY-75990",
      created_at: daysFrom(now, -16, 2),
      is_demo: true,
    },
  ];
}

export const REVIEWS = buildReviews();
export const BOOKINGS = buildBookings();
export const ORDERS = buildOrders();
const conversationSeed = buildConversations();
export const CONVERSATIONS = conversationSeed.conversations;
export const MESSAGES = conversationSeed.messages;
export const NOTIFICATIONS = buildNotifications();
export const SERVICE_REQUESTS = buildRequests().requests;
export const QUOTES = buildRequests().quotes;
export const BILL_PURCHASES = buildBillPurchases();

/** Used by the resolved-review counts in the UI (never invented at render time). */
export function reviewsFor(subjectId: string): Review[] {
  return REVIEWS.filter((review) => review.subject_id === subjectId);
}

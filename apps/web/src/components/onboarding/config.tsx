"use client";

import { Input, Textarea, cn } from "@proximart/ui";
import { Search, X } from "lucide-react";
import type { ReactNode } from "react";
import {
  PROFESSIONAL_CATEGORY_LABELS,
  RENTAL_CATEGORY_LABELS,
  SPACE_TYPE_LABELS,
  STORE_CATEGORY_LABELS,
  type CitySlug,
  type OnboardingRole,
} from "@proximart/shared";
import { AreaField } from "./area-field";
import { BankField, type PayoutAnswer } from "./bank-field";
import { ChoiceCards, FieldError, StepNote } from "./fields";
import { HoursField, type WeekHours } from "./hours-field";
import { MoneyField } from "./money-field";
import { PhotosField, SinglePhotoField, type PhotoAsset } from "./photo-field";
import { PlaceField, type ClaimedPlace } from "./place-field";
import { ItemField, PhoneCheckPanel, emptyItem, type ItemAnswer } from "./product-field";
import { PreviewCard } from "./preview-card";
import { RadiusField } from "./radius-field";
import { ServicesField, newService, type ServiceLine } from "./services-field";
import { SlugField } from "./slug-field";
import { VerificationField, type IdentityAnswer } from "./verification-field";

/* -------------------------------------------------------------------------- */
/* Shapes                                                                     */
/* -------------------------------------------------------------------------- */

export type StepData = Record<string, unknown>;
export type StepContext = { data: StepData; patch: (next: StepData) => void };

export type OnboardingStep = {
  id: string;
  title: string;
  description?: string;
  cta?: string;
  render: (ctx: StepContext) => ReactNode;
  /** Null means go ahead. A string is shown above the footer, in the same place as errors. */
  validate?: (data: StepData) => string | null;
};

const str = (value: unknown, fallback = ""): string =>
  typeof value === "string" ? value : fallback;
const list = <T,>(value: unknown): T[] => (Array.isArray(value) ? (value as T[]) : []);
const num = (value: unknown, fallback: number): number =>
  typeof value === "number" && Number.isFinite(value) ? value : fallback;
const obj = <T,>(value: unknown, fallback: T): T =>
  value && typeof value === "object" ? ({ ...fallback, ...(value as object) } as T) : fallback;

const emptyPayout = (): PayoutAnswer => ({
  bank_code: "",
  bank_name: "",
  account_number: "",
  account_name: null,
});

/* -------------------------------------------------------------------------- */
/* Steps shared by every role                                                 */
/* -------------------------------------------------------------------------- */

const areaStep = (options: {
  id?: string;
  title?: string;
  description?: string;
  required?: boolean;
}): OnboardingStep => ({
  id: options.id ?? "area",
  title: options.title ?? "Where is your base?",
  description:
    options.description ?? "Pick the area you work from. We only show you to people you can reach.",
  validate: (data) =>
    options.required === false || str(data.area) ? null : "Choose your area so people know where you start from.",
  render: ({ data, patch }) => (
    <AreaField
      city={(str(data.city) || null) as CitySlug | null}
      area={str(data.area) || null}
      onChange={(next) => patch({ city: next.city, area: next.area })}
    />
  ),
});

const hoursStep = (options: { title?: string; description?: string }): OnboardingStep => ({
  id: "hours",
  title: options.title ?? "When can people reach you?",
  description: options.description ?? "Your grid is what customers see on your profile.",
  validate: (data) =>
    Object.keys(obj<WeekHours>(data.availability, {})).length > 0
      ? null
      : "Set at least one day — otherwise you will not appear as available.",
  render: ({ data, patch }) => (
    <HoursField
      value={obj<WeekHours>(data.availability, {})}
      onChange={(next) => patch({ availability: next })}
    />
  ),
});

const photosStep = (options: { max?: number; label?: string; hint?: string }): OnboardingStep => ({
  id: "photos",
  title: "Show your work",
  description: "Real photos do more than any description. They are compressed on your device first.",
  render: ({ data, patch }) => (
    <PhotosField
      value={list<PhotoAsset>(data.photos)}
      onChange={(next) => patch({ photos: next })}
      max={options.max ?? 8}
      label={options.label ?? "Portfolio"}
      hint={options.hint ?? "Jobs you finished, work in progress, the tools you bring."}
    />
  ),
});

const payoutStep = (): OnboardingStep => ({
  id: "payout",
  title: "Where should we pay you?",
  description: "Naira, straight to your bank. You can change this any time in Account → Payout.",
  validate: (data) => {
    const payout = obj<PayoutAnswer>(data.payout, emptyPayout());
    if (!payout.bank_code) return "Choose your bank.";
    if (payout.account_number.length !== 10) return "Type the ten-digit account number.";
    if (!payout.account_name) return "Confirm the account name the bank gave us.";
    return null;
  },
  render: ({ data, patch }) => (
    <BankField
      value={obj<PayoutAnswer>(data.payout, emptyPayout())}
      onChange={(next) => patch({ payout: next })}
    />
  ),
});

/* -------------------------------------------------------------------------- */
/* Professional                                                               */
/* -------------------------------------------------------------------------- */

function ServiceSearch({ data, patch }: StepContext) {
  const query = str(data.search_query);
  const chosen = list<string>(data.categories);
  const matches = Object.entries(PROFESSIONAL_CATEGORY_LABELS)
    .filter(([value, label]) => {
      const needle = query.trim().toLowerCase();
      if (!needle) return false;
      return label.toLowerCase().includes(needle) || value.includes(needle);
    })
    .slice(0, 6);

  const add = (category: string) => {
    if (chosen.includes(category) || chosen.length >= 3) return;
    patch({ categories: [...chosen, category], search_query: "" });
  };

  return (
    <div className="flex flex-col gap-3">
      <Input
        label="What do you do?"
        placeholder="Electrician, tailor, generator repair…"
        value={query}
        onChange={(event) => patch({ search_query: event.target.value })}
        leadingIcon={<Search aria-hidden="true" className="size-4" />}
        autoFocus
      />

      {query.trim().length > 0 ? (
        matches.length > 0 ? (
          <ul className="flex flex-col gap-1">
            {matches.map(([value, label]) => (
              <li key={value}>
                <button
                  type="button"
                  onClick={() => add(value)}
                  disabled={chosen.includes(value) || chosen.length >= 3}
                  className={cn(
                    "flex w-full items-center justify-between gap-2 rounded-md border border-line bg-surface px-3 py-2.5 text-left",
                    "hover:border-line-strong hover:bg-surface-muted focus-visible:focus-ring focus-visible:outline-none",
                    "disabled:opacity-50",
                  )}
                >
                  <span className="text-body-sm font-medium text-ink">{label}</span>
                  <span className="text-caption text-ink-muted">
                    {chosen.includes(value) ? "Added" : "Add"}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-caption text-ink-muted">
            No match for “{query}”. Try a shorter word, or choose from the full list on the next step.
          </p>
        )
      ) : null}

      {chosen.length > 0 ? (
        <div className="flex flex-wrap gap-2">
          {chosen.map((category) => (
            <span
              key={category}
              className="inline-flex items-center gap-1 rounded-full bg-teal-50 px-3 py-1 text-caption font-medium text-brand"
            >
              {PROFESSIONAL_CATEGORY_LABELS[category as keyof typeof PROFESSIONAL_CATEGORY_LABELS] ??
                category}
              <button
                type="button"
                onClick={() => patch({ categories: chosen.filter((entry) => entry !== category) })}
                aria-label={`Remove ${category}`}
                className="rounded-full p-0.5 hover:bg-teal-100 focus-visible:focus-ring focus-visible:outline-none"
              >
                <X aria-hidden="true" className="size-3" />
              </button>
            </span>
          ))}
        </div>
      ) : null}

      <StepNote>
        Add up to three. People searching “tailor” will find you if you add it, and again if you add
        “seamstress”.
      </StepNote>
    </div>
  );
}

const professionalSteps = (): OnboardingStep[] => [
  {
    id: "search",
    title: "What do you do?",
    description: "Start with the words your customers already use.",
    validate: (data) =>
      list(data.categories).length > 0
        ? null
        : "Add at least one match, or pick from the full list on the next step.",
    render: (ctx) => <ServiceSearch {...ctx} />,
  },
  {
    id: "categories",
    title: "Pick up to three categories",
    description: "These decide where you show up in search. Three is plenty — more dilutes it.",
    validate: (data) =>
      list(data.categories).length > 0 ? null : "Choose at least one category.",
    render: ({ data, patch }) => (
      <ChoiceCards
        options={Object.entries(PROFESSIONAL_CATEGORY_LABELS).map(([value, label]) => ({
          value,
          label,
        }))}
        values={list<string>(data.categories)}
        onChange={(next) => patch({ categories: next })}
        multiple
        max={3}
        legend="Categories"
        hint="Search terms people use in Calabar and Uyo."
      />
    ),
  },
  {
    id: "services",
    title: "Your services",
    description: "Name each service, say what it includes, and give a starting price.",
    validate: (data) => {
      const services = list<ServiceLine>(data.services);
      if (services.length === 0) return "Add your first service.";
      const incomplete = services.find(
        (line) => line.name.trim().length < 2 || line.price_kobo <= 0,
      );
      return incomplete ? "Every service needs a name and a starting price." : null;
    },
    render: ({ data, patch }) => {
      const services = list<ServiceLine>(data.services);
      return (
        <ServicesField
          value={services.length ? services : [newService()]}
          onChange={(next) => patch({ services: next })}
        />
      );
    },
  },
  areaStep({ title: "Where do you start from?" }),
  {
    id: "radius",
    title: "How far will you travel?",
    description: "Further means more customers — and more time on the road.",
    render: ({ data, patch }) => (
      <RadiusField value={num(data.radius_km, 8)} onChange={(next) => patch({ radius_km: next })} />
    ),
  },
  hoursStep({}),
  photosStep({}),
  {
    id: "verification",
    title: "Get verified",
    description: "Your phone is already done. Identity is the extra step that earns the blue check.",
    render: ({ data, patch }) => (
      <VerificationField
        value={obj<IdentityAnswer>(data.identity, { document_type: null, selfie: null })}
        onChange={(next) => patch({ identity: next })}
        onSkipIdentity={() =>
          patch({ identity: { document_type: null, selfie: null }, identity_skipped: true })
        }
      />
    ),
  },
  payoutStep(),
  {
    id: "preview",
    title: "This is what people will see",
    description: "Check the card, then publish. You can edit everything afterwards.",
    cta: "Publish my profile",
    validate: (data) => (list(data.photos).length > 0 ? null : "Add at least one photo before publishing."),
    render: ({ data }) => (
      <>
        <PreviewCard
          name={str(data.display_name, "Your name")}
          area={str(data.area_name) || null}
          categories={list<string>(data.categories).map(
            (value) => PROFESSIONAL_CATEGORY_LABELS[value as keyof typeof PROFESSIONAL_CATEGORY_LABELS] ?? value,
          )}
          services={list<ServiceLine>(data.services)}
          photos={list<PhotoAsset>(data.photos)}
          verified={Boolean(obj<IdentityAnswer>(data.identity, { document_type: null, selfie: null }).selfie)}
        />
        <FieldError message={null} />
      </>
    ),
  },
];

/* -------------------------------------------------------------------------- */
/* Vendor                                                                     */
/* -------------------------------------------------------------------------- */

const vendorSteps = (): OnboardingStep[] => [
  {
    id: "store",
    title: "Name your store",
    description: "Short, memorable, and it becomes your link. You can change it once later.",
    validate: (data) => {
      const name = str(data.store_name);
      const slug = str(data.store_slug);
      if (name.trim().length < 2) return "Give your store a name.";
      if (slug.length < 3) return "The link needs at least three letters.";
      return null;
    },
    render: ({ data, patch }) => (
      <SlugField
        name={str(data.store_name)}
        slug={str(data.store_slug)}
        onName={(next) => patch({ store_name: next })}
        onSlug={(next) => patch({ store_slug: next })}
      />
    ),
  },
  {
    id: "category",
    title: "What do you sell?",
    description: "One category for now. You can add products from others later.",
    validate: (data) => (str(data.store_category) ? null : "Choose the closest category."),
    render: ({ data, patch }) => (
      <ChoiceCards
        options={Object.entries(STORE_CATEGORY_LABELS).map(([value, label]) => ({ value, label }))}
        values={str(data.store_category) ? [str(data.store_category)] : []}
        onChange={(next) => patch({ store_category: next[0] ?? null })}
      />
    ),
  },
  {
    id: "branding",
    title: "Your logo and cover",
    description: "A logo is optional. A cover is what people see first in the store list.",
    validate: (data) => (data.cover ? null : "Add a cover photo — it is the first thing shoppers see."),
    render: ({ data, patch }) => (
      <div className="flex flex-col gap-5">
        <SinglePhotoField
          label="Cover photo"
          hint="Your shop front, your best display, or your most photogenic product."
          shape="wide"
          value={(data.cover as PhotoAsset | null) ?? null}
          onChange={(next) => patch({ cover: next })}
        />
        <SinglePhotoField
          label="Logo (optional)"
          hint="Square, simple. A clear monogram beats a cluttered badge."
          shape="circle"
          value={(data.logo as PhotoAsset | null) ?? null}
          onChange={(next) => patch({ logo: next })}
        />
      </div>
    ),
  },
  {
    id: "place",
    title: "Where do you trade?",
    description: "Customers choose delivery or pickup from here.",
    validate: (data) => (str(data.area) ? null : "Choose the area your shop or storehouse is in."),
    render: ({ data, patch }) => (
      <div className="flex flex-col gap-5">
        <AreaField
          city={(str(data.city) || null) as CitySlug | null}
          area={str(data.area) || null}
          onChange={(next) => patch({ city: next.city, area: next.area })}
          label="Shop area"
        />
        <HoursField
          value={obj<WeekHours>(data.availability, {})}
          onChange={(next) => patch({ availability: next })}
          hint="When the shop is open, or when you reply to messages."
        />
      </div>
    ),
  },
  {
    id: "fulfilment",
    title: "Delivery or pickup?",
    description: "Most stores in Calabar do both. The fee is per area, set by you.",
    validate: (data) => (str(data.fulfilment) ? null : "Choose at least one way to get orders to people."),
    render: ({ data, patch }) => (
      <div className="flex flex-col gap-4">
        <ChoiceCards
          legend="How orders reach people"
          options={[
            { value: "delivery", label: "Delivery", description: "You or a rider drops it off" },
            { value: "pickup", label: "Pickup", description: "They collect from your shop" },
            { value: "both", label: "Both", description: "Their choice at checkout" },
          ]}
          values={str(data.fulfilment) ? [str(data.fulfilment)] : []}
          onChange={(next) => patch({ fulfilment: next[0] ?? null })}
        />
        {str(data.fulfilment) !== "pickup" ? (
          <MoneyField
            label="Delivery fee within your area"
            value={data.delivery_fee_naira ? num(data.delivery_fee_naira, 0) : null}
            onChange={(next) => patch({ delivery_fee_naira: next })}
            hint="Per area. You can set different fees for far areas later."
          />
        ) : null}
      </div>
    ),
  },
  {
    id: "first-product",
    title: "Add your first product",
    description: "One is enough to open. More can follow from your dashboard.",
    validate: (data) => {
      const item = obj<ItemAnswer>(data.first_product, emptyItem());
      if (item.name.trim().length < 2) return "Give the product a name.";
      if (!item.price_naira) return "Add a price — people filter by price.";
      return null;
    },
    render: ({ data, patch }) => (
      <ItemField
        value={obj<ItemAnswer>(data.first_product, emptyItem())}
        onChange={(next) => patch({ first_product: next })}
        photoRequired={false}
      />
    ),
  },
  payoutStep(),
];

/* -------------------------------------------------------------------------- */
/* Used-items seller                                                          */
/* -------------------------------------------------------------------------- */

const sellerSteps = (): OnboardingStep[] => [
  {
    id: "phone",
    title: "Your number is already verified",
    description: "Buyers call or message you here. We never show it publicly without asking.",
    render: ({ data }) => <PhoneCheckPanel phone={str(data.phone)} />,
  },
  areaStep({ title: "Where will people collect?", description: "Pickup is usually easier than delivery for used items." }),
  {
    id: "item",
    title: "What are you selling?",
    description: "One photo, one price, and an honest condition. That is all a buyer needs.",
    validate: (data) => {
      const item = obj<ItemAnswer>(data.item, emptyItem());
      if (!item.name.trim()) return "Say what the item is.";
      if (!item.price_naira) return "Add your price.";
      if (!item.condition) return "Choose the condition — buyers filter on it.";
      return null;
    },
    render: ({ data, patch }) => (
      <ItemField
        value={obj<ItemAnswer>(data.item, emptyItem())}
        onChange={(next) => patch({ item: next })}
      />
    ),
  },
];

/* -------------------------------------------------------------------------- */
/* Rental owner                                                               */
/* -------------------------------------------------------------------------- */

const rentalSteps = (): OnboardingStep[] => [
  {
    id: "item",
    title: "What are you renting out?",
    description: "Cameras, sound, generators, furniture — anything people need for a few days.",
    validate: (data) => {
      if (str(data.name).trim().length < 2) return "Give it a name people will search for.";
      if (!str(data.category)) return "Choose the closest category.";
      return null;
    },
    render: ({ data, patch }) => (
      <div className="flex flex-col gap-4">
        <Input
          label="Item name"
          placeholder="Sony A7 III with a 24-70 lens"
          value={str(data.name)}
          onChange={(event) => patch({ name: event.target.value })}
          autoFocus
        />
        <Textarea
          label="What is included?"
          placeholder="Batteries, bag, memory cards, tripod — and anything that costs extra."
          value={str(data.description)}
          onChange={(event) => patch({ description: event.target.value })}
          rows={3}
          maxLength={300}
        />
        <ChoiceCards
          legend="Category"
          options={Object.entries(RENTAL_CATEGORY_LABELS).map(([value, label]) => ({
            value,
            label,
          }))}
          values={str(data.category) ? [str(data.category)] : []}
          onChange={(next) => patch({ category: next[0] ?? null })}
        />
      </div>
    ),
  },
  areaStep({ title: "Where is it kept?", description: "People collect rentals, or you deliver for a fee." }),
  {
    id: "rate",
    title: "What does it cost?",
    description: "A day rate and a deposit. The deposit comes back when the item does.",
    validate: (data) =>
      num(data.day_rate_naira, 0) > 0 ? null : "Add a day rate so people know what to expect.",
    render: ({ data, patch }) => (
      <div className="flex flex-col gap-4">
        <MoneyField
          label="Price per day"
          value={data.day_rate_naira ? num(data.day_rate_naira, 0) : null}
          onChange={(next) => patch({ day_rate_naira: next })}
          hint="Most rentals in Calabar go for 1–3 days."
        />
        <MoneyField
          label="Deposit (optional)"
          value={data.deposit_naira ? num(data.deposit_naira, 0) : null}
          onChange={(next) => patch({ deposit_naira: next })}
          hint="Held by Proximart, released when you confirm the item came back."
        />
      </div>
    ),
  },
  {
    id: "availability",
    title: "When is it free?",
    description: "Gear gets booked weeks out. Set the days you can hand it over.",
    render: ({ data, patch }) => (
      <HoursField
        value={obj<WeekHours>(data.availability, {})}
        onChange={(next) => patch({ availability: next })}
        hint="Tap and drag to paint the days and hours you can hand the item over."
      />
    ),
  },
  photosStep({ label: "Photos of the item", hint: "The actual item, not the stock photo from the shop." }),
];

/* -------------------------------------------------------------------------- */
/* Space owner                                                                */
/* -------------------------------------------------------------------------- */

const spaceSteps = (): OnboardingStep[] => [
  {
    id: "details",
    title: "What kind of space is it?",
    description: "Short let, hall, studio or a desk — each has its own questions later.",
    validate: (data) => {
      if (!str(data.space_type)) return "Choose the kind of space.";
      if (str(data.name).trim().length < 2) return "Give the space a name guests will recognise.";
      return null;
    },
    render: ({ data, patch }) => (
      <div className="flex flex-col gap-4">
        <ChoiceCards
          legend="Space type"
          options={Object.entries(SPACE_TYPE_LABELS).map(([value, label]) => ({ value, label }))}
          values={str(data.space_type) ? [str(data.space_type)] : []}
          onChange={(next) => patch({ space_type: next[0] ?? null })}
        />
        <Input
          label="Name"
          placeholder="The Blue Room, Marian Road"
          value={str(data.name)}
          onChange={(event) => patch({ name: event.target.value })}
        />
      </div>
    ),
  },
  areaStep({ title: "Where is the space?", description: "Guests filter by area before anything else." }),
  {
    id: "capacity",
    title: "How many people, and how much?",
    description: "Capacity keeps the wrong bookings out before they arrive.",
    validate: (data) => (num(data.capacity, 0) > 0 ? null : "Add how many people it holds."),
    render: ({ data, patch }) => (
      <div className="flex flex-col gap-4">
        <Input
          label="Capacity"
          inputMode="numeric"
          placeholder="40"
          value={data.capacity ? String(data.capacity) : ""}
          onChange={(event) =>
            patch({ capacity: Number(event.target.value.replace(/\D/g, "")) || null })
          }
          trailingIcon={<span className="text-caption text-ink-muted">people</span>}
        />
        <MoneyField
          label="Price per night or per day"
          value={data.price_naira ? num(data.price_naira, 0) : null}
          onChange={(next) => patch({ price_naira: next })}
        />
      </div>
    ),
  },
  {
    id: "hours",
    title: "Check-in and opening times",
    description: "When guests can arrive, and when the space is in use.",
    render: ({ data, patch }) => (
      <HoursField
        value={obj<WeekHours>(data.availability, {})}
        onChange={(next) => patch({ availability: next })}
        hint="Paint the hours guests can arrive or book."
      />
    ),
  },
  photosStep({ label: "Photos of the space", hint: "The room as a guest sees it, daylight, no wide-angle tricks." }),
  {
    id: "rules",
    title: "House rules",
    description: "Said kindly, up front. This is what stops the difficult conversation later.",
    render: ({ data, patch }) => (
      <Textarea
        label="Rules for guests"
        placeholder="No smoking inside. Music off by 10pm. No parties without asking."
        value={str(data.rules)}
        onChange={(event) => patch({ rules: event.target.value })}
        rows={5}
        maxLength={500}
        hint="Plain words beat legal words. Guests read this on the listing."
      />
    ),
  },
];

/* -------------------------------------------------------------------------- */
/* Business owner                                                             */
/* -------------------------------------------------------------------------- */

const businessSteps = (): OnboardingStep[] => [
  {
    id: "claim",
    title: "Find your business",
    description: "If it is already on Proximart, claiming it keeps the photos and reviews.",
    validate: (data) => (data.place ? null : "Choose your business from the list."),
    render: ({ data, patch }) => (
      <PlaceField
        value={(data.place as ClaimedPlace | null) ?? null}
        onChange={(next) => patch({ place: next })}
      />
    ),
  },
  {
    id: "evidence",
    title: "Prove it is yours",
    description: "One photo of the place, plus anything that carries the business name.",
    validate: (data) => {
      const photos = list<PhotoAsset>(data.evidence);
      if (photos.length === 0) return "Add at least one photo — the shop front is the easiest.";
      return null;
    },
    render: ({ data, patch }) => (
      <div className="flex flex-col gap-4">
        <PhotosField
          value={list<PhotoAsset>(data.evidence)}
          onChange={(next) => patch({ evidence: next })}
          max={4}
          label="Proof"
          hint="Shop front with the sign, a receipt with the business name, or a CAC certificate."
        />
        <Input
          label="CAC number (optional)"
          placeholder="RC 1234567"
          value={str(data.cac_number)}
          onChange={(event) => patch({ cac_number: event.target.value })}
          hint="Speeds up the check. We do not need it to get you live."
        />
      </div>
    ),
  },
  {
    id: "hours",
    title: "When are you open?",
    description: "This is what appears on your listing and what people plan around.",
    render: ({ data, patch }) => (
      <HoursField
        value={obj<WeekHours>(data.availability, {})}
        onChange={(next) => patch({ availability: next })}
        hint="Tap and drag to paint your opening hours."
      />
    ),
  },
];

/* -------------------------------------------------------------------------- */
/* Registry                                                                   */
/* -------------------------------------------------------------------------- */

export function stepsForRole(role: OnboardingRole): OnboardingStep[] {
  switch (role) {
    case "professional":
      return professionalSteps();
    case "vendor":
      return vendorSteps();
    case "seller":
      return sellerSteps();
    case "rental":
      return rentalSteps();
    case "space":
      return spaceSteps();
    case "business":
      return businessSteps();
  }
}

/** What happens after the last step, in plain words. */
export const FINISH_COPY: Record<
  OnboardingRole,
  { title: string; lead: string; points: string[] }
> = {
  professional: {
    title: "Your profile is live.",
    lead: "Verified providers get up to 3x more requests. Add your ID to get the blue check.",
    points: [
      "Placeholder figure: the 3x number is an assumption until we have our own data.",
      "Requests arrive as a message and a push notification. You have 24 hours to reply.",
      "You are paid the day after the customer confirms the job is done.",
    ],
  },
  vendor: {
    title: "Your store is open.",
    lead: "Shoppers in your area can find you from now on. Add three more products this week and your store appears in the category feed.",
    points: [
      "Orders can be delivered or collected, whichever you set.",
      "Payouts land the next working day after delivery is confirmed.",
    ],
  },
  seller: {
    title: "Your item is listed.",
    lead: "Most used items sell within a week when the photo is clear and the price is honest.",
    points: [
      "Buyers message you in the app — your number stays private until you reply.",
      "Meet in a public place, or use a Proximart rider for delivery.",
    ],
  },
  rental: {
    title: "Your gear is bookable.",
    lead: "People can book it by the day from now on. Keep the calendar up to date so nobody is turned away.",
    points: [
      "The deposit is held by Proximart and released when you confirm the return.",
      "Late returns are charged per day, at your rate.",
    ],
  },
  space: {
    title: "Your space is listed.",
    lead: "Guests can book it from now on. Reply within a few hours and you rank higher in search.",
    points: [
      "House rules are shown before anyone books.",
      "Payouts land the day after check-in.",
    ],
  },
  business: {
    title: "Your business is claimed.",
    lead: "We check your proof within one working day. Meanwhile, your hours are already live on your listing.",
    points: [
      "You will get a message when the claim is confirmed.",
      "Responding to reviews raises your place in local search.",
    ],
  },
};

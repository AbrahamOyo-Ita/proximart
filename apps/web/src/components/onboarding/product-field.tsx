"use client";

import { Input, Textarea } from "@proximart/ui";
import { useState } from "react";
import { ChoiceCards, FieldLabel, FieldError } from "./fields";
import { MoneyField } from "./money-field";
import { SinglePhotoField, type PhotoAsset } from "./photo-field";

export type ItemAnswer = {
  name: string;
  description: string;
  price_naira: number | null;
  condition: string | null;
  photo: PhotoAsset | null;
};

export const emptyItem = (): ItemAnswer => ({
  name: "",
  description: "",
  price_naira: null,
  condition: null,
  photo: null,
});

const CONDITIONS = [
  { value: "like_new", label: "Like new", description: "Barely used, no marks" },
  { value: "good", label: "Good", description: "Works well, small signs of use" },
  { value: "fair", label: "Fair", description: "Works, but visibly used" },
];

/** The first item, which is the only thing a buyer needs to decide. */
export function ItemField({
  value,
  onChange,
  error,
  photoRequired = true,
}: {
  value: ItemAnswer;
  onChange: (next: ItemAnswer) => void;
  error?: string | null;
  photoRequired?: boolean;
}) {
  return (
    <div className="flex flex-col gap-4">
      <SinglePhotoField
        label={photoRequired ? "A photo of the item" : "Photo (optional)"}
        hint="Daylight, plain background, the whole item in frame."
        value={value.photo}
        onChange={(photo) => onChange({ ...value, photo })}
      />

      <Input
        label="What is it?"
        placeholder="Infinix Hot 12, 128GB"
        value={value.name}
        onChange={(event) => onChange({ ...value, name: event.target.value })}
        maxLength={70}
      />

      <Textarea
        label="Anything a buyer should know"
        placeholder="Battery health, what is included, why you are selling."
        value={value.description}
        onChange={(event) => onChange({ ...value, description: event.target.value })}
        maxLength={300}
        rows={3}
      />

      <MoneyField
        label="Your price"
        value={value.price_naira}
        onChange={(price_naira) => onChange({ ...value, price_naira })}
        hint="Buyers can make an offer, so leave a little room."
      />

      <ChoiceCards
        legend="Condition"
        options={CONDITIONS}
        values={value.condition ? [value.condition] : []}
        onChange={(next) => onChange({ ...value, condition: next[0] ?? null })}
        columns={1}
      />

      <FieldError message={error ?? null} />
    </div>
  );
}

/** A quick "is this yours?" panel used before the item step. */
export function PhoneCheckPanel({ phone }: { phone: string }) {
  const [resent, setResent] = useState(false);
  return (
    <div className="flex flex-col gap-3 rounded-md border border-line bg-surface p-3">
      <FieldLabel label="Your phone" hint="Already verified when you created the account." />
      <p className="text-body font-medium text-ink">{phone}</p>
      <button
        type="button"
        onClick={() => setResent(true)}
        className="self-start rounded-sm text-caption font-medium text-brand underline underline-offset-2 hover:text-teal-500 focus-visible:focus-ring focus-visible:outline-none"
      >
        {resent ? "Code sent again — check your messages" : "Send myself a code to be sure"}
      </button>
      <p aria-live="polite" className="sr-only">
        {resent ? "A code was sent to your phone." : ""}
      </p>
    </div>
  );
}

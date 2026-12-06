"use client";

import { BadgeCheck, Lock, ShieldCheck } from "lucide-react";
import { useSessionStore } from "@/stores/session-store";
import { ChoiceCards, FieldLabel, StepNote } from "./fields";
import { SelfieCapture } from "./selfie-capture";

export type IdentityAnswer = {
  document_type: string | null;
  selfie: string | null;
};

const DOCUMENTS = [
  { value: "nin", label: "NIN slip", description: "Fastest — most people have it" },
  { value: "drivers_licence", label: "Driver's licence", description: "Front and back" },
  { value: "passport", label: "Passport", description: "Photo page" },
  { value: "voters_card", label: "Voter's card", description: "The new PVC" },
];

/** Mask 0803 123 4567 → 0803 *** 4567, so the screen never shows a full number. */
export function maskPhone(phone: string): string {
  const digits = phone.replace(/\D/g, "");
  if (digits.length < 7) return phone;
  return `${digits.slice(0, 4)} *** ${digits.slice(-4)}`;
}

/**
 * Verification, in the order it actually gets done.
 *
 * The phone is already proved — we do not ask again. Identity is optional here
 * and says exactly what it unlocks, because a wall at the end of a ten-step
 * form is how people quit.
 */
export function VerificationField({
  value,
  onChange,
  onSkipIdentity,
}: {
  value: IdentityAnswer;
  onChange: (next: IdentityAnswer) => void;
  onSkipIdentity: () => void;
}) {
  const phone = useSessionStore((state) => state.user?.phone ?? "");
  const identityStarted = Boolean(value.document_type || value.selfie);

  return (
    <div className="flex flex-col gap-5">
      <div className="flex items-center gap-3 rounded-md border border-success/40 bg-success-soft p-3">
        <BadgeCheck aria-hidden="true" className="size-5 shrink-0 text-success-ink" strokeWidth={2} />
        <div className="flex flex-col">
          <p className="text-body-sm font-semibold text-ink">Phone verified</p>
          <p className="text-caption text-ink-muted">
            {phone ? maskPhone(phone) : "Your number"} is confirmed. Customers can call you.
          </p>
        </div>
      </div>

      <div className="flex flex-col gap-3">
        <FieldLabel
          label="Identity (optional)"
          hint="The blue check tells people a human confirmed who you are. Verified providers get more requests."
        />
        <ChoiceCards
          options={DOCUMENTS}
          values={value.document_type ? [value.document_type] : []}
          onChange={(next) => onChange({ ...value, document_type: next[0] ?? null })}
          columns={2}
        />
      </div>

      {value.document_type ? (
        <div className="flex flex-col gap-2">
          <FieldLabel
            label="A selfie with your face clearly visible"
            hint="We compare it with the document. It never appears on your profile."
          />
          <SelfieCapture
            value={value.selfie}
            onChange={(selfie) => onChange({ ...value, selfie })}
          />
        </div>
      ) : null}

      <StepNote>
        <span className="inline-flex items-start gap-1.5">
          <Lock aria-hidden="true" className="mt-0.5 size-3.5 shrink-0" strokeWidth={2} />
          Documents are encrypted and seen only by the verification team. Nobody else — not customers,
          not other providers.
        </span>
      </StepNote>

      {!identityStarted ? (
        <button
          type="button"
          onClick={onSkipIdentity}
          className="inline-flex min-h-11 items-center self-start rounded-sm text-body-sm font-medium text-ink-muted underline underline-offset-2 hover:text-ink focus-visible:focus-ring focus-visible:outline-none"
        >
          <ShieldCheck aria-hidden="true" className="mr-1.5 size-4" />
          Skip identity for now — you can add it later
        </button>
      ) : null}
    </div>
  );
}

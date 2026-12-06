"use client";

import { Button, Combobox, Input, cn } from "@proximart/ui";
import { BadgeCheck, ShieldCheck } from "lucide-react";
import { useState } from "react";
import { useBanks, useResolveAccount } from "@/features/onboarding/queries";
import { FieldLabel, StepNote } from "./fields";

export type PayoutAnswer = {
  bank_code: string;
  bank_name: string;
  account_number: string;
  account_name: string | null;
};

/**
 * Where the money goes.
 *
 * The account name comes back from the bank and must be confirmed — paying a
 * stranger's account is the single most expensive mistake in this flow, so we
 * ask people to read the name out loud before continuing.
 */
export function BankField({
  value,
  onChange,
  error,
}: {
  value: PayoutAnswer;
  onChange: (next: PayoutAnswer) => void;
  error?: string | null;
}) {
  const banks = useBanks();
  const resolve = useResolveAccount();
  const [confirmed, setConfirmed] = useState(Boolean(value.account_name));

  const setAccountNumber = (raw: string) => {
    const digits = raw.replace(/\D/g, "").slice(0, 10);
    setConfirmed(false);
    onChange({ ...value, account_number: digits, account_name: null });
    if (digits.length === 10 && value.bank_code) {
      resolve.mutate(
        { bankCode: value.bank_code, accountNumber: digits },
        {
          onSuccess: (result) => {
            onChange({
              ...value,
              account_number: digits,
              account_name: result.account_name ?? null,
            });
          },
        },
      );
    }
  };

  const canResolve = Boolean(value.bank_code) && value.account_number.length === 10;

  return (
    <div className="flex flex-col gap-4">
      <FieldLabel
        label="Bank account"
        hint="Naira only. This is where Proximart pays you, usually the day after a job finishes."
      />

      <Combobox
        label="Bank"
        placeholder={value.bank_name || "Choose your bank"}
        searchPlaceholder="Search banks…"
        emptyMessage="No bank matches that name."
        options={(banks.data ?? []).map((bank) => ({ value: bank.code, label: bank.name }))}
        value={value.bank_code}
        onValueChange={(code) => {
          const bank = (banks.data ?? []).find((entry) => entry.code === code);
          setConfirmed(false);
          onChange({
            ...value,
            bank_code: code,
            bank_name: bank?.name ?? "",
            account_name: null,
          });
        }}
        isLoading={banks.isPending}
      />

      <Input
        label="Account number"
        inputMode="numeric"
        placeholder="0123456789"
        value={value.account_number}
        onChange={(event) => setAccountNumber(event.target.value)}
        maxLength={10}
        hint="Ten digits. We only read the name — no money moves now."
      />

      {resolve.isPending ? (
        <p className="text-body-sm text-ink-muted">Checking that account with the bank…</p>
      ) : null}

      {resolve.isError ? (
        <p role="alert" className="text-body-sm text-danger-ink">
          That account could not be checked. Read the number again, or try another bank.
        </p>
      ) : null}

      {value.account_name ? (
        <div
          className={cn(
            "flex flex-col gap-2 rounded-md border p-3",
            confirmed ? "border-success/40 bg-success-soft" : "border-line bg-surface-muted",
          )}
        >
          <div className="flex items-center gap-2">
            <BadgeCheck aria-hidden="true" className="size-4 text-success-ink" strokeWidth={2} />
            <p className="text-body-sm font-semibold text-ink">{value.account_name}</p>
          </div>
          <p className="text-caption text-ink-muted">
            This is the name the bank has for {value.account_number}. Payments must go to the account
            owner.
          </p>
          {confirmed ? (
            <p className="text-caption font-medium text-success-ink">Confirmed. You are ready to be paid.</p>
          ) : (
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => {
                setConfirmed(true);
                onChange({ ...value, account_name: value.account_name });
              }}
            >
              Yes, that is me
            </Button>
          )}
        </div>
      ) : null}

      {!canResolve && !value.account_name ? (
        <p className="text-caption text-ink-muted">
          Choose a bank and type ten digits, and the account name appears here for you to confirm.
        </p>
      ) : null}

      {error ? (
        <p role="alert" className="text-caption text-danger-ink">
          {error}
        </p>
      ) : null}

      <StepNote>
        <span className="inline-flex items-start gap-1.5">
          <ShieldCheck aria-hidden="true" className="mt-0.5 size-3.5 shrink-0" strokeWidth={2} />
          We store the last four digits for display; the full number is held by our payments partner,
          never in this app.
        </span>
      </StepNote>
    </div>
  );
}

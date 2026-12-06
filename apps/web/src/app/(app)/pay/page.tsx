"use client";

import {
  Badge,
  Button,
  Card,
  Chip,
  EmptyState,
  ErrorState,
  Input,
  PhoneInput,
  SegmentedControl,
  Skeleton,
  cn,
} from "@proximart/ui";
import { Info, Smartphone, Zap, Tv, Wifi } from "lucide-react";
import { useMemo, useState } from "react";
import type { BillCategory, BillProduct } from "@proximart/shared";
import { AIRTIME_PRESETS_KOBO } from "@proximart/shared";
import { useBillProducts } from "@/features/pay/queries";
import { formatNaira, formatNairaAmount, parseNairaToKobo } from "@/lib/money";
import { track } from "@/lib/analytics";

const CATEGORIES: { value: BillCategory; label: string; icon: React.ReactNode }[] = [
  { value: "airtime", label: "Airtime", icon: <Smartphone /> },
  { value: "data", label: "Data", icon: <Wifi /> },
  { value: "electricity", label: "Light", icon: <Zap /> },
  { value: "tv", label: "TV", icon: <Tv /> },
];

/**
 * Proximart Pay catalogue.
 *
 * The selection, validation, pricing and totals are real and run against the
 * bills repository. Checkout is deliberately unavailable: there is no payments
 * backend yet, so the button is disabled with an explanation attached rather
 * than pretending to charge a card.
 */
export default function PayPage() {
  const [category, setCategory] = useState<BillCategory>("airtime");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [target, setTarget] = useState("");
  const [amountNaira, setAmountNaira] = useState("500");
  const [targetError, setTargetError] = useState<string | null>(null);

  const bills = useBillProducts({ category });
  const selected = useMemo(
    () => (bills.data ?? []).find((product) => product.id === selectedId) ?? null,
    [bills.data, selectedId],
  );

  const amountKobo = selected?.amount_kobo ?? parseNairaToKobo(amountNaira);
  const discountKobo = selected ? Math.round((amountKobo * selected.discount_percent) / 100) : 0;

  const targetLabel =
    category === "electricity"
      ? "Meter number"
      : category === "tv"
        ? "Smartcard number"
        : "Phone number";

  const chooseProduct = (product: BillProduct) => {
    setSelectedId(product.id);
    setTargetError(null);
    track({ name: "bill_selected", provider: product.provider, category: product.category });
  };

  const validateTarget = (value: string) => {
    setTarget(value);
    const digits = value.replace(/\D/g, "");
    if (digits.length === 0) {
      setTargetError(null);
      return;
    }
    if (category === "airtime" || category === "data") {
      setTargetError(digits.length === 11 ? null : "Enter an 11-digit Nigerian number");
    } else {
      setTargetError(
        digits.length >= 10 ? null : "Meter and smartcard numbers are at least 10 digits",
      );
    }
  };

  return (
    <div className="pm-container flex flex-col gap-5 py-5">
      <header className="flex flex-col gap-1">
        <h1 className="text-h2 font-semibold text-ink">Proximart Pay</h1>
        <p className="text-body-sm text-ink-muted">
          Airtime, data, light and TV for Calabar and Uyo. Naira in, receipts kept.
        </p>
      </header>

      <SegmentedControl
        label="Bill category"
        fullWidth
        value={category}
        onValueChange={(value) => {
          setCategory(value);
          setSelectedId(null);
          setTarget("");
          setTargetError(null);
        }}
        options={CATEGORIES.map((option) => ({
          value: option.value,
          label: option.label,
          icon: option.icon,
        }))}
      />

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_360px]">
        <section aria-label={`${category} products`} className="flex flex-col gap-3">
          {bills.isPending ? (
            <div className="grid gap-2 sm:grid-cols-2">
              {Array.from({ length: 4 }).map((_, index) => (
                <Skeleton key={index} className="h-24 w-full rounded-lg" />
              ))}
            </div>
          ) : bills.isError ? (
            <ErrorState
              title="Bills could not load"
              description="This is usually a network blip. Nothing has been charged."
              onRetry={() => void bills.refetch()}
              isRetrying={bills.isFetching}
            />
          ) : (bills.data ?? []).length === 0 ? (
            <EmptyState
              size="sm"
              title="No products in this category"
              body="Try another category — airtime and data are always available."
            />
          ) : (
            <ul className="grid gap-2 sm:grid-cols-2">
              {(bills.data ?? []).map((product) => {
                const isSelected = product.id === selectedId;
                return (
                  <li key={product.id}>
                    <button
                      type="button"
                      onClick={() => chooseProduct(product)}
                      aria-pressed={isSelected}
                      className={cn(
                        "flex h-full w-full flex-col gap-1 rounded-lg border bg-surface p-3 text-left shadow-sm",
                        "transition-[border-color,box-shadow] duration-[var(--duration-fast)]",
                        "focus-visible:focus-ring focus-visible:outline-none",
                        isSelected
                          ? "border-brand shadow-md ring-1 ring-brand"
                          : "border-line hover:border-line-strong",
                      )}
                    >
                      <span className="flex items-center justify-between gap-2">
                        <span className="text-body-sm font-semibold text-ink">{product.name}</span>
                        {product.discount_percent > 0 ? (
                          <Badge tone="lime" size="sm">
                            {product.discount_percent}% back
                          </Badge>
                        ) : null}
                      </span>
                      <span className="text-caption text-ink-muted">{product.description}</span>
                      <span className="mt-auto text-body font-semibold text-ink tabular">
                        {product.amount_kobo ? formatNaira(product.amount_kobo) : "You choose"}
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        <Card className="flex h-fit flex-col gap-4 lg:sticky lg:top-[calc(var(--header-height)+16px)]">
          <div className="flex flex-col gap-1">
            <h2 className="text-title font-semibold text-ink">Pay</h2>
            <p className="text-body-sm text-ink-muted">
              {selected ? selected.name : "Choose a product on the left to continue."}
            </p>
          </div>

          {category === "airtime" || category === "electricity" ? (
            <div className="flex flex-col gap-2">
              <span className="text-body-sm font-medium text-ink">Amount</span>
              <div className="flex flex-wrap gap-1.5">
                {AIRTIME_PRESETS_KOBO.map((preset) => (
                  <Chip
                    key={preset}
                    selected={parseNairaToKobo(amountNaira) === preset}
                    onClick={() => setAmountNaira(formatNairaAmount(preset))}
                  >
                    {formatNaira(preset)}
                  </Chip>
                ))}
              </div>
              <Input
                label="Or enter an amount"
                inputMode="numeric"
                value={amountNaira}
                onChange={(event) => setAmountNaira(event.target.value.replace(/[^0-9]/g, ""))}
                leadingIcon={<span className="pl-1 text-body text-ink-muted">₦</span>}
                hint={`Minimum ${formatNaira(10_000)}`}
                error={
                  amountKobo > 0 && amountKobo < 10_000 ? `Minimum is ${formatNaira(10_000)}` : null
                }
              />
            </div>
          ) : null}

          {category === "airtime" || category === "data" ? (
            <PhoneInput
              label={targetLabel}
              value={target}
              onChange={validateTarget}
              error={targetError}
              hint="The number that receives the value."
            />
          ) : (
            <Input
              label={targetLabel}
              inputMode="numeric"
              value={target}
              onChange={(event) => validateTarget(event.target.value.replace(/[^0-9]/g, ""))}
              error={targetError}
              hint={
                category === "electricity"
                  ? "Find it on your meter or last receipt."
                  : "Find it on your decoder or last renewal SMS."
              }
            />
          )}

          <dl className="flex flex-col gap-1.5 border-t border-line pt-3 text-body-sm">
            <div className="flex items-center justify-between">
              <dt className="text-ink-muted">Amount</dt>
              <dd className="font-medium text-ink tabular">{formatNaira(amountKobo)}</dd>
            </div>
            {discountKobo > 0 ? (
              <div className="flex items-center justify-between text-success-ink">
                <dt>Cashback</dt>
                <dd className="font-medium tabular">−{formatNaira(discountKobo)}</dd>
              </div>
            ) : null}
            <div className="flex items-center justify-between border-t border-line pt-1.5">
              <dt className="font-semibold text-ink">Total</dt>
              <dd className="text-title font-semibold text-ink tabular">
                {formatNaira(Math.max(0, amountKobo - discountKobo))}
              </dd>
            </div>
          </dl>

          <Button
            size="lg"
            fullWidth
            disabled
            aria-describedby="pay-disabled-reason"
            className="mt-1"
          >
            Pay {formatNaira(Math.max(0, amountKobo - discountKobo))}
          </Button>

          <p
            id="pay-disabled-reason"
            className="flex items-start gap-2 rounded-md bg-surface-muted p-3 text-caption text-ink-muted"
          >
            <Info
              aria-hidden="true"
              className="mt-0.5 size-3.5 shrink-0 text-brand"
              strokeWidth={1.75}
            />
            Payments are switched off in this preview build. The catalogue, validation and totals
            are wired to the bills repository; charging a card needs the payments backend, which is
            the next milestone. Nothing can be charged today.
          </p>
        </Card>
      </div>
    </div>
  );
}

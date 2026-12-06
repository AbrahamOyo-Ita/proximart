/**
 * Price maths for bookings, rentals and spaces.
 *
 * Every function here is pure and returns integer kobo. The UI renders the
 * result; it never multiplies or divides money itself. That is the whole point:
 * a total that disagrees with the receipt is the fastest way to lose trust in a
 * marketplace, and it usually comes from a stray `/ 100` in a component.
 */

export const SERVICE_FEE_PERCENT = 5;
export const SERVICE_FEE_MIN_KOBO = 10_000;
export const SERVICE_FEE_CAP_KOBO = 250_000;

/** Round to whole kobo, half away from zero, and refuse anything not finite. */
function kobo(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.round(value);
}

function percentOf(amountKobo: number, percent: number): number {
  return kobo((amountKobo * percent) / 100);
}

/** The Proximart service fee: 5%, never below ₦100, never above ₦2,500. */
export function serviceFee(amountKobo: number): number {
  if (amountKobo <= 0) return 0;
  const raw = percentOf(amountKobo, SERVICE_FEE_PERCENT);
  return Math.min(Math.max(raw, SERVICE_FEE_MIN_KOBO), SERVICE_FEE_CAP_KOBO);
}

export type CostLine = {
  key: string;
  label: string;
  /** Negative lines (discounts, deposits returned) are allowed. */
  amount_kobo: number;
  /** A line the customer can point at and ask about, e.g. the refundable deposit. */
  note?: string;
};

export type CostBreakdown = {
  lines: CostLine[];
  subtotal_kobo: number;
  service_fee_kobo: number;
  total_kobo: number;
  /** Money that comes back to the customer — deposits, mostly. */
  refundable_kobo: number;
  /** Total minus refundables: what is actually spent. */
  payable_now_kobo: number;
};

/** Assemble a breakdown from priced lines, with the service fee on the goods. */
export function buildBreakdown(lines: CostLine[], options: { serviceFeeOn?: number } = {}): CostBreakdown {
  const subtotal = lines.reduce((total, line) => total + line.amount_kobo, 0);
  const base = options.serviceFeeOn ?? subtotal;
  const fee = serviceFee(Math.max(0, base));
  const refundable = lines
    .filter((line) => line.key === "deposit")
    .reduce((total, line) => total + Math.max(0, line.amount_kobo), 0);
  const total = subtotal + fee;
  return {
    lines,
    subtotal_kobo: subtotal,
    service_fee_kobo: fee,
    total_kobo: total,
    refundable_kobo: refundable,
    payable_now_kobo: total,
  };
}

/* -------------------------------------------------------------------------- */
/* Rentals                                                                    */
/* -------------------------------------------------------------------------- */

export type RentalQuoteInput = {
  pricePerDayKobo: number;
  /** Optional finer rates. When present they win where they are cheaper. */
  pricePerHourKobo?: number | null;
  pricePerWeekKobo?: number | null;
  depositKobo: number;
  days: number;
  hours?: number;
  /** Owner's minimum, e.g. 2 days. A 1-day request is charged as 2. */
  minDays?: number;
  maxDays?: number;
  deliveryFeeKobo?: number;
  /** Waive the service fee: owner-paid promotions, or a comp. */
  waiveServiceFee?: boolean;
};

export type RentalQuoteResult = CostBreakdown & {
  /** The number of days actually charged (minimum applied). */
  charged_days: number;
  /** True when the minimum forced the charge above what was asked for. */
  minimum_applied: boolean;
  /** True when the request exceeded maxDays; the UI must block it. */
  over_maximum: boolean;
  per_day_kobo: number;
  extra_day_kobo: number;
};

/**
 * A rental for N days, with the owner's minimum honoured.
 *
 * Weekly rate: when the booking reaches 7 days and the weekly price is cheaper
 * than 7 day-rates, each complete week is charged at the weekly rate and the
 * remainder at the day rate. That is what the owner meant when they set it.
 */
export function quoteRental(input: RentalQuoteInput): RentalQuoteResult {
  const requested = Math.max(1, Math.floor(input.days));
  const minDays = Math.max(1, Math.floor(input.minDays ?? 1));
  const maxDays = input.maxDays ?? Number.POSITIVE_INFINITY;
  const chargedDays = Math.max(requested, minDays);
  const overMaximum = chargedDays > maxDays;

  const week = input.pricePerWeekKobo ?? 0;
  const dayRate = input.pricePerDayKobo;
  const hoursOnly = (input.hours ?? 0) > 0 && input.hours !== undefined && chargedDays <= 1;

  let rentalKobo = 0;
  if (hoursOnly && input.pricePerHourKobo) {
    rentalKobo = kobo(input.pricePerHourKobo * Math.max(1, input.hours ?? 0));
  } else if (week > 0 && chargedDays >= 7 && week < dayRate * 7) {
    const weeks = Math.floor(chargedDays / 7);
    const rest = chargedDays % 7;
    rentalKobo = kobo(weeks * week + rest * dayRate);
  } else {
    rentalKobo = kobo(chargedDays * dayRate);
  }

  const lines: CostLine[] = [
    {
      key: "rental",
      label: hoursOnly ? "Rental (hours)" : `Rental × ${chargedDays} day${chargedDays === 1 ? "" : "s"}`,
      amount_kobo: rentalKobo,
    },
  ];

  if (input.deliveryFeeKobo && input.deliveryFeeKobo > 0) {
    lines.push({ key: "delivery", label: "Delivery", amount_kobo: input.deliveryFeeKobo });
  }
  if (input.depositKobo > 0) {
    lines.push({
      key: "deposit",
      label: "Refundable deposit",
      amount_kobo: input.depositKobo,
      note: "Held by Proximart and released when the item comes back.",
    });
  }

  const breakdown = buildBreakdown(lines, {
    serviceFeeOn: input.waiveServiceFee ? 0 : rentalKobo,
  });

  return {
    ...breakdown,
    charged_days: chargedDays,
    minimum_applied: chargedDays > requested,
    over_maximum: overMaximum,
    per_day_kobo: dayRate,
    extra_day_kobo: dayRate,
  };
}

/* -------------------------------------------------------------------------- */
/* Spaces                                                                     */
/* -------------------------------------------------------------------------- */

export type SpaceQuoteInput = {
  priceKobo: number;
  priceUnit: "night" | "day" | "hour";
  /** Nights for short lets, days for halls, hours for studios. */
  units: number;
  /** Short lets usually have a 2-night floor. */
  minUnits?: number;
  cleaningFeeKobo?: number;
  extraGuestFeeKobo?: number;
  guests?: number;
  includedGuests?: number;
  /** Percentage discount for a week, e.g. 10. */
  weeklyDiscountPercent?: number;
  waiveServiceFee?: boolean;
};

export type SpaceQuoteResult = CostBreakdown & {
  charged_units: number;
  minimum_applied: boolean;
  unit_label: "night" | "night(s)" | "day" | "day(s)" | "hour" | "hour(s)";
  per_unit_kobo: number;
};

export function quoteSpace(input: SpaceQuoteInput): SpaceQuoteResult {
  const requested = Math.max(1, Math.floor(input.units));
  const minUnits = Math.max(1, Math.floor(input.minUnits ?? 1));
  const chargedUnits = Math.max(requested, minUnits);

  const base = kobo(chargedUnits * input.priceKobo);
  const discount =
    input.weeklyDiscountPercent && chargedUnits >= 7
      ? -percentOf(base, input.weeklyDiscountPercent)
      : 0;

  const lines: CostLine[] = [
    {
      key: "stay",
      label: `${chargedUnits} ${input.priceUnit}${chargedUnits === 1 ? "" : "s"}`,
      amount_kobo: base,
    },
  ];

  if (discount < 0) {
    lines.push({ key: "discount", label: "Weekly discount", amount_kobo: discount });
  }

  const extraGuests = Math.max(0, (input.guests ?? 0) - (input.includedGuests ?? input.guests ?? 0));
  if (extraGuests > 0 && input.extraGuestFeeKobo) {
    lines.push({
      key: "guests",
      label: `Extra guests × ${extraGuests}`,
      amount_kobo: kobo(extraGuests * input.extraGuestFeeKobo),
    });
  }

  if (input.cleaningFeeKobo && input.cleaningFeeKobo > 0) {
    lines.push({ key: "cleaning", label: "Cleaning", amount_kobo: input.cleaningFeeKobo });
  }

  const breakdown = buildBreakdown(lines, {
    serviceFeeOn: input.waiveServiceFee ? 0 : base + discount,
  });

  const unitLabel: SpaceQuoteResult["unit_label"] =
    input.priceUnit === "night"
      ? chargedUnits === 1
        ? "night"
        : "night(s)"
      : input.priceUnit === "day"
        ? chargedUnits === 1
          ? "day"
          : "day(s)"
        : chargedUnits === 1
          ? "hour"
          : "hour(s)";

  return {
    ...breakdown,
    charged_units: chargedUnits,
    minimum_applied: chargedUnits > requested,
    unit_label: unitLabel,
    per_unit_kobo: input.priceKobo,
  };
}

/* -------------------------------------------------------------------------- */
/* Orders and bills                                                           */
/* -------------------------------------------------------------------------- */

export type OrderQuoteInput = {
  lines: { key: string; label: string; amount_kobo: number }[];
  deliveryFeeKobo?: number;
  /** Pickup removes delivery entirely. */
  pickup?: boolean;
  promoDiscountKobo?: number;
};

export function quoteOrder(input: OrderQuoteInput): CostBreakdown {
  const lines: CostLine[] = input.lines.map((line) => ({ ...line }));
  if (!input.pickup && input.deliveryFeeKobo) {
    lines.push({ key: "delivery", label: "Delivery", amount_kobo: input.deliveryFeeKobo });
  }
  if (input.promoDiscountKobo && input.promoDiscountKobo > 0) {
    lines.push({ key: "promo", label: "Promo", amount_kobo: -input.promoDiscountKobo });
  }
  // Stores do not pay a marketplace fee on goods; delivery is the only extra.
  return buildBreakdown(lines, { serviceFeeOn: 0 });
}

/** Bill payments: amount plus the card/transfer convenience fee, if any. */
export function quoteBill(input: { amountKobo: number; convenienceFeeKobo?: number }): CostBreakdown {
  const lines: CostLine[] = [
    { key: "amount", label: "Amount", amount_kobo: Math.max(0, kobo(input.amountKobo)) },
  ];
  if (input.convenienceFeeKobo) {
    lines.push({
      key: "fee",
      label: "Convenience fee",
      amount_kobo: Math.max(0, kobo(input.convenienceFeeKobo)),
    });
  }
  const subtotal = lines.reduce((total, line) => total + line.amount_kobo, 0);
  return {
    lines,
    subtotal_kobo: subtotal,
    service_fee_kobo: 0,
    total_kobo: subtotal,
    refundable_kobo: 0,
    payable_now_kobo: subtotal,
  };
}

/** "₦4,500 + ₦12,500 deposit" — the short version used on cards. */
export function summariseCost(breakdown: CostBreakdown): {
  total_kobo: number;
  deposit_kobo: number;
  fee_kobo: number;
} {
  return {
    total_kobo: breakdown.total_kobo,
    deposit_kobo: breakdown.refundable_kobo,
    fee_kobo: breakdown.service_fee_kobo,
  };
}

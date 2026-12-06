import { describe, expect, it } from "vitest";
import {
  SERVICE_FEE_CAP_KOBO,
  SERVICE_FEE_MIN_KOBO,
  quoteBill,
  quoteOrder,
  quoteRental,
  quoteSpace,
  serviceFee,
} from "@proximart/shared";

/**
 * These numbers end up on a receipt and in a Paystack charge, so they are
 * tested like money: exact kobo, deposits counted once, minimums honoured.
 */

describe("serviceFee", () => {
  it("takes 5% of the job", () => {
    expect(serviceFee(200_000)).toBe(10_000);
  });

  it("never goes below ₦100 on a tiny job", () => {
    expect(serviceFee(50_000)).toBe(SERVICE_FEE_MIN_KOBO);
  });

  it("never goes above ₦2,500 on a big one", () => {
    expect(serviceFee(50_000_000)).toBe(SERVICE_FEE_CAP_KOBO);
  });

  it("is zero on a zero job, not the minimum", () => {
    expect(serviceFee(0)).toBe(0);
  });
});

describe("quoteRental", () => {
  const base = {
    pricePerDayKobo: 500_000, // ₦5,000
    depositKobo: 2_000_000, // ₦20,000
  };

  it("charges days plus a refundable deposit, and the deposit is not spent", () => {
    const quote = quoteRental({ ...base, days: 3 });
    expect(quote.charged_days).toBe(3);
    expect(quote.subtotal_kobo).toBe(1_500_000 + 2_000_000);
    // The fee is 5% of the rental only — never of the deposit.
    expect(quote.service_fee_kobo).toBe(75_000);
    expect(quote.refundable_kobo).toBe(2_000_000);
    expect(quote.total_kobo).toBe(3_500_000 + 75_000);
  });

  it("honours the owner's minimum stay", () => {
    const quote = quoteRental({ ...base, days: 1, minDays: 2 });
    expect(quote.charged_days).toBe(2);
    expect(quote.minimum_applied).toBe(true);
    expect(quote.lines[0]?.amount_kobo).toBe(1_000_000);
  });

  it("flags a request beyond the owner's maximum", () => {
    const quote = quoteRental({ ...base, days: 30, maxDays: 14 });
    expect(quote.over_maximum).toBe(true);
  });

  it("uses the weekly rate when it is cheaper than seven day rates", () => {
    const quote = quoteRental({
      pricePerDayKobo: 500_000,
      pricePerWeekKobo: 2_500_000, // cheaper than 3.5m
      depositKobo: 0,
      days: 7,
    });
    expect(quote.lines[0]?.amount_kobo).toBe(2_500_000);
  });

  it("bills the leftover days after whole weeks", () => {
    const quote = quoteRental({
      pricePerDayKobo: 500_000,
      pricePerWeekKobo: 2_500_000,
      depositKobo: 0,
      days: 9,
    });
    expect(quote.lines[0]?.amount_kobo).toBe(2_500_000 + 1_000_000);
  });

  it("bills by the hour when the request is a day or less", () => {
    const quote = quoteRental({
      pricePerDayKobo: 5_000_000,
      pricePerHourKobo: 400_000,
      depositKobo: 0,
      days: 1,
      hours: 3,
    });
    expect(quote.lines[0]?.amount_kobo).toBe(1_200_000);
  });

  it("adds delivery to the fee base but never to the deposit", () => {
    const quote = quoteRental({ ...base, days: 1, deliveryFeeKobo: 100_000 });
    expect(quote.subtotal_kobo).toBe(500_000 + 100_000 + 2_000_000);
    expect(quote.service_fee_kobo).toBe(serviceFee(500_000));
  });

  it("refuses to invent money from a non-finite rate", () => {
    const quote = quoteRental({ ...base, days: Number.POSITIVE_INFINITY });
    expect(Number.isFinite(quote.total_kobo)).toBe(true);
  });
});

describe("quoteSpace", () => {
  it("charges nights plus cleaning, with the fee on the stay", () => {
    const quote = quoteSpace({
      priceKobo: 3_500_000,
      priceUnit: "night",
      units: 2,
      cleaningFeeKobo: 500_000,
    });
    expect(quote.lines.find((line) => line.key === "stay")?.amount_kobo).toBe(7_000_000);
    expect(quote.service_fee_kobo).toBe(serviceFee(7_000_000));
    expect(quote.total_kobo).toBe(7_000_000 + 500_000 + 250_000);
  });

  it("applies a two-night minimum to a one-night request", () => {
    const result = quoteSpace({
      priceKobo: 3_500_000,
      priceUnit: "night",
      units: 1,
      minUnits: 2,
    });
    expect(result.charged_units).toBe(2);
    expect(result.minimum_applied).toBe(true);
  });

  it("takes the weekly discount only at seven nights or more", () => {
    const six = quoteSpace({ priceKobo: 1_000_000, priceUnit: "night", units: 6, weeklyDiscountPercent: 10 });
    const seven = quoteSpace({ priceKobo: 1_000_000, priceUnit: "night", units: 7, weeklyDiscountPercent: 10 });
    expect(six.lines.some((line) => line.key === "discount")).toBe(false);
    expect(seven.lines.find((line) => line.key === "discount")?.amount_kobo).toBe(-700_000);
    expect(seven.service_fee_kobo).toBe(serviceFee(6_300_000));
  });

  it("charges extra guests beyond the included number", () => {
    const quote = quoteSpace({
      priceKobo: 2_000_000,
      priceUnit: "day",
      units: 1,
      guests: 12,
      includedGuests: 10,
      extraGuestFeeKobo: 500_000,
    });
    expect(quote.lines.find((line) => line.key === "guests")?.amount_kobo).toBe(1_000_000);
  });
});

describe("quoteOrder and quoteBill", () => {
  it("drops delivery on pickup", () => {
    const pickup = quoteOrder({
      lines: [{ key: "a", label: "Item", amount_kobo: 500_000 }],
      deliveryFeeKobo: 150_000,
      pickup: true,
    });
    // Goods carry no marketplace fee; only delivery would.
    expect(pickup.total_kobo).toBe(500_000);
    expect(pickup.lines.some((line) => line.key === "delivery")).toBe(false);
  });

  it("subtracts a promo before the fee", () => {
    const order = quoteOrder({
      lines: [{ key: "a", label: "Item", amount_kobo: 2_000_000 }],
      promoDiscountKobo: 200_000,
    });
    expect(order.subtotal_kobo).toBe(1_800_000);
    expect(order.service_fee_kobo).toBe(0);
  });

  it("keeps the convenience fee out of the amount for a bill", () => {
    const bill = quoteBill({ amountKobo: 1_000_000, convenienceFeeKobo: 10_000 });
    expect(bill.total_kobo).toBe(1_010_000);
    expect(bill.service_fee_kobo).toBe(0);
    expect(bill.lines.map((line) => line.key)).toEqual(["amount", "fee"]);
  });
});

import { describe, expect, it } from "vitest";
import { quoteRental, quoteSpace, serviceFee } from "@proximart/shared";

/**
 * The calculators behind `/rent/[id]` and `/space/[id]`.
 *
 * These are the numbers a customer reads before deciding to hand over a deposit,
 * so they get the same treatment as money itself: exact kobo, no rounding
 * surprises, deposits excluded from the fee.
 */

describe("quoteRental", () => {
  const base = {
    pricePerDayKobo: 2_000_00, // ₦2,000
    depositKobo: 5_000_00, // ₦5,000
    days: 3,
  };

  it("charges days at the day rate and adds the deposit", () => {
    const quote = quoteRental(base);
    expect(quote.charged_days).toBe(3);
    expect(quote.subtotal_kobo).toBe(6_000_00 + 5_000_00);
    expect(quote.refundable_kobo).toBe(5_000_00);
    expect(quote.total_kobo).toBe(11_000_00 + 300_00); // 5% of 6,000 = 300
  });

  it("never charges the service fee on a deposit", () => {
    const quote = quoteRental({ ...base, depositKobo: 0 });
    expect(quote.service_fee_kobo).toBe(serviceFee(6_000_00));
    const withDeposit = quoteRental({ ...base, depositKobo: 90_000_00 });
    expect(withDeposit.service_fee_kobo).toBe(quote.service_fee_kobo);
  });

  it("applies the owner's minimum and says so", () => {
    const quote = quoteRental({ ...base, days: 1, minDays: 2 });
    expect(quote.charged_days).toBe(2);
    expect(quote.minimum_applied).toBe(true);
    expect(quote.lines[0]?.amount_kobo).toBe(4_000_00);
  });

  it("flags a request over the maximum instead of quietly charging it", () => {
    const quote = quoteRental({ ...base, days: 30, maxDays: 14 });
    expect(quote.over_maximum).toBe(true);
  });

  it("uses the weekly rate when it is cheaper than seven days", () => {
    const quote = quoteRental({
      pricePerDayKobo: 2_000_00,
      pricePerWeekKobo: 10_000_00,
      depositKobo: 0,
      days: 8,
    });
    expect(quote.lines[0]?.amount_kobo).toBe(10_000_00 + 2_000_00);
    expect(quote.lines[0]?.label).toContain("8 days");
  });

  it("uses the hourly rate for a same-day booking", () => {
    const quote = quoteRental({
      pricePerDayKobo: 2_000_00,
      pricePerHourKobo: 400_00,
      depositKobo: 0,
      days: 1,
      hours: 3,
    });
    expect(quote.lines[0]?.amount_kobo).toBe(1_200_00);
    expect(quote.lines[0]?.label).toMatch(/hours/);
  });

  it("adds delivery at cost, and does not charge a fee on it", () => {
    const quote = quoteRental({ ...base, days: 1, deliveryFeeKobo: 500_00 });
    expect(quote.subtotal_kobo).toBe(2_000_00 + 500_00 + 5_000_00);
    // Delivery is a pass-through cost, like the deposit: it is not marked up.
    expect(quote.service_fee_kobo).toBe(serviceFee(2_000_00));
  });

  it("keeps payable-now equal to the total, deposit included, so the copy is honest", () => {
    const quote = quoteRental(base);
    expect(quote.payable_now_kobo).toBe(quote.total_kobo);
    expect(quote.refundable_kobo).toBe(5_000_00);
  });
});

describe("quoteSpace", () => {
  const space = {
    priceKobo: 3_000_00,
    priceUnit: "night" as const,
    units: 2,
    cleaningFeeKobo: 400_00,
  };

  it("charges nights plus cleaning, with the fee on the stay only", () => {
    const quote = quoteSpace(space);
    expect(quote.subtotal_kobo).toBe(6_000_00 + 400_00);
    expect(quote.service_fee_kobo).toBe(serviceFee(6_000_00));
    expect(quote.total_kobo).toBe(6_400_00 + 3_000_00 / 10);
  });

  it("honours a minimum stay and labels the unit", () => {
    const quote = quoteSpace({ ...space, units: 1, minUnits: 3 });
    expect(quote.charged_units).toBe(3);
    expect(quote.minimum_applied).toBe(true);
    expect(quote.unit_label).toBe("night(s)");
  });

  it("applies the weekly discount only from seven nights", () => {
    const six = quoteSpace({ ...space, units: 6, weeklyDiscountPercent: 10 });
    const seven = quoteSpace({ ...space, units: 7, weeklyDiscountPercent: 10 });
    expect(six.lines.some((line) => line.key === "discount")).toBe(false);
    expect(seven.lines.find((line) => line.key === "discount")?.amount_kobo).toBe(-2_100_00);
  });

  it("charges extra guests and leaves the included ones alone", () => {
    const quote = quoteSpace({ ...space, guests: 4, includedGuests: 2, extraGuestFeeKobo: 500_00 });
    expect(quote.lines.find((line) => line.key === "guests")?.amount_kobo).toBe(1_000_00);
  });

  it("labels single units singular and plural correctly", () => {
    expect(quoteSpace({ ...space, units: 1 }).unit_label).toBe("night");
    expect(quoteSpace({ ...space, units: 1, priceUnit: "day" }).unit_label).toBe("day");
  });
});

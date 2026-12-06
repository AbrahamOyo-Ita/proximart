import { describe, expect, it } from "vitest";
import {
  addDeliveryKobo,
  formatNaira,
  formatNairaForInput,
  formatNairaWithUnit,
  lineTotalKobo,
  parseNairaToKobo,
} from "@/lib/money";
import {
  discountPercent,
  formatNaira as formatShared,
  koboToNaira,
  nairaToKobo,
  sumKobo,
} from "@proximart/shared";

/**
 * Money is integer kobo everywhere. These tests exist because a float naira
 * slip is the kind of bug that reaches a customer's receipt.
 */
describe("formatNaira", () => {
  it("formats kobo as Naira with the en-NG currency format", () => {
    expect(formatNaira(4_500_000)).toBe("₦45,000");
    expect(formatNaira(0)).toBe("₦0");
    expect(formatNaira(99)).toBe("₦1");
  });

  it("never renders fractional Naira by default", () => {
    expect(formatNaira(12_345)).not.toContain(".");
  });

  it("matches the shared formatter so app and packages cannot drift", () => {
    expect(formatNaira(1_250_000)).toBe(formatShared(1_250_000));
  });

  it("renders sub-Naira amounts honestly instead of rounding to zero", () => {
    expect(formatNaira(50)).toBe("₦1");
    expect(formatShared(0)).toBe("₦0");
  });

  it("accepts the compact variant for tight rails", () => {
    expect(formatNaira(4_500_000, { compact: true })).toMatch(/₦/);
  });
});

describe("kobo conversion", () => {
  it("converts kobo to naira only at the display boundary", () => {
    expect(koboToNaira(4_500_000)).toBe(45_000);
    expect(koboToNaira(1)).toBe(0.01);
  });

  it("converts naira to integer kobo", () => {
    expect(nairaToKobo(45_000)).toBe(4_500_000);
    expect(nairaToKobo(0.01)).toBe(1);
    expect(nairaToKobo(19.99)).toBe(1_999);
  });

  it("round-trips without drift", () => {
    for (const naira of [0, 1, 12.5, 99.99, 45_000, 1_000_000]) {
      expect(koboToNaira(nairaToKobo(naira))).toBeCloseTo(naira, 2);
    }
  });
});

describe("parseNairaToKobo", () => {
  it("parses what people type, including separators and the naira sign", () => {
    expect(parseNairaToKobo("45,000")).toBe(4_500_000);
    expect(parseNairaToKobo("₦1,250.50")).toBe(125_050);
    expect(parseNairaToKobo(" 500 ")).toBe(50_000);
  });

  it("returns 0 for empty or unusable input rather than NaN", () => {
    expect(parseNairaToKobo("")).toBe(0);
    expect(parseNairaToKobo("abc")).toBe(0);
    expect(parseNairaToKobo(".")).toBe(0);
  });
});

describe("totals", () => {
  it("sums kobo without floating point error", () => {
    expect(sumKobo([1_999, 2_001, 3_000])).toBe(7_000);
    expect(sumKobo([])).toBe(0);
    expect(sumKobo([0.1 * 100, 0.2 * 100])).toBe(30);
  });

  it("multiplies a unit price by quantity in integer kobo", () => {
    expect(lineTotalKobo(1_250_000, 3)).toBe(3_750_000);
    expect(lineTotalKobo(333, 3)).toBe(999);
    expect(lineTotalKobo(1_250_000, -2)).toBe(0);
  });

  it("adds delivery once", () => {
    expect(addDeliveryKobo(4_500_000, 80_000)).toBe(4_580_000);
    expect(addDeliveryKobo(4_500_000, 0)).toBe(4_500_000);
  });

  it("computes a discount percentage from kobo inputs", () => {
    expect(discountPercent(1_800_000, 2_400_000)).toBe(25);
    expect(discountPercent(0, 1_800_000)).toBe(100); // a free item is a 100% discount
    expect(discountPercent(2_400_000, 1_800_000)).toBe(0);
  });
});

describe("input helpers", () => {
  it("formats naira for a form field without the currency symbol", () => {
    expect(formatNairaForInput(4_500_000)).toBe("45000");
    expect(formatNairaForInput(12_345)).toBe("123");
  });

  it("suffixes the unit for per-day pricing", () => {
    expect(formatNairaWithUnit(2_000_000, "/day")).toBe("₦20,000 /day");
  });
});

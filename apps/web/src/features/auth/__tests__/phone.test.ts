import { describe, expect, it } from "vitest";
import { formatPhone, normalizeNigerianPhone, toE164, validateNigerianPhone } from "../phone";

/**
 * Phone handling is the first gate of the whole sign-up flow, and the one place
 * where a wrong answer is invisible: a number with a bad prefix validates, the
 * code goes nowhere, and the person blames the app.
 */
describe("normalizeNigerianPhone", () => {
  it("keeps eleven national digits as they are", () => {
    expect(normalizeNigerianPhone("08031234567")).toBe("08031234567");
  });

  it("strips spaces, dashes and brackets", () => {
    expect(normalizeNigerianPhone("0803 123 4567")).toBe("08031234567");
    expect(normalizeNigerianPhone("0803-123-4567")).toBe("08031234567");
    expect(normalizeNigerianPhone("(0803) 123 4567")).toBe("08031234567");
  });

  it("turns +234 and 234 into a leading zero", () => {
    expect(normalizeNigerianPhone("+2348031234567")).toBe("08031234567");
    expect(normalizeNigerianPhone("2348031234567")).toBe("08031234567");
  });

  it("adds the zero to a ten-digit number typed without it", () => {
    expect(normalizeNigerianPhone("8031234567")).toBe("08031234567");
    expect(normalizeNigerianPhone("9031234567")).toBe("09031234567");
  });

  it("never returns more than eleven digits", () => {
    expect(normalizeNigerianPhone("080312345678901234")).toBe("08031234567");
  });

  it("returns an empty string for letters only", () => {
    expect(normalizeNigerianPhone("call me")).toBe("");
  });
});

describe("validateNigerianPhone", () => {
  it("accepts a real MTN number", () => {
    expect(validateNigerianPhone("08031234567")).toMatchObject({ ok: true, error: null });
  });

  it("accepts the newer 09 ranges", () => {
    for (const number of ["09031234567", "09161234567", "07011234567"]) {
      expect(validateNigerianPhone(number).ok).toBe(true);
    }
  });

  it("is quiet while the number is still being typed", () => {
    const result = validateNigerianPhone("0803");
    expect(result.ok).toBe(false);
    expect(result.error).toBeNull();
  });

  it("stays quiet on a short number instead of scolding mid-typing", () => {
    // Ten of eleven digits is a person still typing, not a mistake yet. The
    // step supplies the sentence if they submit incomplete.
    const result = validateNigerianPhone("0803123456");
    expect(result.ok).toBe(false);
    expect(result.error).toBeNull();
  });

  it("rejects a range that is not a mobile line, in its own words", () => {
    const landline = validateNigerianPhone("07001234567");
    expect(landline.ok).toBe(false);
    expect(landline.error).toMatch(/prefix/i);
  });

  it("accepts the demo's failing number so the error path is reachable", () => {
    // data/mock/auth.ts uses 08000000000 to simulate an SMS failure.
    expect(validateNigerianPhone("08000000000").ok).toBe(true);
  });
});

describe("toE164", () => {
  it("converts a valid national number", () => {
    expect(toE164("0803 123 4567")).toBe("+2348031234567");
  });

  it("returns null for anything invalid", () => {
    expect(toE164("07001234567")).toBeNull();
    expect(toE164("0803")).toBeNull();
  });
});

describe("formatPhone", () => {
  it("groups the number the way people read it aloud", () => {
    expect(formatPhone("08031234567")).toBe("0803 123 4567");
  });

  it("formats partial input without jumping around", () => {
    expect(formatPhone("080")).toBe("080");
    expect(formatPhone("08031")).toBe("0803 1");
    expect(formatPhone("0803123")).toBe("0803 123");
  });
});

/**
 * Nigerian mobile numbers, as people actually type them.
 *
 * Shape: eleven national digits, starting 0, with 7, 8 or 9 next. Prefixes are
 * the ranges the NCC has assigned to MTN, Airtel, Glo and 9mobile; the list is
 * data, not logic, so a new range is a one-line change.
 */

/** 4-digit national prefixes in commercial use. */
export const NIGERIAN_MOBILE_PREFIXES = [
  // MTN
  "0703", "0704", "0706", "0803", "0806", "0810", "0813", "0814", "0816", "0903", "0906", "0913", "0916",
  // Airtel
  "0701", "0708", "0802", "0808", "0812", "0901", "0902", "0904", "0907", "0911", "0912",
  // Glo
  "0705", "0805", "0807", "0811", "0815", "0905", "0915",
  // 9mobile
  "0809", "0817", "0818", "0908", "0909",
  // Reserved / demo: 0800 is not a commercial mobile range, but the mock's
  // scripted "SMS failed" number lives here so that error is reachable in the
  // demo. See data/mock/auth.ts.
  "0800",
] as const;

const PREFIX_SET = new Set<string>(NIGERIAN_MOBILE_PREFIXES);

/** Strip everything that is not a digit and normalise +234 / 234 / 803 to 0803. */
export function normalizeNigerianPhone(input: string): string {
  let digits = input.replace(/\D/g, "");
  if (digits.startsWith("234")) digits = `0${digits.slice(3)}`;
  else if (digits.length === 10 && /^[789]/.test(digits)) digits = `0${digits}`;
  return digits.slice(0, 11);
}

export type PhoneCheck = {
  ok: boolean;
  /** Normalised 11-digit national number, always present. */
  value: string;
  /** Human sentence to show under the field. Null when the number is fine. */
  error: string | null;
};

export function validateNigerianPhone(input: string): PhoneCheck {
  const value = normalizeNigerianPhone(input);
  if (value.length === 0) {
    return { ok: false, value, error: null };
  }
  if (value.length < 11) {
    return { ok: false, value, error: null };
  }
  if (!/^0[789]\d{9}$/.test(value)) {
    return {
      ok: false,
      value,
      error: "Enter an 11-digit Nigerian mobile number, like 0803 123 4567.",
    };
  }
  if (!PREFIX_SET.has(value.slice(0, 4))) {
    return {
      ok: false,
      value,
      error: "That prefix is not a Nigerian mobile line. Check the number and try again.",
    };
  }
  return { ok: true, value, error: null };
}

/** "08031234567" -> "+2348031234567" (E.164), or null when incomplete. */
export function toE164(input: string): string | null {
  const value = normalizeNigerianPhone(input);
  if (!validateNigerianPhone(value).ok) return null;
  return `+234${value.slice(1)}`;
}

/** "0803 123 4567" for display. */
export function formatPhone(input: string): string {
  const value = normalizeNigerianPhone(input);
  if (value.length <= 4) return value;
  if (value.length <= 7) return `${value.slice(0, 4)} ${value.slice(4)}`;
  return `${value.slice(0, 4)} ${value.slice(4, 7)} ${value.slice(7)}`;
}

/**
 * Web-facing money helpers. The arithmetic lives in @proximart/shared/money so
 * PriceTag and the app can never disagree; this module re-exports it and adds
 * the input helpers used by forms (pay an amount, set a price).
 */
export {
  KOBO_PER_NAIRA,
  formatNaira,
  formatNairaAmount,
  koboToNaira,
  nairaToKobo,
  parseNairaToKobo,
  sumKobo,
  discountPercent,
  type FormatNairaOptions,
} from "@proximart/shared";

import { KOBO_PER_NAIRA, formatNaira } from "@proximart/shared";

/** Total for a cart line: unit price × quantity, in kobo. */
export function lineTotalKobo(unitPriceKobo: number, quantity: number): number {
  return Math.round(unitPriceKobo) * Math.max(0, Math.trunc(quantity));
}

/** Splits a total into a band + fee the way delivery pricing is quoted. */
export function addDeliveryKobo(subtotalKobo: number, deliveryFeeKobo: number): number {
  return Math.round(subtotalKobo) + Math.round(deliveryFeeKobo);
}

/** "₦2,500" for an input value: no symbol, no decimals. */
export function formatNairaForInput(kobo: number): string {
  return String(Math.round(Math.round(kobo) / KOBO_PER_NAIRA));
}

/** Used by the Pay screen: "₦500 · MTN 1GB" style summaries. */
export function formatNairaWithUnit(kobo: number, unit: string): string {
  return `${formatNaira(kobo)} ${unit}`.trim();
}

/**
 * Naira / kobo maths. The only place in the codebase allowed to divide by 100.
 *
 * Rule: data stores integer kobo. Display divides by 100 exactly once, here.
 * Floats may never enter the data layer — nairaToKobo() rounds at the boundary
 * so a stray 12.5 naira cannot become fractional kobo.
 */

export const KOBO_PER_NAIRA = 100;

const nairaFormatter = new Intl.NumberFormat("en-NG", {
  style: "currency",
  currency: "NGN",
  maximumFractionDigits: 0,
  minimumFractionDigits: 0,
});

const nairaFormatterWithKobo = new Intl.NumberFormat("en-NG", {
  style: "currency",
  currency: "NGN",
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

export type FormatNairaOptions = {
  /** Show the kobo part as decimals (₦12,500.50). Off by default. */
  showKobo?: boolean;
  /** Compact form for tight spaces: ₦12.5k, ₦1.2m. */
  compact?: boolean;
  /** Use a hyphen-minus instead of the minus sign Intl emits. */
  asciiMinus?: boolean;
};

/** 1250000 -> "₦12,500". Negative kobo (refunds) -> "-₦12,500". */
export function formatNaira(kobo: number, options: FormatNairaOptions = {}): string {
  const naira = assertKobo(kobo) / KOBO_PER_NAIRA;

  let out: string;
  if (options.compact) {
    out = `₦${compactNumber(naira)}`;
  } else {
    out = options.showKobo ? nairaFormatterWithKobo.format(naira) : nairaFormatter.format(naira);
  }

  return options.asciiMinus ? out.replace("−", "-") : out;
}

/** Whole naira, no currency symbol: 1250000 -> "12,500". */
export function formatNairaAmount(kobo: number): string {
  return new Intl.NumberFormat("en-NG", { maximumFractionDigits: 0 }).format(
    assertKobo(kobo) / KOBO_PER_NAIRA,
  );
}

/** 1250000 -> 12500. Use only for display strings or analytics, never for storage. */
export function koboToNaira(kobo: number): number {
  return assertKobo(kobo) / KOBO_PER_NAIRA;
}

/** 12500 -> 1250000. Rounds to the nearest kobo. */
export function nairaToKobo(naira: number): number {
  if (!Number.isFinite(naira)) {
    throw new TypeError(`nairaToKobo received a non-finite value: ${String(naira)}`);
  }
  return Math.round(naira * KOBO_PER_NAIRA);
}

/** "12,500" or "12500.50" or "₦12,500" -> 1250000 kobo. */
export function parseNairaToKobo(input: string): number {
  const cleaned = input.replace(/[^0-9.-]/g, "");
  if (cleaned === "" || cleaned === "-" || cleaned === ".") return 0;
  const parsed = Number.parseFloat(cleaned);
  if (!Number.isFinite(parsed)) return 0;
  return nairaToKobo(parsed);
}

/** Sums kobo safely; the single place cart/order totals are added. */
export function sumKobo(values: readonly number[]): number {
  return values.reduce((total, value) => total + assertKobo(value), 0);
}

/** Percentage discount off the compare-at price, rounded down. 0 when invalid. */
export function discountPercent(
  priceKobo: number,
  compareAtKobo: number | null | undefined,
): number {
  if (!compareAtKobo || compareAtKobo <= priceKobo || priceKobo < 0) return 0;
  return Math.floor(((compareAtKobo - priceKobo) / compareAtKobo) * 100);
}

function assertKobo(kobo: number): number {
  if (!Number.isFinite(kobo)) {
    throw new TypeError(`Expected a finite kobo amount, received: ${String(kobo)}`);
  }
  return Math.round(kobo);
}

function compactNumber(naira: number): string {
  const abs = Math.abs(naira);
  const sign = naira < 0 ? "-" : "";
  if (abs >= 1_000_000) return `${sign}${trimZero(abs / 1_000_000)}m`;
  if (abs >= 1_000) return `${sign}${trimZero(abs / 1_000)}k`;
  return `${sign}${Math.round(abs)}`;
}

function trimZero(value: number): string {
  return value.toFixed(1).replace(/\.0$/, "");
}

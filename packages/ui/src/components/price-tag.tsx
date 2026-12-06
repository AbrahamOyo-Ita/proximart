import { discountPercent, formatNaira } from "@proximart/shared";
import { cn } from "../lib/cn";

export type PriceTagProps = {
  /** Integer kobo, as stored. */
  priceKobo: number;
  /** Optional "was" price, also kobo. */
  compareAtKobo?: number | null;
  /** Prefix for starting prices: "from". */
  from?: boolean;
  /** Suffix unit: "/day", "/night", "/hour". */
  unit?: string;
  size?: "sm" | "md" | "lg" | "xl";
  tone?: "default" | "muted" | "inverse" | "accent";
  showDiscount?: boolean;
  className?: string;
  /** Renders "Negotiable" beside the price instead of a unit. */
  negotiable?: boolean;
};

const sizeMap = {
  sm: "text-body-sm",
  md: "text-body",
  lg: "text-title",
  xl: "text-h2",
} as const;

const compareSizeMap = {
  sm: "text-caption",
  md: "text-body-sm",
  lg: "text-body-sm",
  xl: "text-body",
} as const;

/**
 * One component formats every price in the product, so the naira sign, the
 * thousands separator and the unit suffix can never drift between screens.
 */
export function PriceTag({
  priceKobo,
  compareAtKobo,
  from,
  unit,
  size = "md",
  tone = "default",
  showDiscount = false,
  className,
  negotiable,
}: PriceTagProps) {
  const off = discountPercent(priceKobo, compareAtKobo);

  return (
    <span className={cn("inline-flex flex-wrap items-baseline gap-x-2 gap-y-0.5", className)}>
      <span className="inline-flex items-baseline gap-1">
        {from ? (
          <span
            className={cn(
              "text-body-sm font-normal",
              tone === "inverse" ? "text-white/80" : "text-ink-muted",
            )}
          >
            from
          </span>
        ) : null}
        <span
          className={cn(
            "font-semibold tracking-tight tabular",
            sizeMap[size],
            tone === "default" && "text-ink",
            tone === "muted" && "text-ink-muted",
            tone === "inverse" && "text-white",
            tone === "accent" && "text-accent",
          )}
        >
          {formatNaira(priceKobo)}
        </span>
        {unit ? (
          <span
            className={cn(
              "text-body-sm font-normal",
              tone === "inverse" ? "text-white/80" : "text-ink-muted",
            )}
          >
            /{unit}
          </span>
        ) : null}
        {negotiable ? <span className="text-body-sm text-ink-muted">· Negotiable</span> : null}
      </span>

      {compareAtKobo ? (
        <span
          className={cn(
            "tabular line-through",
            compareSizeMap[size],
            tone === "inverse" ? "text-white/70" : "text-ink-muted",
          )}
        >
          {formatNaira(compareAtKobo)}
        </span>
      ) : null}

      {showDiscount && off > 0 ? (
        <span className="rounded-full bg-accent px-1.5 py-0.5 text-[11px] font-semibold text-ink">
          −{off}%
        </span>
      ) : null}
    </span>
  );
}

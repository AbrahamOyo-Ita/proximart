import { cn } from "@/lib/cn";
import type { CostBreakdown } from "@proximart/shared";

/** ₦12,500 — no kobo noise, no floating point. */
export function formatKobo(kobo: number): string {
  const naira = Math.round(Math.abs(kobo) / 100);
  const sign = kobo < 0 ? "−" : "";
  return `${sign}₦${naira.toLocaleString("en-NG")}`;
}

/**
 * A price breakdown, straight from a `CostBreakdown` computed in kobo.
 *
 * Every line comes from the pure functions in `@proximart/shared/pricing`; this
 * component formats and nothing else, which is what makes "the totals match the
 * receipt" testable.
 */
export function PriceLines({
  breakdown,
  className,
  note,
  emphasiseFee = true,
}: {
  breakdown: CostBreakdown;
  className?: string;
  note?: string;
  emphasiseFee?: boolean;
}) {
  return (
    <div className={cn("flex flex-col gap-2", className)}>
      <dl className="flex flex-col gap-1.5">
        {breakdown.lines.map((line) => (
          <div key={line.key} className="flex items-start justify-between gap-3 text-body-sm">
            <dt className="text-ink-muted">
              {line.label}
              {line.note ? (
                <span className="mt-0.5 block max-w-56 text-caption text-ink-muted/80">{line.note}</span>
              ) : null}
            </dt>
            <dd className="shrink-0 font-medium tabular-nums text-ink">{formatKobo(line.amount_kobo)}</dd>
          </div>
        ))}
        {breakdown.service_fee_kobo > 0 ? (
          <div className="flex items-start justify-between gap-3 text-body-sm">
            <dt className="text-ink-muted">
              Service fee
              <span className="mt-0.5 block max-w-56 text-caption text-ink-muted/80">
                5% of the job, ₦100–₦2,500. Never charged on a deposit.
              </span>
            </dt>
            <dd
              className={cn(
                "shrink-0 font-medium tabular-nums",
                emphasiseFee ? "text-ink" : "text-ink-muted",
              )}
            >
              {formatKobo(breakdown.service_fee_kobo)}
            </dd>
          </div>
        ) : null}
      </dl>
      <div className="flex items-center justify-between border-t border-line pt-2">
        <span className="text-body font-semibold text-ink">Total</span>
        <span className="text-h3 font-semibold tabular-nums text-ink">{formatKobo(breakdown.total_kobo)}</span>
      </div>
      {breakdown.refundable_kobo > 0 ? (
        <p className="rounded-sm bg-teal-50 px-2 py-1.5 text-caption text-brand">
          {formatKobo(breakdown.refundable_kobo)} of this is a refundable deposit, returned when the item
          comes back in the agreed condition.
        </p>
      ) : null}
      {note ? <p className="text-caption text-ink-muted">{note}</p> : null}
    </div>
  );
}

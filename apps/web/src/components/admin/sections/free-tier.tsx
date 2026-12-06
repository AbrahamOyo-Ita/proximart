"use client";

import { Badge, ProgressBar } from "@proximart/ui";
import type { FreeTierMetric } from "@proximart/shared";
import { useFreeTier, usePermissions } from "@/features/admin/queries";
import { AdminCard, AdminSection } from "@/components/admin/section";
import { formatKobo } from "@/components/detail/price-lines";

const WARNING_AT = 70;
const DANGER_AT = 85;

function formatAmount(metric: FreeTierMetric, value: number): string {
  if (metric.unit === "₦") return formatKobo(value);
  if (metric.unit === "GB" || metric.unit === "MB") return `${value.toLocaleString("en-NG")} ${metric.unit}`;
  return `${value.toLocaleString("en-NG")} ${metric.unit}`;
}

function Meter({ metric }: { metric: FreeTierMetric }) {
  const percent = Math.min(100, Math.round((metric.used / metric.limit) * 100));
  const level = percent >= DANGER_AT ? "danger" : percent >= WARNING_AT ? "warning" : "ok";
  const tone = level === "danger" ? "danger" : level === "warning" ? "warning" : "brand";

  return (
    <div className="rounded-lg border border-line bg-surface p-3">
      <div className="flex items-start justify-between gap-2">
        <div>
          <p className="text-[13px] font-medium text-ink">{metric.label}</p>
          <p className="text-[11px] text-ink-muted">{metric.cost_note}</p>
        </div>
        {/* The state is text, not just a colour. */}
        <Badge tone={level === "danger" ? "danger" : level === "warning" ? "warning" : "success"} size="sm">
          {level === "danger" ? "Critical" : level === "warning" ? "Warning" : "Healthy"}
        </Badge>
      </div>

      <p className="mt-2 text-[12px] text-ink tabular-nums">
        {formatAmount(metric, metric.used)} of {formatAmount(metric, metric.limit)} ·{" "}
        <span className="font-semibold">{percent}%</span>
      </p>
      <ProgressBar
        value={metric.used}
        max={metric.limit}
        tone={tone}
        size="sm"
        hideValue
        hideLabel
        label={`${metric.label} usage`}
        className="mt-1"
      />
      <p className="mt-1 text-[11px] text-ink-muted">
        {level === "danger"
          ? `Above ${DANGER_AT}% of the free allowance — upgrade or trim usage this week.`
          : level === "warning"
            ? `Past ${WARNING_AT}% — worth watching before it becomes urgent.`
            : `Below ${WARNING_AT}% of the free allowance.`}
      </p>
    </div>
  );
}

export function FreeTierSection() {
  const { allows } = usePermissions();
  const freeTier = useFreeTier();

  if (!allows("free_tier.view")) {
    return (
      <AdminSection
        title="Free tier usage"
        description="Database, storage, egress, function calls, Cloudflare requests and spend against the free allowances."
      >
        <p className="rounded-md border border-line bg-surface-muted px-3 py-2 text-body-sm text-ink-muted">
          Free tier usage is visible to Admin and Super Admin only.
        </p>
      </AdminSection>
    );
  }

  const metrics = freeTier.data ?? [];
  const alerting = metrics.filter((metric) => (metric.used / metric.limit) * 100 >= WARNING_AT);

  return (
    <AdminSection
      title="Free tier usage"
      description="Every allowance that costs money when it runs out. Warning at 70%, critical at 85% — the words are on the card, not only the colour."
    >
      <AdminCard
        title="This month"
        description={
          alerting.length === 0
            ? "All allowances are below the warning line."
            : `${alerting.length} allowance${alerting.length === 1 ? "" : "s"} above ${WARNING_AT}%: ${alerting
                .map((metric) => metric.label)
                .join(", ")}.`
        }
      >
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {metrics.map((metric) => (
            <Meter key={metric.key} metric={metric} />
          ))}
        </div>
      </AdminCard>
    </AdminSection>
  );
}

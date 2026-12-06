"use client";

import {
  Badge,
  Button,
  Card,
  Chip,
  EmptyState,
  ErrorState,
  SegmentedControl,
  Skeleton,
  cn,
} from "@proximart/ui";
import { ArrowRight, ChevronRight, Info, Sparkles, TrendingDown, TrendingUp } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import {
  PERIOD_LABELS,
  type Period,
  type StatMetric,
  type TodayItem,
  type WorkspaceRole,
} from "@proximart/shared";
import { useWorkspaceOverview, useWorkspaceStats } from "@/features/workspace/queries";
import { formatKobo } from "@/components/detail/price-lines";
import { Sparkline } from "./sparkline";
import { PlanUsage, UpgradeSheet } from "./upgrade-sheet";
import { countdownLabel, useCountdownNow } from "./use-countdown";

const URGENCY: Record<TodayItem["urgency"], { label: string; tone: "danger" | "warning" | "neutral" }> = {
  now: { label: "Needs you now", tone: "danger" },
  soon: { label: "Today", tone: "warning" },
  later: { label: "When you can", tone: "neutral" },
};

export function WorkspaceOverview({ role }: { role: Exclude<WorkspaceRole, "customer"> }) {
  const overview = useWorkspaceOverview(role);
  const [period, setPeriod] = useState<Period>("30d");
  const stats = useWorkspaceStats(role, period);
  const [upgradeOpen, setUpgradeOpen] = useState(false);

  if (overview.isPending) {
    return (
      <div className="flex flex-col gap-4">
        <Skeleton className="h-11 w-64 rounded-md" />
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {Array.from({ length: 4 }).map((_, index) => (
            <Skeleton key={index} className="h-28 w-full rounded-lg" />
          ))}
        </div>
        <Skeleton className="h-64 w-full rounded-lg" />
      </div>
    );
  }

  if (overview.isError) {
    return (
      <ErrorState
        title="This page did not load"
        description="Your leads and orders are safe. Retry in a moment."
        onRetry={() => void overview.refetch()}
        isRetrying={overview.isFetching}
      />
    );
  }

  const data = overview.data;

  return (
    <div className="flex flex-col gap-5">
      <section aria-labelledby="today-heading" className="flex flex-col gap-2">
        <div className="flex items-baseline justify-between gap-2">
          <h2 id="today-heading" className="text-h3 font-semibold text-ink">
            Today
          </h2>
          <p className="text-caption text-ink-muted">
            {data.today.length === 0 ? "Nothing waiting" : `${data.today.length} things`}
          </p>
        </div>

        {data.today.length === 0 ? (
          <EmptyState
            illustration="no-bookings"
            title="No requests yet"
            body="Complete your profile and keep your availability updated. People find you when the work is described clearly."
            action={
              <Button size="sm" onClick={() => setPeriod("7d")}>
                See this week
              </Button>
            }
          />
        ) : (
          <ul className="flex flex-col gap-2">
            {data.today.map((item) => (
              <li key={item.id}>
                <TodayRow item={item} />
              </li>
            ))}
          </ul>
        )}
      </section>

      <section aria-labelledby="stats-heading" className="flex flex-col gap-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 id="stats-heading" className="text-h3 font-semibold text-ink">
            How it is going
          </h2>
          <SegmentedControl
            label="Reporting period"
            size="sm"
            value={period}
            onValueChange={(value) => setPeriod(value)}
            options={(Object.keys(PERIOD_LABELS) as Period[]).map((key) => ({
              value: key,
              label: PERIOD_LABELS[key],
            }))}
          />
        </div>

        {stats.isPending ? (
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            {Array.from({ length: 4 }).map((_, index) => (
              <Skeleton key={index} className="h-28 w-full rounded-lg" />
            ))}
          </div>
        ) : stats.isError ? (
          <ErrorState
            size="sm"
            title="Numbers did not load"
            description="The rest of the page still works."
            onRetry={() => void stats.refetch()}
            isRetrying={stats.isFetching}
          />
        ) : (
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            {(stats.data ?? []).map((metric) => (
              <StatTile key={metric.key} metric={metric} />
            ))}
          </div>
        )}
      </section>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card className="flex flex-col gap-3 p-4">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-h3 font-semibold text-ink">Integrity Score</h2>
            <Badge tone={data.integrity.score >= 85 ? "success" : data.integrity.score >= 70 ? "brand" : "warning"}>
              {data.integrity.score} · {data.integrity.grade}
            </Badge>
          </div>

          <ul className="flex flex-col gap-2">
            {data.integrity.factors.map((factor) => (
              <li key={factor.key} className="flex flex-col gap-1">
                <div className="flex items-baseline justify-between gap-2 text-body-sm">
                  <span className="text-ink">{factor.label}</span>
                  <span className="tabular-nums text-ink-muted">
                    {factor.score} / 100 · {factor.weight}%
                  </span>
                </div>
                <div
                  className="h-1.5 w-full overflow-hidden rounded-full bg-surface-muted"
                  role="presentation"
                >
                  <div
                    className={cn(
                      "h-full rounded-full",
                      factor.score >= 85 ? "bg-success" : factor.score >= 70 ? "bg-brand" : "bg-warning",
                    )}
                    style={{ width: `${factor.score}%` }}
                  />
                </div>
                <p className="text-caption text-ink-muted">{factor.note}</p>
              </li>
            ))}
          </ul>

          <div className="flex items-start gap-2 rounded-md bg-teal-50 p-3">
            <Sparkles aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-brand" />
            <p className="text-body-sm text-ink">
              <span className="font-semibold">One thing to try: </span>
              {data.integrity.tip}
            </p>
          </div>
          <Link href="/help/integrity" className="text-body-sm font-semibold text-brand hover:underline">
            How the score works
          </Link>
        </Card>

        <Card className="flex flex-col gap-3 p-4">
          <h2 className="text-h3 font-semibold text-ink">Your plan</h2>
          <PlanUsage plan={data.plan} onUpgrade={() => setUpgradeOpen(true)} />
          <p className="text-caption text-ink-muted">
            Renews {new Date(data.plan.renewal_at).toLocaleDateString("en-NG", { day: "numeric", month: "short" })}.
            Limits reset then.
          </p>
        </Card>
      </div>

      <UpgradeSheet role={role} plan={data.plan} open={upgradeOpen} onOpenChange={setUpgradeOpen} />
    </div>
  );
}

function TodayRow({ item }: { item: TodayItem }) {
  const now = useCountdownNow();
  const countdown = item.due_at ? countdownLabel(item.due_at, now) : null;
  const urgency = URGENCY[item.urgency];

  return (
    <Link
      href={item.href}
      className={cn(
        "flex items-start gap-3 rounded-lg border bg-surface p-3 hover:bg-surface-muted",
        "focus-visible:focus-ring focus-visible:outline-none",
        item.urgency === "now" ? "border-danger/30" : "border-line",
      )}
    >
      <span className="min-w-0 flex-1">
        <span className="flex flex-wrap items-center gap-1.5">
          <Badge tone={urgency.tone} size="sm">
            {urgency.label}
          </Badge>
          {countdown ? (
            <span
              className={cn(
                "text-caption tabular-nums",
                countdown === "expired" ? "text-danger" : "text-ink-muted",
              )}
            >
              {countdown === "expired" ? "Expired" : countdown}
            </span>
          ) : null}
        </span>
        <span className="mt-1 block text-body font-semibold text-ink">{item.title}</span>
        <span className="block text-body-sm text-ink-muted">{item.detail}</span>
      </span>
      <span className="flex shrink-0 items-center gap-1 pt-1 text-body-sm font-semibold text-orange-600">
        {item.action_label}
        <ChevronRight aria-hidden="true" className="size-4" />
      </span>
    </Link>
  );
}

function StatTile({ metric }: { metric: StatMetric }) {
  const positive = metric.delta_pct >= 0;
  const value =
    metric.format === "kobo"
      ? formatKobo(metric.value)
      : metric.format === "percent"
        ? `${metric.value}%`
        : metric.value.toLocaleString("en-NG");

  return (
    <Card className="flex flex-col gap-1 p-4">
      <p className="text-body-sm text-ink-muted">{metric.label}</p>
      <div className="flex items-end justify-between gap-2">
        <p className="text-h2 font-semibold tabular-nums text-ink">{value}</p>
        <Sparkline
          values={metric.series}
          positive={positive}
          label={`${metric.label}, ${PERIOD_LABELS["30d"]} trend`}
        />
      </div>
      <p className="flex items-center gap-1 text-caption">
        {positive ? (
          <TrendingUp aria-hidden="true" className="size-3.5 text-success" />
        ) : (
          <TrendingDown aria-hidden="true" className="size-3.5 text-danger" />
        )}
        <span className={positive ? "text-success" : "text-danger"}>
          {positive ? "+" : ""}
          {metric.delta_pct}%
        </span>
        <span className="text-ink-muted">vs last period</span>
      </p>
      <p className="text-caption text-ink-muted">{metric.hint}</p>
    </Card>
  );
}

/** The shared "why is this empty" block used by every panel. */
export function PanelEmpty({
  title,
  body,
  action,
}: {
  title: string;
  body: string;
  action?: { label: string; href: string };
}) {
  return (
    <EmptyState
      illustration="no-results"
      title={title}
      body={body}
      action={
        action ? (
          <Link
            href={action.href}
            className="text-body-sm font-semibold text-brand hover:underline"
          >
            {action.label}
          </Link>
        ) : undefined
      }
    />
  );
}

export function InfoNote({ children }: { children: React.ReactNode }) {
  return (
    <p className="flex items-start gap-2 rounded-md bg-surface-muted p-3 text-caption text-ink-muted">
      <Info aria-hidden="true" className="mt-0.5 size-3.5 shrink-0" />
      <span>{children}</span>
    </p>
  );
}

export function PanelHeader({
  title,
  description,
  action,
}: {
  title: string;
  description?: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="flex flex-wrap items-start justify-between gap-2">
      <div>
        <h2 className="text-h3 font-semibold text-ink">{title}</h2>
        {description ? <p className="text-body-sm text-ink-muted">{description}</p> : null}
      </div>
      {action}
    </div>
  );
}

export { Chip, ArrowRight };

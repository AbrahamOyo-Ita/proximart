"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { Badge, Button, ErrorState, SegmentedControl, Skeleton } from "@proximart/ui";
import { ArrowDownRight, ArrowUpRight, Clock } from "lucide-react";
import { ADMIN_RANGES, type AdminKpi, type AdminRange } from "@proximart/shared";
import { useAdminDashboard, usePermissions } from "@/features/admin/queries";
import { AdminCard } from "@/components/admin/section";
import { formatKobo } from "@/components/detail/price-lines";
import { useState } from "react";

const KpiLineChart = dynamic(() => import("@/components/admin/chart").then((module) => module.KpiLineChart), {
  ssr: false,
  loading: () => <Skeleton className="h-10 w-full" />,
});

const PRIORITY_TONE = { high: "danger", medium: "warning", low: "neutral" } as const;

function formatValue(kpi: AdminKpi, value: number): string {
  if (kpi.format === "kobo") return formatKobo(value);
  if (kpi.format === "percent") return `${value}%`;
  return value.toLocaleString("en-NG");
}

function KpiTile({ kpi }: { kpi: AdminKpi }) {
  const flat = kpi.delta_pct === 0;
  const rising = kpi.delta_pct > 0;
  return (
    <div className="flex flex-col gap-1 rounded-lg border border-line bg-surface p-3">
      <div className="flex items-start justify-between gap-2">
        <p className="text-[11px] font-medium text-ink-muted">{kpi.label}</p>
        <span
          className={`inline-flex items-center gap-0.5 text-[11px] font-medium ${
            flat ? "text-ink-muted" : rising ? "text-success-ink" : "text-danger-ink"
          }`}
        >
          {flat ? null : rising ? (
            <ArrowUpRight aria-hidden="true" className="size-3" />
          ) : (
            <ArrowDownRight aria-hidden="true" className="size-3" />
          )}
          {flat ? "no change" : `${Math.abs(kpi.delta_pct)}%`}
        </span>
      </div>
      <p className="text-h2 leading-tight font-semibold text-ink tabular-nums">{formatValue(kpi, kpi.total)}</p>
      {/* Every number carries its time range, in words. */}
      <p className="text-[11px] text-ink-muted">{kpi.range}</p>

      <div className="flex items-center gap-3 text-[11px] text-ink-muted">
        <span>
          Calabar <span className="font-medium text-ink tabular-nums">{formatValue(kpi, kpi.by_city.calabar)}</span>
        </span>
        <span>
          Uyo <span className="font-medium text-ink tabular-nums">{formatValue(kpi, kpi.by_city.uyo)}</span>
        </span>
      </div>

      <KpiLineChart data={kpi.trend} label={kpi.label} format={kpi.format} />
    </div>
  );
}

function NeedsAttention({ range }: { range: AdminRange }) {
  const dashboard = useAdminDashboard(range);
  const items = dashboard.data?.attention ?? [];
  return (
    <AdminCard
      title="Needs attention"
      description="Oldest first. Every row opens the queue it came from."
      bodyClassName="p-0"
    >
      <ul className="divide-y divide-line">
        {items.map((item) => (
          <li key={item.id}>
            <Link
              href={item.href}
              className="flex items-start gap-2 px-3 py-2 hover:bg-surface-muted focus-visible:focus-ring focus-visible:outline-none"
            >
              <Badge tone={PRIORITY_TONE[item.priority]} size="sm" className="mt-0.5 shrink-0 capitalize">
                {item.priority}
              </Badge>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-[13px] font-medium text-ink">{item.title}</span>
                <span className="block truncate text-[11px] text-ink-muted">{item.detail}</span>
              </span>
              <span className="flex shrink-0 items-center gap-1 text-[11px] text-ink-muted">
                <Clock aria-hidden="true" className="size-3" />
                {item.age_hours}h
              </span>
            </Link>
          </li>
        ))}
        {items.length === 0 && !dashboard.isPending ? (
          <li className="px-3 py-6 text-center text-[12px] text-ink-muted">Nothing is waiting. Unusual, and good.</li>
        ) : null}
      </ul>
    </AdminCard>
  );
}

export function DashboardSection() {
  const [range, setRange] = useState<AdminRange>("30d");
  const dashboard = useAdminDashboard(range);
  const { staff, role } = usePermissions();
  const rangeDays = ADMIN_RANGES.find((entry) => entry.value === range)?.days ?? 30;

  if (dashboard.isError) {
    return (
      <ErrorState
        title="The dashboard did not load"
        description="Nothing is lost. Retry — the numbers come from the same data layer as the queues."
        onRetry={() => void dashboard.refetch()}
        isRetrying={dashboard.isFetching}
      />
    );
  }

  if (dashboard.isPending || !dashboard.data) {
    return (
      <div className="flex flex-col gap-4">
        <Skeleton className="h-16 w-full rounded-lg" />
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {Array.from({ length: 8 }).map((_, index) => (
            <Skeleton key={index} className="h-40 w-full rounded-lg" />
          ))}
        </div>
        <Skeleton className="h-64 w-full rounded-lg" />
      </div>
    );
  }

  const data = dashboard.data;
  const split = data.city_split;

  return (
    <div className="flex flex-col gap-4">
      <header className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <p className="text-[11px] font-semibold tracking-widest text-ink-muted uppercase">Operations</p>
          <h1 className="text-h2 font-semibold text-ink">Today, {staff?.name ?? "staff"}</h1>
          <p className="text-body-sm text-ink-muted">
            {role === "super_admin" ? "Super Admin" : role === "admin" ? "Admin" : "Staff"} view · all numbers carry their
            time range
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <SegmentedControl
            label="Dashboard range"
            size="sm"
            value={range}
            onValueChange={setRange}
            options={ADMIN_RANGES.map((entry) => ({ value: entry.value, label: entry.label }))}
          />
          <Button variant="outline" size="sm" onClick={() => void dashboard.refetch()} isLoading={dashboard.isFetching}>
            Refresh
          </Button>
        </div>
      </header>

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {data.kpis.map((kpi) => (
          <KpiTile key={kpi.key} kpi={kpi} />
        ))}
      </div>

      <div className="grid gap-3 lg:grid-cols-3">
        <NeedsAttention range={range} />

        <AdminCard title="City split" description="Users, providers and paid volume by city.">
          <table className="w-full text-left text-[12px]">
            <thead>
              <tr className="text-[10px] tracking-wide text-ink-muted uppercase">
                <th className="pb-1 font-semibold">City</th>
                <th className="pb-1 text-right font-semibold">Users</th>
                <th className="pb-1 text-right font-semibold">Providers</th>
                <th className="pb-1 text-right font-semibold">GMV</th>
              </tr>
            </thead>
            <tbody>
              {split.map((row) => (
                <tr key={row.city} className="border-t border-line">
                  <td className="py-1.5 capitalize">{row.city}</td>
                  <td className="py-1.5 text-right tabular-nums">{row.users.toLocaleString("en-NG")}</td>
                  <td className="py-1.5 text-right tabular-nums">{row.providers.toLocaleString("en-NG")}</td>
                  <td className="py-1.5 text-right tabular-nums">{formatKobo(row.gmv_kobo)}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className="mt-2 text-[11px] text-ink-muted">Users and providers: all time. GMV: last {rangeDays} days, settled only. Switching the range recomputes every tile.</p>
        </AdminCard>

        <AdminCard title="Bookings and orders" description="Live counts by state, from the transaction ledger.">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <p className="text-[10px] font-semibold tracking-wide text-ink-muted uppercase">Bookings</p>
              <ul className="mt-1 flex flex-col gap-0.5 text-[12px]">
                {data.bookings_by_status.map((row) => (
                  <li key={row.status} className="flex justify-between gap-2">
                    <span className="capitalize text-ink-muted">{row.status.replaceAll("_", " ")}</span>
                    <span className="tabular-nums text-ink">{row.count}</span>
                  </li>
                ))}
              </ul>
            </div>
            <div>
              <p className="text-[10px] font-semibold tracking-wide text-ink-muted uppercase">Orders</p>
              <ul className="mt-1 flex flex-col gap-0.5 text-[12px]">
                {data.orders_by_status.map((row) => (
                  <li key={row.status} className="flex justify-between gap-2">
                    <span className="capitalize text-ink-muted">{row.status.replaceAll("_", " ")}</span>
                    <span className="tabular-nums text-ink">{row.count}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
          <p className="mt-2 text-[11px] text-ink-muted">Snapshot at page load; the queues are the source of truth.</p>
        </AdminCard>
      </div>
    </div>
  );
}

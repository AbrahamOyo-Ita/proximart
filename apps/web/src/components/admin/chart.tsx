"use client";

import { Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

export type TrendPoint = { date: string; value: number };

/**
 * The one chart in the console, loaded on demand.
 *
 * Recharts is ~100 KB, so it is a separate chunk fetched after the numbers are
 * already on screen. The KPI must be readable without it; the line is support.
 */
export function KpiLineChart({
  data,
  label,
  format,
}: {
  data: TrendPoint[];
  label: string;
  format: "number" | "kobo" | "percent";
}) {
  const formatValue = (value: number) =>
    format === "kobo"
      ? `₦${Math.round(value / 100).toLocaleString("en-NG")}`
      : format === "percent"
        ? `${value}%`
        : value.toLocaleString("en-NG");

  return (
    <div className="h-10 w-full" aria-hidden="true">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={data} margin={{ top: 4, right: 0, bottom: 0, left: 0 }}>
          <XAxis dataKey="date" hide />
          <YAxis hide domain={["dataMin", "dataMax"]} />
          <Tooltip
            cursor={false}
            contentStyle={{
              borderRadius: 6,
              border: "1px solid var(--color-line)",
              fontSize: 11,
              padding: "4px 8px",
              background: "var(--color-surface)",
              color: "var(--color-ink)",
            }}
            labelFormatter={(value) => String(value)}
            formatter={(value) => [formatValue(Number(value ?? 0)), label]}
          />
          <Line
            type="monotone"
            dataKey="value"
            stroke="var(--color-brand)"
            strokeWidth={1.75}
            dot={false}
            isAnimationActive={false}
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}

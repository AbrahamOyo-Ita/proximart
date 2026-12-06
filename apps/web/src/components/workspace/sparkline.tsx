"use client";

import { useId } from "react";

/**
 * A 7-to-30 point trend line. Deliberately small: it sits under a number that
 * already says the value, so it only has to show direction.
 */
export function Sparkline({
  values,
  positive,
  label,
}: {
  values: number[];
  positive: boolean;
  label: string;
}) {
  const gradientId = useId();
  if (values.length < 2) return null;

  const width = 120;
  const height = 32;
  const min = Math.min(...values);
  const max = Math.max(...values);
  const span = max - min || 1;
  const points = values.map((value, index) => {
    const x = (index / (values.length - 1)) * width;
    const y = height - ((value - min) / span) * (height - 4) - 2;
    return `${x.toFixed(1)},${y.toFixed(1)}`;
  });
  const line = points.join(" ");
  const area = `0,${height} ${line} ${width},${height}`;
  const stroke = positive ? "var(--color-success, #1f7a4d)" : "var(--color-danger, #b42318)";

  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      className="h-8 w-28"
      role="img"
      aria-label={label}
      preserveAspectRatio="none"
    >
      <defs>
        <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={stroke} stopOpacity="0.22" />
          <stop offset="100%" stopColor={stroke} stopOpacity="0" />
        </linearGradient>
      </defs>
      <polygon points={area} fill={`url(#${gradientId})`} />
      <polyline
        points={line}
        fill="none"
        stroke={stroke}
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

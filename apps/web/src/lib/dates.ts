const LAGOS = "Africa/Lagos";

const dateFormatter = new Intl.DateTimeFormat("en-NG", {
  day: "numeric",
  month: "short",
  year: "numeric",
  timeZone: LAGOS,
});

const dayFormatter = new Intl.DateTimeFormat("en-NG", {
  weekday: "short",
  day: "numeric",
  month: "short",
  timeZone: LAGOS,
});

const timeFormatter = new Intl.DateTimeFormat("en-NG", {
  hour: "numeric",
  minute: "2-digit",
  hour12: true,
  timeZone: LAGOS,
});

/** "12 Nov 2026" */
export function formatDate(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "—";
  return dateFormatter.format(date);
}

/** "Thu 12 Nov" */
export function formatDay(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "—";
  return dayFormatter.format(date);
}

/** "9:15 am" — always West Africa Time, whatever the device timezone is. */
export function formatTime(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "—";
  return timeFormatter.format(date).toLowerCase();
}

/** "12 Nov 2026 · 9:15 am" */
export function formatDateTime(iso: string): string {
  return `${formatDate(iso)} · ${formatTime(iso)}`;
}

/** "Just now", "12 min ago", "3 days ago", then a full date after a week. */
export function formatRelative(iso: string, now: Date = new Date()): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "—";
  const diffMs = now.getTime() - date.getTime();
  const minutes = Math.round(diffMs / 60_000);

  if (minutes < 1) return "Just now";
  if (minutes < 60) return `${minutes} min ago`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `${hours} hr${hours === 1 ? "" : "s"} ago`;
  const days = Math.round(hours / 24);
  if (days === 1) return "Yesterday";
  if (days < 7) return `${days} days ago`;
  return formatDate(iso);
}

/** "12–14 Nov 2026", collapsing the shared month and year. */
export function formatDateRange(startIso: string, endIso: string): string {
  const start = new Date(startIso);
  const end = new Date(endIso);
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) return "—";
  if (start.toDateString() === end.toDateString()) return formatDate(startIso);
  const sameMonth =
    start.toLocaleDateString("en-NG", { month: "short", timeZone: LAGOS }) ===
    end.toLocaleDateString("en-NG", { month: "short", timeZone: LAGOS });
  if (sameMonth) {
    return `${start.getDate()}–${formatDate(endIso)}`;
  }
  return `${formatDate(startIso)} – ${formatDate(endIso)}`;
}

/** True when the clock in Lagos is between opens_at and closes_at. */
export function isOpenNow(
  opensAt: string | null,
  closesAt: string | null,
  now = new Date(),
): boolean {
  if (!opensAt || !closesAt) return false;
  const lagosNow = Number(
    new Intl.DateTimeFormat("en-GB", {
      hour: "2-digit",
      minute: "2-digit",
      hour12: false,
      timeZone: LAGOS,
    })
      .format(now)
      .replace(":", ""),
  );
  const open = Number(opensAt.replace(":", ""));
  const close = Number(closesAt.replace(":", ""));
  if (Number.isNaN(lagosNow) || Number.isNaN(open) || Number.isNaN(close)) return false;
  return close > open ? lagosNow >= open && lagosNow < close : lagosNow >= open || lagosNow < close;
}

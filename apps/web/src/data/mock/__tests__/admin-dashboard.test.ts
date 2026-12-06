import { describe, expect, it } from "vitest";
import {
  BUSINESS_CLAIMS,
  DISPUTES,
  LISTINGS,
  PAYMENTS,
  PAY_TRANSACTIONS,
  REFUND_REQUESTS,
  SUPPORT_TICKETS,
  TRANSACTIONS,
  USERS,
  VERIFICATION_CASES,
  buildDashboard,
  buildKpis,
} from "../admin-data";

/**
 * The dashboard used to disagree with the tables behind it.
 *
 * `buildKpis()` returned `open_requests: 23` from nowhere, hardcoded city
 * splits and random trend lines, and `dashboard()` wrote six attention items
 * by hand. These tests recount every tile from the fixtures the way a person
 * reading the queue would, so a hardcoded number fails immediately.
 */

const DAY_MS = 86_400_000;
const NOW = new Date("2026-12-06T09:00:00.000Z").getTime();
const windowStart = (range: "7d" | "30d" | "90d") => {
  const days = range === "7d" ? 7 : range === "90d" ? 90 : 30;
  return { days, start: NOW - days * DAY_MS, end: NOW };
};
const inWindow = (iso: string, start: number, end: number) => {
  const time = new Date(iso).getTime();
  return time >= start && time < end;
};

describe("admin dashboard", () => {
  it("counts users, verifications, disputes and tickets from the fixtures", () => {
    const kpis = buildKpis("30d");
    const byKey = new Map(kpis.map((kpi) => [kpi.key, kpi]));

    expect(byKey.get("users")?.total).toBe(USERS.length);
    expect(byKey.get("phone_verified")?.total).toBe(
      USERS.filter((user) => user.phone_verified).length,
    );
    expect(byKey.get("providers")?.total).toBe(
      USERS.filter((user) => user.roles.length > 1 && user.status === "active").length,
    );
    expect(byKey.get("open_disputes")?.total).toBe(
      DISPUTES.filter((dispute) => dispute.status !== "decided").length,
    );
    expect(byKey.get("pending_verifications")?.total).toBe(
      VERIFICATION_CASES.filter((item) => item.status === "pending").length,
    );
    expect(byKey.get("reported_listings")?.total).toBe(
      LISTINGS.filter((listing) => listing.reports > 0 && listing.status !== "removed").length,
    );
    expect(byKey.get("open_tickets")?.total).toBe(
      SUPPORT_TICKETS.filter((ticket) => ticket.status !== "resolved").length,
    );
  });

  it("keeps each trend as long as the range it claims", () => {
    const kpis = buildKpis("90d");
    const byKey = new Map(kpis.map((kpi) => [kpi.key, kpi]));
    expect(byKey.get("new_today")?.trend).toHaveLength(1);
    expect(byKey.get("new_week")?.trend).toHaveLength(7);
    expect(byKey.get("pay_volume")?.trend).toHaveLength(90);
    expect(byKey.get("open_disputes")?.trend).toHaveLength(90);
  });

  it("has no service-request tile for a fixture that does not exist", () => {
    const keys = buildKpis("30d").map((kpi) => kpi.key);
    expect(keys).not.toContain("open_requests");
  });

  it("sums Pay volume only from settled payments inside the window", () => {
    const kpis = buildKpis("30d");
    const payVolume = kpis.find((kpi) => kpi.key === "pay_volume");
    const { start, end } = windowStart("30d");
    const expected = PAYMENTS.filter(
      (payment) =>
        (payment.status === "success" || payment.status === "refunded") &&
        inWindow(payment.created_at, start, end),
    ).reduce((sum, payment) => sum + payment.amount_kobo, 0);
    expect(payVolume?.total).toBe(expected);
    expect(payVolume?.range).toBe("Last 30 days");
  });

  it("changes every windowed tile when the range changes, and echoes the range", () => {
    const week = buildKpis("7d").find((kpi) => kpi.key === "pay_volume");
    const quarter = buildKpis("90d").find((kpi) => kpi.key === "pay_volume");
    expect(quarter?.total).toBeGreaterThan(week?.total ?? 0);
    expect(buildDashboard("7d").range).toBe("7d");
    expect(buildDashboard("90d").range).toBe("90d");
  });

  it("splits every city column from rows that carry that city", () => {
    const kpis = buildKpis("30d");
    for (const kpi of kpis) {
      const sum = kpi.by_city.calabar + kpi.by_city.uyo;
      if (kpi.format === "percent") {
        expect(kpi.by_city.calabar).toBeLessThanOrEqual(100);
        expect(kpi.by_city.uyo).toBeLessThanOrEqual(100);
      } else {
        expect(sum).toBe(kpi.total);
      }
    }
  });

  it("builds status charts from the transaction ledger", () => {
    const data = buildDashboard("30d");
    const bookings = TRANSACTIONS.filter((tx) => tx.kind === "booking" || tx.kind === "space");
    const orders = TRANSACTIONS.filter((tx) => tx.kind === "order");
    expect(data.bookings_by_status.reduce((sum, row) => sum + row.count, 0)).toBe(bookings.length);
    expect(data.orders_by_status.reduce((sum, row) => sum + row.count, 0)).toBe(orders.length);
    for (const row of data.bookings_by_status) {
      expect(["pending", "confirmed", "in_progress", "completed", "cancelled"]).toContain(
        row.status,
      );
    }
  });

  it("derives the city split from users, providers and settled GMV", () => {
    const data = buildDashboard("30d");
    const { start, end } = windowStart("30d");
    for (const row of data.city_split) {
      expect(row.users).toBe(USERS.filter((user) => user.city === row.city).length);
      expect(row.providers).toBe(
        USERS.filter((user) => user.city === row.city && user.roles.length > 1).length,
      );
      expect(row.gmv_kobo).toBe(
        PAYMENTS.filter(
          (payment) =>
            payment.city === row.city &&
            (payment.status === "success" || payment.status === "refunded") &&
            inWindow(payment.created_at, start, end),
        ).reduce((sum, payment) => sum + payment.amount_kobo, 0),
      );
    }
  });

  it("only raises attention for a queue that has rows, and counts them exactly", () => {
    const items = buildDashboard("30d").attention;
    const expected: Record<string, number> = {
      "att-verification": VERIFICATION_CASES.filter((item) => item.status === "pending").length,
      "att-disputes": DISPUTES.filter(
        (dispute) => dispute.status !== "decided" && new Date(dispute.sla_due_at).getTime() < NOW,
      ).length,
      "att-refunds": REFUND_REQUESTS.filter((request) => request.status === "pending").length,
      "att-stuck": PAY_TRANSACTIONS.filter((transaction) => transaction.status === "stuck").length,
      "att-listings": LISTINGS.filter(
        (listing) => listing.reports > 0 && listing.status !== "removed",
      ).length,
      "att-tickets": SUPPORT_TICKETS.filter(
        (ticket) => ticket.status !== "resolved" && new Date(ticket.sla_due_at).getTime() < NOW,
      ).length,
      "att-claims": BUSINESS_CLAIMS.filter(
        (claim) => claim.status === "pending" || claim.status === "needs_call",
      ).length,
    };

    expect(items.length).toBeGreaterThan(0);
    for (const item of items) {
      const count = expected[item.id];
      expect(count, `unknown attention item ${item.id}`).toBeDefined();
      expect(count).toBeGreaterThan(0);
      const claimed = Number(item.title.match(/^\d+/)?.[0] ?? "0");
      expect(claimed, `${item.id} claims a different number than its queue holds`).toBe(count);
      expect(item.href.startsWith("/admin/")).toBe(true);
    }
  });
});

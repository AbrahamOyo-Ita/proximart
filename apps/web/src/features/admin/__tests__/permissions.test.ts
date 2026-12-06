import { beforeEach, describe, expect, it } from "vitest";
import { ADMIN_PERMISSIONS, can } from "@proximart/shared";
import { mockAdminRepo } from "@/data/mock/admin";

/**
 * The admin console's contract, tested where it can actually fail: the table
 * that decides who may do what, and the refund guard that keeps money honest.
 */

const admin = { actor: "Ifeoma Nnaji", role: "finance" as const };

beforeEach(() => {
  window.localStorage.clear();
});

describe("admin permission table", () => {
  it("keeps refunds with Finance and Super Admin", () => {
    expect(can("finance", "payments.refund")).toBe(true);
    expect(can("super_admin", "payments.refund")).toBe(true);
    expect(can("support", "payments.refund")).toBe(false);
    expect(can("moderator", "payments.refund")).toBe(false);
    expect(can("admin", "payments.refund")).toBe(false);
  });

  it("keeps integrity events away from Support", () => {
    expect(can("support", "integrity.view")).toBe(false);
    expect(can("support", "integrity.add_event")).toBe(false);
    expect(can("resolution", "integrity.add_event")).toBe(true);
  });

  it("only lets Verification, Admin and Super Admin open documents", () => {
    expect(can("verification", "verification.view_document")).toBe(true);
    expect(can("support", "verification.view_document")).toBe(false);
    expect(can("city_manager", "verification.view_document")).toBe(false);
  });

  it("limits permanent bans to Admin and Super Admin but lets others recommend one", () => {
    expect(can("admin", "users.ban")).toBe(true);
    expect(can("moderator", "users.ban")).toBe(false);
    expect(can("moderator", "users.recommend_ban")).toBe(true);
  });

  it("declares a role for every permission, with no accidental silence", () => {
    for (const [permission, roles] of Object.entries(ADMIN_PERMISSIONS)) {
      expect(roles.length, `${permission} has no role`).toBeGreaterThan(0);
    }
  });
});

describe("refund guard", () => {
  it("refuses to refund more than is left on the payment", async () => {
    const page = await mockAdminRepo.refunds({ limit: 50 });
    const request = page.items.find((row) => row.already_refunded_kobo > 0) ?? page.items[0];
    expect(request).toBeDefined();
    if (!request) return;

    await expect(
      mockAdminRepo.decideRefund({
        ...admin,
        id: request.id,
        decision: "approve",
        amount_kobo: request.original_kobo,
        reason: "Testing the over-refund guard with the full original amount",
      }),
    ).rejects.toThrow(/cannot refund/i);
  });

  it("applies a valid partial refund and writes an audit entry", async () => {
    const page = await mockAdminRepo.refunds({ limit: 50 });
    const request = page.items.find((row) => row.status === "pending" && row.already_refunded_kobo > 0);
    expect(request).toBeDefined();
    if (!request) return;

    const remaining = request.original_kobo - request.already_refunded_kobo;
    const updated = await mockAdminRepo.decideRefund({
      ...admin,
      id: request.id,
      decision: "approve",
      amount_kobo: Math.round(remaining / 2),
      reason: "Customer cancelled before the provider arrived; splitting the difference",
    });

    expect(updated.status).toBe("approved");
    const audit = await mockAdminRepo.audit({ query: request.payment_reference, limit: 10 });
    expect(audit.items.some((entry) => entry.action === "refund.approve")).toBe(true);
  });
});

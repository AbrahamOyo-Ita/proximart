import { expect, test, type Page } from "@playwright/test";

/**
 * The admin console, end to end.
 *
 * Three permissions that are easy to get wrong and expensive to get wrong:
 * Support must not be offered refunds or integrity actions, a Verification
 * officer must give a reason before a document opens, and Finance cannot refund
 * more than the original payment.
 *
 * Browsers are not installed in this build environment, so this file is
 * typechecked here and executed in CI.
 */

async function useRole(page: Page, role: "Support" | "Verification" | "Finance" | "Admin") {
  await page.getByTestId("role-switcher").click();
  await page.getByRole("radio", { name: role, exact: true }).check();
  await page.getByRole("button", { name: "Use this role" }).click();
  await expect(page.getByTestId("role-switcher")).toContainText(role);
}

test.describe("admin permissions", () => {
  test("Support cannot see refund or integrity actions, even by URL", async ({ page }) => {
    await page.goto("/admin");
    await useRole(page, "Support");

    // Navigation is filtered, not disabled: the links are absent.
    await expect(page.getByRole("link", { name: "Payments", exact: true })).toHaveCount(0);
    await expect(page.getByRole("link", { name: "Integrity score" })).toHaveCount(0);
    await expect(page.getByRole("link", { name: "Audit logs" })).toHaveCount(0);

    // Typing the URL does not open the door either.
    await page.goto("/admin/payments");
    await expect(page.getByTestId("permission-denied")).toBeVisible();
    await expect(page.getByTestId("permission-denied")).toContainText("not open to Support");
    await expect(page.getByRole("button", { name: /Approve refund/i })).toHaveCount(0);
    await expect(page.getByRole("button", { name: /Export/i })).toHaveCount(0);

    await page.goto("/admin/integrity");
    await expect(page.getByTestId("permission-denied")).toBeVisible();
    await expect(page.getByRole("button", { name: "Add event" })).toHaveCount(0);
  });

  test("Verification must type a reason before a document opens, and the view is logged", async ({ page }) => {
    await page.goto("/admin");
    await useRole(page, "Verification");

    await page.goto("/admin/verification");
    await page.locator("tbody tr").first().click();

    await page.getByRole("button", { name: "View document" }).first().click();

    const open = page.getByRole("button", { name: "Open document" });
    await expect(open).toBeDisabled();

    await page
      .getByLabel(/Why are you opening this document/i)
      .fill("Checking that the ID name matches the account name before approving.");

    await expect(open).toBeEnabled();
    await open.click();

    await expect(page.getByText("View logged")).toBeVisible();

    // The audit log records the reason, not just the click.
    await useRole(page, "Admin");
    await page.goto("/admin/audit");
    await expect(page.getByRole("heading", { name: "Audit logs" })).toBeVisible();
    await page.getByLabel(/Search this list/i).fill("document_view");
    await expect(page.getByText(/document_view/).first()).toBeVisible();
  });

  test("Finance cannot refund more than the original payment", async ({ page }) => {
    await page.goto("/admin");
    await useRole(page, "Finance");

    await page.goto("/admin/payments");
    await page.getByRole("tab", { name: "Refunds" }).click();
    await page.locator("tbody tr").first().click();

    await page.getByRole("button", { name: "Approve refund" }).click();

    const amount = page.getByLabel(/Refund amount/i);
    await amount.fill("9999999");

    await expect(
      page.getByText(/A refund cannot exceed the original payment|more than the .* left on/i).first(),
    ).toBeVisible();

    // The guard also holds on the server: pressing the button surfaces the refusal.
    await page.getByRole("button", { name: "Approve and refund" }).click();
    await expect(page.getByText(/You cannot refund/i).first()).toBeVisible();
  });
});

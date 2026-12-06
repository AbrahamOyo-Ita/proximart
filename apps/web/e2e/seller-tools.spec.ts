import { expect, test, type Page } from "@playwright/test";

/**
 * Seller tools, end to end.
 *
 * Three journeys that matter more than any screenshot: a professional turns a
 * lead into a quote and runs the job through every state, a vendor adds a
 * product and confirms an order, and a rental owner blocks dates that the
 * public listing then refuses to sell.
 *
 * Browsers are not installed in this build environment, so this file is
 * typechecked here and executed in CI.
 */

const PASSWORD = "Proximart123";

/** A 1×1 PNG — enough to exercise the upload path without a fixture file. */
const PNG = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==",
  "base64",
);

async function signIn(page: Page, email: string) {
  await page.goto("/sign-in");
  await page.getByRole("button", { name: /Continue with email/i }).click();
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password").fill(PASSWORD);
  await page.getByRole("button", { name: /^Sign in$/ }).click();
  await expect(page).toHaveURL(/\/home/, { timeout: 10_000 });
}

const iso = (offsetDays: number) =>
  new Date(Date.now() + offsetDays * 86_400_000).toISOString().slice(0, 10);

test.describe("professional workspace", () => {
  test("receives a lead, sends a quote and moves a job through every state", async ({ page }) => {
    await signIn(page, "emeka@proximart.demo");

    // The dashboard is a real screen, not a placeholder: greeting, today list, plan.
    await page.goto("/pro");
    await expect(page.getByRole("heading", { level: 1, name: /Hello, Emeka/ })).toBeVisible();
    await expect(page.getByText("Accepting new work")).toBeVisible();
    await expect(page.getByRole("heading", { name: "Today" })).toBeVisible();

    // Leads inbox → quote builder.
    await page.getByRole("link", { name: "Leads" }).click();
    await expect(page.getByText("Rewire a two-bedroom flat")).toBeVisible();
    await page.getByRole("button", { name: "Send quote" }).first().click();
    await expect(page).toHaveURL(/\/pro\/leads\/lead-001/);

    await page.getByLabel("Description").first().fill("Fault-finding and rewire");
    await page.getByLabel("Unit price in naira").first().fill("45000");
    await expect(page.getByText("Customer pays")).toBeVisible();

    await page.getByRole("button", { name: "Preview as the customer sees it" }).click();
    await expect(page.getByRole("dialog").getByText("₦47,250")).toBeVisible();
    await page.getByRole("button", { name: "Close preview" }).click();

    await page.getByRole("button", { name: "Send quote" }).click();
    await expect(page).toHaveURL(/\/pro\?tab=leads/, { timeout: 10_000 });
    await expect(page.getByText("Quote sent").first()).toBeVisible();

    // The job lifecycle, in order, with the live-location step and after-photos.
    await page.goto("/pro/bookings/pb-001");
    await expect(page.getByRole("heading", { level: 1, name: "Rewire a two-bedroom flat" })).toBeVisible();

    await page.getByRole("button", { name: "I am on the way" }).click();
    await expect(page.getByRole("dialog")).toBeVisible();
    await page.getByRole("button", { name: "On my way" }).click();
    await expect(page.getByText("On the way", { exact: true }).first()).toBeVisible();

    await page.getByRole("button", { name: "I have arrived" }).click();
    await expect(page.getByRole("button", { name: "Start work" })).toBeVisible();

    await page.getByRole("button", { name: "Start work" }).click();
    await page.getByRole("button", { name: "Mark as completed" }).click();
    await page.setInputFiles('input[type="file"]', { name: "after.png", mimeType: "image/png", buffer: PNG });
    await page.getByRole("button", { name: "Complete job" }).click();
    await expect(page.getByText("Job complete. The money releases")).toBeVisible({ timeout: 10_000 });
  });

  test("a plan limit explains itself and opens the upgrade sheet", async ({ page }) => {
    await signIn(page, "emeka@proximart.demo");
    await page.goto("/pro");

    await page.getByRole("button", { name: "Change plan" }).click();
    const sheet = page.getByRole("dialog");
    await expect(sheet.getByText("Plans for your business")).toBeVisible();
    // Prices come from the repository, not from the component.
    await expect(sheet.getByText("₦3,000")).toBeVisible();
    await expect(sheet.getByText("₦7,500")).toBeVisible();
  });
});

test.describe("vendor workspace", () => {
  test("adds a product with a photo and confirms an order", async ({ page }) => {
    await signIn(page, "zainab@proximart.demo");

    await page.goto("/store?tab=products");
    await page.getByRole("link", { name: "New product" }).click();
    await expect(page).toHaveURL(/\/store\/products\/new/);

    await page.getByLabel("Name").fill("Aso-ebi lace — 5 yards");
    await page.getByLabel("Price (₦)").fill("32000");
    await page.getByLabel("Stock").fill("6");
    await page.setInputFiles('input[type="file"]', { name: "product.png", mimeType: "image/png", buffer: PNG });

    await expect(page.getByText("Cover")).toBeVisible();
    await page.getByRole("button", { name: "Create product" }).click();
    await expect(page).toHaveURL(/\/store\?tab=products/, { timeout: 10_000 });
    await expect(page.getByText("Aso-ebi lace — 5 yards").first()).toBeVisible();

    // Orders board → confirm the first order that is waiting.
    await page.goto("/store?tab=orders");
    await page.getByRole("button", { name: "Confirm" }).first().click();
    await expect(page.getByText("Confirmed").first()).toBeVisible({ timeout: 10_000 });
  });
});

test.describe("rental owner workspace", () => {
  test("blocking dates greys them out on the public rental page", async ({ page }) => {
    const from = iso(2);
    const to = iso(4);

    await signIn(page, "iboro@proximart.demo");

    await page.goto("/rentals-manage?tab=calendar");
    await page.getByRole("button", { name: "Block dates" }).click();

    const dialog = page.getByRole("dialog");
    await dialog.getByLabel("From").fill(from);
    await dialog.getByLabel("To").fill(to);
    await dialog.getByLabel("Why").fill("Service and sensor clean");
    await dialog.getByRole("button", { name: "Block" }).click();

    await expect(page.getByText("Dates blocked")).toBeVisible({ timeout: 10_000 });

    // The public listing reads the same store, so a customer cannot pick them.
    await page.goto("/rent/sony-a7-iii-24-70mm-2");
    await expect(page.locator(`[data-date="${from}"]`)).toBeDisabled();
    await expect(page.locator(`[data-date="${to}"]`)).toBeDisabled();
  });
});

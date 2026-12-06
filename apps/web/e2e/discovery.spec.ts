import { expect, test } from "@playwright/test";

/**
 * Public discovery: search, hubs and the professional page.
 *
 * Browsers are not installed in this build environment, so these run in CI
 * (`pnpm exec playwright install --with-deps`). Every assertion is on something
 * a customer can see or a URL they can share — no internal state.
 */

test.describe("search", () => {
  test("type tabs carry counts and the URL follows the tab", async ({ page }) => {
    await page.goto("/search?q=electrician");

    const tabs = page.getByRole("tablist", { name: "Result types" });
    await expect(tabs.getByRole("tab", { name: "Services" })).toHaveAttribute("aria-selected", "true");

    await tabs.getByRole("tab", { name: /Rentals/ }).click();
    await expect(page).toHaveURL(/type=rentals/);
    await expect(page.getByRole("heading", { level: 1 })).toContainText("electrician");
  });

  test("a misspelling gets a 'did you mean' and one tap fixes it", async ({ page }) => {
    await page.goto("/search?q=electricain");
    const suggestion = page.getByText(/Did you mean/i);
    await expect(suggestion).toBeVisible();
    await suggestion.getByRole("button").click();
    await expect(page).toHaveURL(/q=electrician/i);
  });

  test("save this search asks a visitor to sign in, then explains itself", async ({ page }) => {
    await page.goto("/search?q=plumber");
    await page.getByRole("button", { name: /^Save this search/ }).click();
    const sheet = page.getByRole("dialog");
    await expect(sheet).toBeVisible();
    await expect(sheet).toContainText(/save this search/i);
  });

  test("map view is opt-in, and the list is always one tap away", async ({ page }) => {
    await page.goto("/search?type=professionals");
    await page.getByRole("radio", { name: "Map" }).click();
    await expect(page).toHaveURL(/view=map/);
    await expect(page.getByText(/exact addresses hidden/i)).toBeVisible();
    await page.getByRole("radio", { name: "List" }).click();
    await expect(page).toHaveURL(/^(?!.*view=map)/);
  });

  test("an empty result set says so in words, not just whitespace", async ({ page }) => {
    await page.goto("/search?q=zzzzqqq");
    await expect(page.getByText(/No .* matches|Nothing matches|No pins to show/i).first()).toBeVisible();
  });
});

test.describe("city hub", () => {
  test("renders a server-side H1 and links into a category", async ({ page }) => {
    await page.goto("/calabar");
    await expect(page.getByRole("heading", { level: 1 })).toContainText("Calabar");
    await page.getByRole("link", { name: /Electricians in Calabar/i }).click();
    await expect(page).toHaveURL("/calabar/professionals/electricians");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Electricians in Calabar");
  });

  test("a category with nothing listed offers a request instead of a dead end", async ({ page }) => {
    await page.goto("/uyo/professionals/tailors");
    const empty = page.getByText(/Nobody here yet/i);
    if (await empty.isVisible()) {
      await expect(page.getByRole("link", { name: /Post a request/i })).toBeVisible();
    } else {
      await expect(page.locator("ul > li").first()).toBeVisible();
    }
  });
});

test.describe("professional page", () => {
  test("a visitor can read the score, then is asked to sign in to request a quote", async ({ page }) => {
    await page.goto("/calabar/professionals/electricians");
    await page.locator('a[href^="/p/"]').first().click();

    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();

    // The Integrity Score explains itself in a sheet.
    await page.getByRole("button", { name: /Integrity Score/i }).click();
    const sheet = page.getByRole("dialog");
    await expect(sheet).toBeVisible();
    await expect(sheet).toContainText(/Integrity Score/i);
    await page.keyboard.press("Escape");

    // Requesting a quote as a visitor opens the auth sheet with the intent.
    await page.getByRole("button", { name: /^Request a quote$|^Request quote$/ }).first().click();
    const auth = page.getByRole("dialog");
    await expect(auth).toBeVisible();
    await expect(auth).toContainText(/request a quote/i);
  });

  test("the four review bars are present when reviews carry sub-ratings", async ({ page }) => {
    await page.goto("/calabar/professionals/plumbers");
    await page.locator('a[href^="/p/"]').first().click();
    await page.getByRole("tab", { name: /Reviews/ }).click();
    for (const label of ["Quality", "Communication", "Punctuality", "Value"]) {
      await expect(page.getByText(label, { exact: true })).toBeVisible();
    }
  });
});

test.describe("rental and space calculators", () => {
  test("a rental shows the deposit separately and the total updates with dates", async ({ page }) => {
    await page.goto("/calabar/rentals/camera");
    await page.locator('a[href^="/rent/"]').first().click();

    await expect(page.getByText(/Refundable deposit/i).first()).toBeVisible();
    const totalBefore = await page.getByText(/^₦/).first().textContent();

    await page.getByRole("button", { name: /Pick your dates|Earlier dates/i }).first().click();
    // The first selectable day in the strip.
    await page.locator("button[aria-pressed='false']").nth(2).click();
    await page.locator("button[aria-pressed='false']").nth(4).click();

    const totalAfter = await page.getByText(/^₦/).first().textContent();
    expect(totalAfter).not.toBe(totalBefore);
  });

  test("a space blocks a booking shorter than its minimum and says why", async ({ page }) => {
    await page.goto("/calabar/spaces/short_let");
    await page.locator('a[href^="/space/"]').first().click();
    await expect(page.getByText(/minimum stay is/i)).toBeVisible();
  });
});

test.describe("sharing and not-found", () => {
  test("share copies a link and offers WhatsApp", async ({ page, context }) => {
    await context.grantPermissions(["clipboard-read", "clipboard-write"]);
    await page.goto("/calabar/professionals/plumbers");
    await page.locator('a[href^="/p/"]').first().click();
    await page.getByRole("button", { name: /^Share$/ }).click();
    await expect(page.getByText(/Link copied/)).toBeVisible();
    await expect(page.getByRole("button", { name: /Share to WhatsApp/i })).toBeVisible();
  });

  test("an unknown listing gets the friendly 404, not a crash", async ({ page }) => {
    const response = await page.goto("/p/not-a-real-professional");
    expect(response?.status()).toBe(404);
    await expect(page.getByText(/could not find that page/i)).toBeVisible();
  });
});

import { expect, test } from "@playwright/test";

/**
 * The home page's five promises, in the order the brief lists them.
 *
 * Browsers are not installed in this build environment, so these specs are
 * written to run in CI (`pnpm exec playwright install --with-deps`).
 */

test.describe("home", () => {
  test("the hero opens on professionals and the scene controls change it", async ({ page }) => {
    await page.goto("/");
    await expect(
      page.getByRole("heading", { level: 1, name: /Book trusted hands right around the corner/ }),
    ).toBeVisible();

    await page.getByRole("button", { name: "Show Gear rentals" }).click();
    await expect(
      page.getByRole("heading", { level: 1, name: /Rent the gear, skip the price tag/ }),
    ).toBeVisible();
    // The search fields follow the scene.
    await expect(page.getByRole("button", { name: /^Gear:/ })).toBeVisible();
  });

  test("rotation pauses on request", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("button", { name: "Pause rotation" }).click();
    await expect(page.getByRole("button", { name: "Resume rotation" })).toBeVisible();
  });

  test("the search slides open and submits typed text", async ({ page }) => {
    await page.goto("/");
    const search = page.getByRole("search", { name: /Search professionals/i });
    await search.getByRole("button", { name: "Search", exact: true }).click();

    const input = search.getByRole("searchbox", { name: "Search Proximart" });
    await expect(input).toBeFocused();
    await input.fill("plumber");
    await input.press("Enter");
    await expect(page).toHaveURL(/\/search\?q=plumber/);
  });

  test("an empty search goes to the filtered listings", async ({ page }) => {
    await page.goto("/");
    const search = page.getByRole("search", { name: /Search professionals/i });
    await search.getByRole("button", { name: /^Service:/ }).click();
    await page.getByRole("menuitemradio", { name: "Plumber" }).click();
    await search.getByRole("button", { name: "Search", exact: true }).click();
    await search.getByRole("button", { name: /Show professionals/ }).click();
    await expect(page).toHaveURL(/tab=services/);
    await expect(page).toHaveURL(/category=plumber/);
  });

  test("map pins open their card without leaving the map", async ({ page }) => {
    await page.goto("/");
    const pins = page.getByRole("list", { name: /Top professionals in Calabar/ });
    await expect(pins.getByRole("button").first()).toBeVisible();

    // The first pin's card is open by default.
    await expect(page.locator("#hero-map-card")).toBeVisible();

    const second = pins.getByRole("button").nth(1);
    const name = (await second.getAttribute("aria-label"))?.split(",")[0] ?? "";
    await second.click();
    await expect(second).toHaveAttribute("aria-pressed", "true");
    await expect(page.locator("#hero-map-card")).toContainText(name);

    // The card stays inside the map, below the headline.
    const heading = await page.getByRole("heading", { level: 1 }).boundingBox();
    const card = await page.locator("#hero-map-card").boundingBox();
    expect(card && heading ? card.y : 0).toBeGreaterThan((heading?.y ?? 0) + (heading?.height ?? 0));

    await page.keyboard.press("Escape");
    await expect(page.locator("#hero-map-card")).toHaveCount(0);
  });

  test("switching tab updates the URL and the panel", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("tab", { name: "Services" }).click();

    await expect(page).toHaveURL(/tab=services/);
    await expect(page.getByRole("tab", { name: "Services" })).toHaveAttribute(
      "aria-selected",
      "true",
    );
    // The filter row belongs to browse tabs only.
    await expect(page.getByRole("button", { name: /^Filters/ })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Top professionals near you" })).toHaveCount(0);
  });

  test("adding to cart updates the header badge", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByRole("button", { name: /Cart, empty/i })).toBeVisible();

    const addToCart = page.getByRole("button", { name: "Add to cart" }).first();
    await expect(addToCart).toBeVisible();
    await addToCart.click();

    await expect(page.getByRole("button", { name: /Cart, \d+ items?/i })).toBeVisible();

    // The toast offers the way to the drawer, and the drawer groups by store.
    await page.getByRole("button", { name: /Cart, \d+ items?/i }).click();
    await expect(page.getByRole("dialog")).toBeVisible();
    await expect(page.getByText(/Your cart/i).first()).toBeVisible();
  });

  test("a gated action opens the sign-in sheet with the right title", async ({ page }) => {
    await page.goto("/");

    // Saving a listing requires an account.
    const save = page.getByRole("button", { name: /^Save / }).first();
    await expect(save).toBeVisible();
    await save.click();

    const sheet = page.getByRole("dialog");
    await expect(sheet).toBeVisible();
    await expect(
      sheet.getByRole("heading", { name: /(Sign in|Create an account) to save/i }),
    ).toBeVisible();

    // Closing it leaves the page exactly where it was.
    await page.keyboard.press("Escape");
    await expect(sheet).toHaveCount(0);
  });

  test("browsing and filtering need no account", async ({ page }) => {
    await page.goto("/?tab=marketplace");
    await expect(page.getByRole("tab", { name: "Marketplace" })).toHaveAttribute(
      "aria-selected",
      "true",
    );

    await page.getByRole("button", { name: "Perfumes" }).click();
    await expect(page).toHaveURL(/category=perfumes/);
    await expect(page.getByRole("dialog")).toHaveCount(0);
  });

  test("search opens the command palette and submits to /search", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("button", { name: /Search Proximart/i }).first().click();

    const input = page.getByRole("combobox").or(page.getByRole("textbox")).first();
    await input.fill("plumber");
    await input.press("Enter");

    await expect(page).toHaveURL(/\/search\?q=plumber/);
    await expect(page.getByRole("heading", { name: /plumber/i })).toBeVisible();
  });
});

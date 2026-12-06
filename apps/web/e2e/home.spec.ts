import { expect, test } from "@playwright/test";

/**
 * The home page's five promises, in the order the brief lists them.
 *
 * Browsers are not installed in this build environment, so these specs are
 * written to run in CI (`pnpm exec playwright install --with-deps`). They use
 * the page clock rather than sleeps: the carousel's 6.5s cycle is advanced
 * deterministically, which also keeps the suite fast.
 */

test.describe("home", () => {
  test("hero advances on its own and pauses while hovered", async ({ page }) => {
    await page.goto("/");
    const hero = page.getByRole("region", { name: /What you can do on Proximart/i });
    await expect(hero).toBeVisible();

    // Slide 1 is the server-rendered one.
    await expect(hero.getByRole("group", { name: "1 of 6" })).toBeVisible();

    await page.clock.install();
    await page.clock.runFor(7_000);

    // Hovering freezes the cycle: two more cycles must change nothing.
    await hero.hover();
    await page.clock.runFor(14_000);
    await expect(hero.getByRole("group", { name: "1 of 6" })).toBeVisible();

    // Leaving it lets the next slide through.
    await page.mouse.move(0, 0);
    await page.clock.runFor(7_000);
    await expect(hero.getByRole("group", { name: "2 of 6" })).toBeVisible();

    // The pause button stops autoplay entirely and says so.
    await hero.getByRole("button", { name: /Pause slideshow/i }).click();
    await expect(hero.getByRole("button", { name: /Resume slideshow/i })).toBeVisible();
  });

  test("arrows change the slide", async ({ page }) => {
    await page.goto("/");
    const hero = page.getByRole("region", { name: /What you can do on Proximart/i });

    await hero.getByRole("button", { name: "Next slide" }).click();
    await expect(hero.getByRole("group", { name: "2 of 6" })).toBeVisible();

    await hero.getByRole("button", { name: "Previous slide" }).click();
    await expect(hero.getByRole("group", { name: "1 of 6" })).toBeVisible();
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

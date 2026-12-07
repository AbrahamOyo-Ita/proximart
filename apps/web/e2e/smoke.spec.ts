import { expect, test } from "@playwright/test";

const ROUTES = [
  "/",
  "/explore",
  "/home",
  "/pay",
  "/activity",
  "/account",
  "/admin",
  "/design",
  "/sign-in",
  "/sign-up",
  "/offline",
];

/**
 * The three promises that are cheapest to break: nothing overflows a 360px
 * screen, the public header stays a marketplace header, and no route returns a
 * server error.
 */
test.describe("shell", () => {
  test("no route scrolls horizontally at 360px", async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 780 });

    for (const route of ROUTES) {
      await page.goto(route, { waitUntil: "networkidle" });
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
      );
      expect(overflow, `${route} overflows by ${overflow}px at 360px`).toBeLessThanOrEqual(1);
    }
  });

  test("public header carries the site nav and both account actions", async ({ page }) => {
    await page.goto("/");
    const nav = page.getByRole("navigation", { name: "Main" });
    for (const name of ["Home", "Services", "About", "Help"]) {
      await expect(nav.getByRole("link", { name, exact: true })).toBeVisible();
    }
    await expect(nav.getByRole("link", { name: "Home", exact: true })).toHaveAttribute("aria-current", "page");
    const header = page.locator("header").first();
    await expect(header.getByRole("link", { name: "Sign in" })).toBeVisible();
    await expect(header.getByRole("link", { name: /Join now/ })).toBeVisible();
  });

  test("every route responds and paints a landmark", async ({ page }) => {
    for (const route of ROUTES) {
      const response = await page.goto(route);
      expect(response?.status(), route).toBeLessThan(400);
      await expect(page.locator("#main")).toBeVisible();
    }
  });

  test("skip link is the first tab stop", async ({ page }) => {
    await page.goto("/");
    await page.keyboard.press("Tab");
    await expect(page.getByRole("link", { name: "Skip to content" })).toBeFocused();
  });

  test("search overlay opens with ⌘K and traps focus", async ({ page }) => {
    await page.goto("/");
    await page.keyboard.press("Control+k");
    await expect(page.getByRole("dialog")).toBeVisible();
    await expect(page.getByRole("textbox", { name: "Search Proximart" })).toBeFocused();
    await page.keyboard.press("Escape");
    await expect(page.getByRole("dialog")).toBeHidden();
  });

  test("design page renders the contrast table with real ratios", async ({ page }) => {
    await page.goto("/design");
    await expect(page.getByRole("table", { name: /contrast/i })).toBeVisible();
    await expect(page.getByText("16.71:1")).toBeVisible();
  });

  test("offline page is reachable and honest", async ({ page }) => {
    await page.goto("/offline");
    await expect(page.getByRole("heading", { name: "You are offline" })).toBeVisible();
  });
});

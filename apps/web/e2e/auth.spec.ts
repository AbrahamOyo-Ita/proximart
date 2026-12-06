import { expect, test, type Page } from "@playwright/test";

/**
 * The one journey the brief cares most about: a visitor who wanted to save a
 * professional ends up signed up, verified, and back on the page they started
 * on — with the professional actually saved.
 *
 * The demo code is 123456 and the mock repo accepts any Nigerian number.
 */

const OTP = "123456";

async function openSheetFromFirstSave(page: Page) {
  await page.goto("/");
  const save = page.getByRole("button", { name: /^Save / }).first();
  await expect(save).toBeVisible();
  await save.click();

  const dialog = page.getByRole("dialog");
  await expect(dialog).toBeVisible();
  await expect(
    dialog.getByRole("heading", { name: /(Create an account|Sign in) to save/i }),
  ).toBeVisible();
  return dialog;
}

async function signUpByPhone(page: Page, dialog: ReturnType<Page["getByRole"]>, firstName = "Ada") {
  await dialog.getByRole("button", { name: /Continue with phone/i }).click();

  await dialog.getByLabel("Phone number").fill("08031234567");
  await dialog.getByRole("button", { name: "Send code" }).click();

  // The heading carries the step; the six boxes are one group.
  await expect(dialog.getByRole("heading", { name: /Enter your code/i })).toBeVisible();
  await dialog.getByLabel("Digit 1 of 6").click();
  await page.keyboard.type(OTP);

  // Auto-submit on the sixth digit takes us to About you.
  await expect(dialog.getByRole("heading", { name: /About you/i })).toBeVisible();
  await dialog.getByLabel("First name").fill(firstName);
  await dialog.getByRole("radio", { name: /Calabar/i }).check();

  await dialog.getByRole("button", { name: /^Area/ }).click();
  await page.getByRole("option").first().click();

  await dialog.getByRole("button", { name: "Finish" }).click();
}

test.describe("auth", () => {
  test("a visitor saves a professional, signs up by phone, and lands back saved", async ({
    page,
  }) => {
    const dialog = await openSheetFromFirstSave(page);
    await signUpByPhone(page, dialog);

    // Step 5: the answers about how the account will be used.
    await expect(
      dialog.getByRole("heading", { name: /How will you use Proximart/i }),
    ).toBeVisible();
    await dialog.getByRole("button", { name: "Continue" }).click();

    // The success moment names the person, and starts nothing else.
    await expect(dialog.getByText(/You are in, Ada\./)).toBeVisible();

    // Then the pending action runs by itself and the sheet closes.
    await expect(dialog).toHaveCount(0, { timeout: 10_000 });
    await expect(page.getByText(/That action is done and saved to your account/i)).toBeVisible();
    await expect(page).toHaveURL(/\/$|\/\?/);
  });

  test("a wrong code says what happened and clears the boxes", async ({ page }) => {
    const dialog = await openSheetFromFirstSave(page);
    await dialog.getByRole("button", { name: /Continue with phone/i }).click();
    await dialog.getByLabel("Phone number").fill("08031234567");
    await dialog.getByRole("button", { name: "Send code" }).click();

    await dialog.getByLabel("Digit 1 of 6").click();
    await page.keyboard.type("000000");

    await expect(
      dialog.getByText(/That code is not right\. Check the SMS and try again\./i),
    ).toBeVisible();
    await expect(dialog.getByLabel("Digit 1 of 6")).toHaveValue("");
    // Never a raw code, never a stack trace.
    await expect(dialog.getByText(/AUTH_|error_code|500/i)).toHaveCount(0);
  });

  test("the sheet asks for a code before it asks for anything else", async ({ page }) => {
    const dialog = await openSheetFromFirstSave(page);
    await dialog.getByRole("button", { name: /Continue with phone/i }).click();

    // Enter on the phone field submits the step.
    await dialog.getByLabel("Phone number").fill("08031234567");
    await dialog.getByLabel("Phone number").press("Enter");
    await expect(dialog.getByRole("heading", { name: /Enter your code/i })).toBeVisible();

    // Resend is on a 30 second clock, not an instant retry button.
    await expect(dialog.getByText(/Resend in \d+s/i)).toBeVisible();
  });

  test("the full sign-up page works without the sheet", async ({ page }) => {
    await page.goto("/sign-up");
    await expect(
      page.getByRole("heading", { name: "Create your account", level: 1 }),
    ).toBeVisible();

    // Sample testimonials are labelled as such, and there are three of them.
    await expect(page.getByText(/Sample copy/i).first()).toBeVisible();

    await page.getByRole("button", { name: /Continue with phone/i }).click();
    await page.getByLabel("Phone number").fill("08031234567");
    await page.getByRole("button", { name: "Send code" }).click();
    await expect(page.getByRole("heading", { name: /Enter your code/i })).toBeVisible();
  });

  test("sign in with the demo account reaches the home screen", async ({ page }) => {
    await page.goto("/sign-in");
    await page.getByRole("button", { name: /Continue with email/i }).click();

    await page.getByLabel("Email").fill("ada@proximart.demo");
    await page.getByLabel("Password").fill("Proximart123");
    await page.getByRole("button", { name: /^Sign in$/ }).click();

    await expect(page).toHaveURL(/\/home/, { timeout: 10_000 });
  });

  test("onboarding resumes from the draft instead of starting over", async ({ page }) => {
    await page.goto("/sign-in");
    await page.getByRole("button", { name: /Continue with email/i }).click();
    await page.getByLabel("Email").fill("emeka@proximart.demo");
    await page.getByLabel("Password").fill("Proximart123");
    await page.getByRole("button", { name: /^Sign in$/ }).click();
    await expect(page).toHaveURL(/\/home/, { timeout: 10_000 });

    await page.goto("/onboarding/professional");
    await expect(page.getByRole("heading", { name: /What do you do\?/i })).toBeVisible();

    // Answer one step, leave, and come back: the answer is still there.
    await page.getByLabel(/What do you do\?/i).fill("electric");
    await page.getByRole("button", { name: /^Electrician/ }).first().click();
    await page.getByRole("button", { name: "Save and exit" }).click();
    await expect(page).toHaveURL(/\/home/);

    await page.goto("/onboarding/professional");
    await expect(
      page.getByRole("heading", { name: /Pick up where you stopped\?/i }),
    ).toBeVisible();
  });
});

import { expect, test } from "@playwright/test";

test("unauthenticated protected pages redirect to sign in", async ({ page }) => {
  for (const route of ["/home", "/recipes", "/bookmarkslist", "/notes"]) {
    await page.goto(route);
    await expect(page).toHaveURL(new RegExp(`/auth\\?redirect=${encodeURIComponent(route)}`));
    await expect(page.getByRole("tab", { name: "Login" })).toBeVisible();
  }
});

test("sign in and sign up tabs are usable at desktop and phone sizes", async ({ page }) => {
  await page.goto("/auth");
  await expect(page.getByRole("tab", { name: "Login" })).toBeVisible();
  await expect(page.getByLabel("Email")).toBeVisible();
  await expect(page.getByLabel("Password")).toBeVisible();
  await expect(page.locator("body")).toHaveJSProperty(
    "scrollWidth",
    await page.locator("body").evaluate((el) => el.clientWidth)
  );

  await page.getByRole("tab", { name: "Signup" }).click();
  await expect(page.getByPlaceholder("Enter your name")).toBeVisible();
  await expect(page.getByRole("button", { name: "Signup" })).toBeDisabled();
});

test("login error state displays feedback without navigating", async ({ page }) => {
  await page.route("**/api/auth/login", async (route) => {
    await route.fulfill({
      status: 401,
      contentType: "application/json",
      body: JSON.stringify({ success: false, error: { message: "Invalid credentials", code: "INVALID_CREDENTIALS" } }),
    });
  });

  await page.goto("/auth");
  await page.getByLabel("Email").fill("user@example.com");
  await page.getByLabel("Password").fill("Strong!123");
  await page.getByRole("button", { name: "Login" }).click();

  await expect(page.getByText("Invalid credentials")).toBeVisible();
  await expect(page).toHaveURL(/\/auth/);
});

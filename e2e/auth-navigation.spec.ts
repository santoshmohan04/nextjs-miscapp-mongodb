import { expect, test } from "@playwright/test";

test("unauthenticated protected page returns to sign in", async ({ page }) => {
  await page.goto("/home");
  await expect(page).toHaveURL(/\/auth\?redirect=%2Fhome/);
  await expect(page.getByRole("tab", { name: "Login" })).toBeVisible();
});

test("sign in page is usable at desktop and phone sizes", async ({ page }) => {
  await page.goto("/auth");
  await expect(page.getByRole("tab", { name: "Login" })).toBeVisible();
  await expect(page.getByLabel("Email")).toBeVisible();
  await expect(page.getByLabel("Password")).toBeVisible();
  await expect(page.locator("body")).toHaveJSProperty("scrollWidth", await page.locator("body").evaluate((el) => el.clientWidth));
});

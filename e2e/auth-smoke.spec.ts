import {
  test,
  expect,
  loginAsAdmin,
  loginAsStandardUser,
  loginAsUnauthenticatedUser,
} from "./fixtures/auth";

test.describe("Authentication smoke suite", () => {
  test("loginAsAdmin authenticates, lands on /home, verifies admin role and /authusers nav", async ({
    page,
  }) => {
    await loginAsAdmin(page);
    await page.goto("/authusers");
    await expect(page).toHaveURL(/\/authusers/);
  });

  test("adminPage fixture provides an authenticated admin session", async ({ adminPage }) => {
    await adminPage.goto("/home");
    await expect(adminPage).toHaveURL(/\/home/);
    const meRes = await adminPage.request.get("/api/auth/me");
    expect(meRes.status()).toBe(200);
    const meJson = await meRes.json();
    expect(meJson?.data?.user?.role).toBe("admin");

    const usersRes = await adminPage.request.get("/api/authusers?limit=1");
    expect(usersRes.status()).toBe(200);
  });

  test("loginAsStandardUser and standardUserPage enforce non-admin privileges", async ({
    page,
    standardUserPage,
  }) => {
    await loginAsStandardUser(page);
    const userUsersRes = await page.request.get("/api/authusers?limit=1");
    expect(userUsersRes.status()).toBe(403);

    await standardUserPage.goto("/home");
    await expect(standardUserPage).toHaveURL(/\/home/);
    const meRes = await standardUserPage.request.get("/api/auth/me");
    expect(meRes.status()).toBe(200);
    const meJson = await meRes.json();
    expect(meJson?.data?.user?.role).toBe("user");
  });

  test("loginAsUnauthenticatedUser and unauthenticatedPage block protected routes", async ({
    page,
    unauthenticatedPage,
  }) => {
    await loginAsUnauthenticatedUser(page);
    await page.goto("/home");
    await expect(page).toHaveURL(/\/auth\?redirect=%2Fhome/);

    await unauthenticatedPage.goto("/authusers");
    await expect(unauthenticatedPage).toHaveURL(/\/auth\?redirect=%2Fauthusers/);
    const meRes = await unauthenticatedPage.request.get("/api/auth/me");
    expect(meRes.status()).toBe(401);
  });

  test("logout invalidates the active session", async ({ page }) => {
    await loginAsStandardUser(page);

    const profileToggle = page.locator("#user-dropdown");
    await expect(profileToggle).toBeVisible();
    await profileToggle.click();
    await page.getByText("Logout", { exact: true }).click();

    await expect(page).toHaveURL(/\/auth/, { timeout: 15_000 });
    const meRes = await page.request.get("/api/auth/me");
    expect(meRes.status()).toBe(401);

    await page.goto("/home");
    await expect(page).toHaveURL(/\/auth\?redirect=%2Fhome/);
  });
});

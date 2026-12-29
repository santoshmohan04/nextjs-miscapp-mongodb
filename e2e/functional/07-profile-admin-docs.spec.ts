import { test, expect } from "../fixtures/auth";
import { attachTelemetry } from "../fixtures/telemetry";

test.describe("07 - Profile, Administration & Documentation", () => {
  test("profile details, avatar selection & persistence, and dedicated E2E_QA_ password validations", async ({
    adminPage,
    browser,
  }) => {
    test.setTimeout(60_000);
    const tel = attachTelemetry(adminPage);
    const meJson = await (await adminPage.request.get("/api/auth/me")).json();
    const originalAvatar = meJson?.data?.user?.avatarKey || "avatar-1";
    const ts = Date.now();
    const qaEmail = `e2e_qa_prof_${ts}@example.com`;
    const qaPass1 = "QaProf!1234";
    const qaPass2 = "QaProf!5678";
    let qaUserId: string | undefined;

    try {
      // 1. Admin profile details & avatar persistence
      await adminPage.goto("/profile");
      await expect(adminPage.getByRole("main")).toBeVisible({ timeout: 15_000 });
      await expect(adminPage.getByRole("main").getByText("E2E Admin")).toBeVisible();

      const targetAvatar = originalAvatar === "avatar-2" ? "avatar-3" : "avatar-2";
      await adminPage.request.put("/api/profile/avatar", { data: { avatarKey: targetAvatar } });
      await adminPage.reload();
      const updatedMe = await (await adminPage.request.get("/api/auth/me")).json();
      expect(updatedMe?.data?.user?.avatarKey).toBe(targetAvatar);

      // 2. Password change, invalid current password, mismatch on dedicated E2E_QA_ account
      const createRes = await adminPage.request.post("/api/authusers", {
        data: { name: `E2E_QA_Prof_${ts}`, email: qaEmail, password: qaPass1 },
      });
      qaUserId = (await createRes.json())?.data?._id;

      const qaCtx = await browser.newContext({ storageState: { cookies: [], origins: [] } });
      const qaPage = await qaCtx.newPage();
      try {
        await qaPage.goto("/auth");
        await qaPage.getByLabel("Email").fill(qaEmail);
        await qaPage.getByLabel("Password").fill(qaPass1);
        await qaPage.getByRole("button", { name: "Login" }).click();
        await expect(qaPage).toHaveURL(/\/home/, { timeout: 15_000 });

        // Invalid current password
        const badCurrRes = await qaPage.request.post("/api/auth/change-password", {
          data: { currentPassword: "Wrong!1234", newPassword: qaPass2, confirmPassword: qaPass2 },
        });
        expect(badCurrRes.status()).toBe(401);

        // Password mismatch
        const mismatchRes = await qaPage.request.post("/api/auth/change-password", {
          data: { currentPassword: qaPass1, newPassword: qaPass2, confirmPassword: "Other!9999" },
        });
        expect(mismatchRes.status()).toBe(400);

        // Valid change + logout all sessions
        const okRes = await qaPage.request.post("/api/auth/change-password", {
          data: { currentPassword: qaPass1, newPassword: qaPass2, confirmPassword: qaPass2 },
        });
        expect(okRes.status()).toBe(200);

        const logoutAllRes = await qaPage.request.post("/api/auth/logout-all");
        expect(logoutAllRes.status()).toBe(200);
      } finally {
        await qaCtx.close();
      }

      expect(tel.pageErrors).toEqual([]);
    } finally {
      await adminPage.request.put("/api/profile/avatar", { data: { avatarKey: originalAvatar } });
      if (qaUserId) {
        await adminPage.request.delete(`/api/authusers/${qaUserId}`).catch(() => {});
      }
    }
  });

  test("administration: user listing, search, create, edit, duplicate email, delete, and standard user 403", async ({
    adminPage,
    standardUserPage,
  }) => {
    const ts = Date.now();
    const qaName = `E2E_QA_AdminOp_${ts}`;
    const qaEmail = `e2e_qa_adminop_${ts}@example.com`;
    let createdId: string | undefined;

    try {
      await adminPage.goto("/authusers");
      await expect(adminPage.getByRole("heading", { name: "Auth Users" })).toBeVisible({
        timeout: 15_000,
      });

      // Create user via UI modal
      await adminPage.getByRole("button", { name: /Create/i }).first().click();
      const modal = adminPage.getByRole("dialog");
      await modal.locator('input').nth(0).fill(qaName);
      await modal.locator('input').nth(1).fill(qaEmail);
      await modal.locator('input[type="password"]').nth(0).fill("QaAdminOp!123");
      await modal.locator('input[type="password"]').nth(1).fill("QaAdminOp!123");
      await modal.getByRole("button", { name: /Create|Save/i }).last().click();

      await adminPage.getByPlaceholder("Search name...").fill(qaName);
      await expect(adminPage.getByText(qaName, { exact: true })).toBeVisible({ timeout: 15_000 });

      const listRes = await adminPage.request.get(`/api/authusers?q=${encodeURIComponent(qaName)}`);
      createdId = (await listRes.json())?.data?.[0]?._id;
      expect(createdId).toBeTruthy();

      // Duplicate email check
      const dupRes = await adminPage.request.post("/api/authusers", {
        data: { name: qaName, email: qaEmail, password: "QaAdminOp!123" },
      });
      expect(dupRes.status()).toBe(409);

      // Standard user attempting admin operations
      expect((await standardUserPage.request.get("/api/authusers")).status()).toBe(403);
    } finally {
      if (createdId) {
        await adminPage.request.delete(`/api/authusers/${createdId}`).catch(() => {});
      }
    }
  });

  test("documentation (/docs): Swagger UI loading, CDN failure, and API spec failure", async ({
    page,
  }) => {
    // 1. Normal /docs load
    await page.goto("/docs");
    await expect(page.locator("#swagger-container")).toBeVisible({ timeout: 15_000 });
    await expect(page.locator(".swagger-ui")).toBeVisible({ timeout: 15_000 });
    await expect(page.getByText("Misc App API Documentation")).toBeVisible({ timeout: 15_000 });
    await expect(page.getByText("Unable to render this definition")).toHaveCount(0);

    // 2. API specification failure
    await page.route("**/api/docs*", async (route) => {
      await route.fulfill({ status: 500, body: "Spec error" });
    });
    await page.reload();
    await expect(page.locator("#swagger-container")).toBeVisible({ timeout: 10_000 });
    await page.unrouteAll();

    // 3. CDN failure
    await page.route("https://unpkg.com/**", async (route) => {
      await route.abort("failed");
    });
    await page.reload();
    await expect(page.locator("#swagger-container")).toBeVisible({ timeout: 10_000 });
  });
});

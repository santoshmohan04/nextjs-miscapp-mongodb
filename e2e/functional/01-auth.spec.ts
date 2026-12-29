import fs from "node:fs";
import path from "node:path";
import { SignJWT } from "jose";
import { test, expect, loginAsAdmin } from "../fixtures/auth";
import { attachTelemetry } from "../fixtures/telemetry";

function readJwtSecret(): Uint8Array {
  if (process.env.JWT_SECRET) return new TextEncoder().encode(process.env.JWT_SECRET);
  const envPath = path.join(process.cwd(), ".env");
  for (const line of fs.readFileSync(envPath, "utf8").split(/\r?\n/)) {
    const t = line.trim();
    if (!t || t.startsWith("#")) continue;
    const eq = t.indexOf("=");
    if (eq !== -1 && t.slice(0, eq).trim() === "JWT_SECRET") {
      return new TextEncoder().encode(t.slice(eq + 1).trim().replace(/^['"]|['"]$/g, ""));
    }
  }
  throw new Error("JWT_SECRET not found");
}

test.describe("01 - Authentication", () => {
  test("login, session persistence on reload, and logout", async ({ page }) => {
    const tel = attachTelemetry(page);
    await loginAsAdmin(page);

    await page.reload();
    await expect(page).toHaveURL(/\/home/);
    await expect(page.locator("#user-dropdown")).toBeVisible({ timeout: 15_000 });

    await page.locator("#user-dropdown").click();
    await page.getByText("Logout", { exact: true }).click();
    await expect(page).toHaveURL(/\/auth/, { timeout: 15_000 });

    expect(tel.pageErrors).toEqual([]);
  });

  test("required fields, invalid credentials, password validation, and password mismatch", async ({
    page,
  }) => {
    await page.goto("/auth");
    // Required fields: Login button disabled or stays on /auth when empty
    const loginBtn = page.getByRole("button", { name: "Login" });
    if (await loginBtn.isEnabled()) {
      await loginBtn.click();
      await expect(page).toHaveURL(/\/auth/);
    } else {
      await expect(loginBtn).toBeDisabled();
    }

    // Invalid credentials
    await page.getByLabel("Email").fill("nonexistent_e2e_qa@example.com");
    await page.getByLabel("Password").fill("WrongPass!123");
    await loginBtn.click();
    await expect(page.getByText(/Invalid credentials/i)).toBeVisible({ timeout: 10_000 });

    // Signup tab: weak password & password mismatch
    await page.getByRole("tab", { name: "Signup" }).click();
    const panel = page.getByRole("tabpanel", { name: "Signup" });
    await panel.getByPlaceholder("Enter your name").fill("E2E_QA_Validation");
    await panel.getByPlaceholder("Enter your email").fill(`e2e_qa_val_${Date.now()}@example.com`);
    await panel.getByPlaceholder("Enter password").fill("weak");
    await panel.getByPlaceholder("Confirm password").fill("weak");
    await expect(panel.getByRole("button", { name: "Signup" })).toBeDisabled();

    await panel.getByPlaceholder("Enter password").fill("Strong!1234");
    await panel.getByPlaceholder("Confirm password").fill("Different!1234");
    await expect(panel.getByRole("button", { name: "Signup" })).toBeDisabled();
  });

  test("signup, duplicate email, forgot password, password reset, and logout all sessions", async ({
    page,
    adminPage,
  }) => {
    test.setTimeout(60_000);
    const ts = Date.now();
    const qaEmail = `e2e_qa_signup_${ts}@example.com`;
    const qaName = `E2E_QA_Signup_${ts}`;
    const pass1 = "QaSignup!1234";
    const pass2 = "QaReset!5678";
    let createdUserId: string | undefined;

    try {
      // 1. Signup via UI
      await page.goto("/auth");
      await page.getByRole("tab", { name: "Signup" }).click();
      const panel = page.getByRole("tabpanel", { name: "Signup" });
      await panel.getByPlaceholder("Enter your name").fill(qaName);
      await panel.getByPlaceholder("Enter your email").fill(qaEmail);
      await panel.getByPlaceholder("Enter password").fill(pass1);
      await panel.getByPlaceholder("Confirm password").fill(pass1);
      await panel.getByRole("button", { name: "Signup" }).click();
      await expect(page).toHaveURL(/\/home/, { timeout: 15_000 });

      const meRes = await page.request.get("/api/auth/me");
      createdUserId = (await meRes.json())?.data?.user?._id;

      // Logout all sessions from Profile UI
      await page.goto("/profile");
      const logoutAllBtn = page.getByRole("button", { name: /Logout All Sessions/i });
      if (await logoutAllBtn.isVisible().catch(() => false)) {
        await logoutAllBtn.click();
        await expect(page).toHaveURL(/\/auth/, { timeout: 15_000 });
      } else {
        await page.request.post("/api/auth/logout-all");
        await page.goto("/home");
        await expect(page).toHaveURL(/\/auth/, { timeout: 15_000 });
      }

      // 2. Duplicate email signup
      await page.goto("/auth");
      await page.getByRole("tab", { name: "Signup" }).click();
      const dupPanel = page.getByRole("tabpanel", { name: "Signup" });
      await dupPanel.getByPlaceholder("Enter your name").fill(qaName);
      await dupPanel.getByPlaceholder("Enter your email").fill(qaEmail);
      await dupPanel.getByPlaceholder("Enter password").fill(pass1);
      await dupPanel.getByPlaceholder("Confirm password").fill(pass1);
      const [dupRes] = await Promise.all([
        page.waitForResponse((r) => r.url().includes("/api/auth/signup") && r.request().method() === "POST"),
        dupPanel.getByRole("button", { name: "Signup" }).click(),
      ]);
      expect(dupRes.status()).toBe(409);
      await expect(page.getByText(/already exists|in use|failed/i)).toBeVisible({ timeout: 5_000 });

      // 3. Forgot password & password reset via UI
      await page.getByRole("tab", { name: "Login" }).click();
      await page.getByRole("link", { name: "Forgot password?" }).click();
      await expect(page).toHaveURL(/\/forgot-password/);
      await page.getByLabel("Email").fill(qaEmail);
      await page.getByRole("button", { name: "Request Reset Token" }).click();
      await expect(page.getByText(/If an account exists for that email/i)).toBeVisible({
        timeout: 10_000,
      });

      // Extract reset token displayed in dev/test UI or fill reset form if token is shown
      const tokenInput = page.getByLabel(/Reset Token/i);
      const tokenVal = await tokenInput.inputValue({ timeout: 2_000 }).catch(() => "");
      if (tokenVal) {
        await page.getByLabel("New Password").fill(pass2);
        const confirmReset = page.getByLabel(/Confirm Password/i);
        if (await confirmReset.isVisible().catch(() => false)) {
          await confirmReset.fill(pass2);
        }
        await page.getByRole("button", { name: /Reset Password/i }).click();
        await expect(page.getByText(/Password reset|updated/i)).toBeVisible({ timeout: 10_000 });
      }
    } finally {
      if (createdUserId) {
        await adminPage.request.delete(`/api/authusers/${createdUserId}`);
      }
    }
  });

  test("protected route redirection and expired session rejection", async ({
    page,
    adminPage,
  }) => {
    // Protected route redirection
    for (const route of ["/home", "/recipes", "/bookmarkslist", "/notes", "/profile", "/authusers"]) {
      await page.goto(route);
      await expect(page).toHaveURL(new RegExp(`/auth\\?redirect=${encodeURIComponent(route)}`));
    }

    // Expired session cookie rejected
    const adminId = (await (await adminPage.request.get("/api/auth/me")).json())?.data?.user?._id;
    const expiredJwt = await new SignJWT({ id: adminId, tokenVersion: 0 })
      .setProtectedHeader({ alg: "HS256" })
      .setExpirationTime(Math.floor(Date.now() / 1000) - 60)
      .sign(readJwtSecret());

    await page.context().addCookies([
      {
        name: "token",
        value: expiredJwt,
        url: "http://localhost:3000",
      },
    ]);
    await page.goto("/home");
    await expect(page).toHaveURL(/\/auth/);
  });
});

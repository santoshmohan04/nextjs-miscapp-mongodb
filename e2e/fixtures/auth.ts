import fs from "node:fs";
import path from "node:path";
import { test as base, expect, type Browser, type BrowserContext, type Page } from "@playwright/test";

export const AUTH_STATE_DIR = path.join(process.cwd(), "playwright", ".auth");
export const ADMIN_STORAGE_STATE = path.join(AUTH_STATE_DIR, "admin.json");
export const STANDARD_USER_STORAGE_STATE = path.join(AUTH_STATE_DIR, "standard-user.json");

function ensureEnvLoaded() {
  const envTestPath = path.join(process.cwd(), ".env.test.local");
  if (!fs.existsSync(envTestPath)) return;
  for (const line of fs.readFileSync(envTestPath, "utf8").split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eq = trimmed.indexOf("=");
    if (eq === -1) continue;
    const key = trimmed.slice(0, eq).trim();
    const val = trimmed.slice(eq + 1).trim().replace(/^['"]|['\"]$/g, "");
    if (!(key in process.env)) {
      process.env[key] = val;
    }
  }
}

function getAdminCredentials() {
  ensureEnvLoaded();
  const email = process.env.E2E_ADMIN_EMAIL;
  const password = process.env.E2E_ADMIN_PASSWORD;
  if (!email || !password) {
    throw new Error("E2E_ADMIN_EMAIL and E2E_ADMIN_PASSWORD must be set in the environment.");
  }
  return { email, password };
}

function getStandardUserCredentials() {
  ensureEnvLoaded();
  const adminEmail = process.env.E2E_ADMIN_EMAIL;
  const email = process.env.E2E_USER_EMAIL || "e2e.user@example.com";
  const password = process.env.E2E_USER_PASSWORD || "User!1234";
  if (adminEmail && email.toLowerCase() === adminEmail.toLowerCase()) {
    throw new Error("Standard user credentials must not reuse the administrator account.");
  }
  return { email, password };
}

async function submitLoginForm(page: Page, email: string, password: string) {
  await page.goto("/auth");
  await expect(page.getByRole("tab", { name: "Login" })).toBeVisible();
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password").fill(password);
  await page.getByRole("button", { name: "Login" }).click();
  await expect(page).toHaveURL(/\/home/, { timeout: 15_000 });
}

async function assertAdminNavVisible(page: Page) {
  const menuToggle = page.getByRole("button", { name: "Toggle menu" });
  const isMobileToggle = await menuToggle.isVisible().catch(() => false);
  let openedDrawer = false;
  if (isMobileToggle) {
    const expanded = await menuToggle.getAttribute("aria-expanded");
    if (expanded !== "true") {
      await menuToggle.click();
      openedDrawer = true;
    }
  }
  await expect(page.locator('a[href="/authusers"]:visible').first()).toBeVisible({
    timeout: 10_000,
  });
  if (openedDrawer) {
    await page.keyboard.press("Escape");
  }
}

export async function loginAsAdmin(page: Page) {
  const { email, password } = getAdminCredentials();
  await submitLoginForm(page, email, password);

  const meRes = await page.request.get("/api/auth/me");
  expect(meRes.status()).toBe(200);
  const meJson = await meRes.json();
  expect(meJson?.success).toBe(true);
  expect(meJson?.data?.user?.role).toBe("admin");
  expect(meJson?.data?.user?.email?.toLowerCase()).toBe(email.toLowerCase());

  await assertAdminNavVisible(page);
}

export async function loginAsStandardUser(page: Page) {
  const { email, password } = getStandardUserCredentials();
  await submitLoginForm(page, email, password);

  const meRes = await page.request.get("/api/auth/me");
  expect(meRes.status()).toBe(200);
  const meJson = await meRes.json();
  expect(meJson?.success).toBe(true);
  expect(meJson?.data?.user?.role).toBe("user");
  expect(meJson?.data?.user?.email?.toLowerCase()).toBe(email.toLowerCase());

  await expect(page.locator('a[href="/authusers"]')).toHaveCount(0);
}

export async function loginAsUnauthenticatedUser(page: Page) {
  await page.context().clearCookies();
  await page.goto("/auth");
  await page.evaluate(() => {
    localStorage.clear();
    sessionStorage.clear();
  });
  const meRes = await page.request.get("/api/auth/me");
  expect(meRes.status()).toBe(401);
}

async function createContextWithStorageState(
  browser: Browser,
  storagePath: string,
  expectedRole: "admin" | "user",
  loginFn: (page: Page) => Promise<void>
): Promise<{ context: BrowserContext; page: Page }> {
  fs.mkdirSync(AUTH_STATE_DIR, { recursive: true });

  if (fs.existsSync(storagePath)) {
    const context = await browser.newContext({ storageState: storagePath });
    const page = await context.newPage();
    try {
      const meRes = await page.request.get("/api/auth/me");
      if (meRes.ok()) {
        const meJson = await meRes.json();
        if (meJson?.data?.user?.role === expectedRole) {
          return { context, page };
        }
      }
    } catch {
      // Fall through to re-authenticate
    }
    await context.close();
  }

  const context = await browser.newContext({ storageState: { cookies: [], origins: [] } });
  const page = await context.newPage();
  await loginFn(page);
  await context.storageState({ path: storagePath });
  return { context, page };
}

export interface AuthFixtures {
  adminPage: Page;
  standardUserPage: Page;
  unauthenticatedPage: Page;
}

export const test = base.extend<AuthFixtures>({
  adminPage: async ({ browser }, provide) => {
    const { context, page } = await createContextWithStorageState(
      browser,
      ADMIN_STORAGE_STATE,
      "admin",
      loginAsAdmin
    );
    await provide(page);
    await context.close();
  },

  standardUserPage: async ({ browser }, provide) => {
    const { context, page } = await createContextWithStorageState(
      browser,
      STANDARD_USER_STORAGE_STATE,
      "user",
      loginAsStandardUser
    );
    await provide(page);
    await context.close();
  },

  unauthenticatedPage: async ({ browser }, provide) => {
    const context = await browser.newContext({
      storageState: { cookies: [], origins: [] },
    });
    const page = await context.newPage();
    await loginAsUnauthenticatedUser(page);
    await provide(page);
    await context.close();
  },
});

export { expect };

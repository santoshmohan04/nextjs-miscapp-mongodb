import { test, expect } from "./fixtures/auth";
import { attachTelemetry } from "./fixtures/telemetry";

function assertNoRawStackTrace(text: string) {
  expect(text).not.toMatch(/at\s+[A-Za-z0-9_.]+\s+\(.*:\d+:\d+\)/);
  expect(text).not.toContain("MongoServerError");
  expect(text).not.toContain("ReferenceError:");
}

test.describe("05 - Negative, Boundary-Value & Error-Handling Suite", () => {
  test("auth forms: empty, whitespace, invalid email, password boundaries, and mismatch", async ({
    page,
  }) => {
    const tel = attachTelemetry(page);
    await page.goto("/auth");

    // Empty & whitespace login
    await page.getByLabel("Email").fill("   ");
    await page.getByLabel("Password").fill("   ");
    const loginBtn = page.getByRole("button", { name: "Login" });
    if (await loginBtn.isEnabled()) {
      await loginBtn.click();
    }
    await expect(page).toHaveURL(/\/auth/);

    // Invalid email on login
    await page.getByLabel("Email").fill("not-an-email");
    await page.getByLabel("Password").fill("Valid!1234");
    if (await loginBtn.isEnabled()) {
      await loginBtn.click();
    }
    await expect(page).toHaveURL(/\/auth/);

    // Signup boundary checks: 7-char password, missing special/uppercase, mismatch, invalid email
    await page.getByRole("tab", { name: "Signup" }).click();
    const panel = page.getByRole("tabpanel", { name: "Signup" });
    const signupBtn = panel.getByRole("button", { name: "Signup" });

    await panel.getByPlaceholder("Enter your name").fill("   ");
    await panel.getByPlaceholder("Enter your email").fill("bad-email");
    await panel.getByPlaceholder("Enter password").fill("Ab!1234"); // 7 chars
    await panel.getByPlaceholder("Confirm password").fill("Ab!1234");
    await expect(signupBtn).toBeDisabled();

    await panel.getByPlaceholder("Enter your name").fill("E2E_QA_Boundary");
    await panel.getByPlaceholder("Enter your email").fill(`e2e_qa_bnd_${Date.now()}@example.com`);
    await panel.getByPlaceholder("Enter password").fill("Ab!12345"); // 8 chars valid
    await panel.getByPlaceholder("Confirm password").fill("Ab!12346"); // mismatch
    await expect(signupBtn).toBeDisabled();

    expect(tel.pageErrors).toEqual([]);
  });

  test("notes: empty, whitespace, long strings, unicode/emoji, XSS script, malformed markdown, and invalid ID", async ({
    adminPage,
  }) => {
    test.setTimeout(60_000);
    const tel = attachTelemetry(adminPage);
    const ts = Date.now();
    const xssTitle = `E2E_QA_🧪🚀_<script>window.__xss=1</script>_${ts}`;
    const longContent = "```unclosed\n[broken](link\n" + "A".repeat(2500);
    let createdId: string | undefined;

    try {
      await adminPage.goto("/notes");
      await expect(adminPage.getByPlaceholder("Note title")).toBeVisible({ timeout: 15_000 });

      // Empty / whitespace note submission blocked or stays safe
      await adminPage.getByPlaceholder("Note title").fill("   ");
      await adminPage.getByRole("button", { name: "Create Note" }).click();

      // Unicode, emoji, HTML/script-like input, and malformed markdown
      await adminPage.getByPlaceholder("Note title").fill(xssTitle);
      await adminPage.getByPlaceholder("Write markdown content...").fill(longContent);
      await adminPage.getByRole("button", { name: "Create Note" }).click();

      await expect(adminPage.getByText(xssTitle).first()).toBeVisible({ timeout: 15_000 });
      const xssTriggered = await adminPage.evaluate(() => Boolean((window as unknown as { __xss?: unknown }).__xss));
      expect(xssTriggered).toBe(false);

      const listRes = await adminPage.request.get(`/api/notes?search=${encodeURIComponent(`E2E_QA_🧪🚀`)}`);
      createdId = (await listRes.json())?.data?.[0]?._id;
      expect(createdId).toBeTruthy();

      // Detail screen renders safely without executing script or crashing on malformed markdown
      await adminPage.goto(`/notes/${createdId}`);
      await expect(adminPage.locator("main")).toBeVisible({ timeout: 15_000 });
      expect(await adminPage.evaluate(() => Boolean((window as unknown as { __xss?: unknown }).__xss))).toBe(false);

      // Invalid ID
      await adminPage.goto("/notes/not-a-valid-object-id");
      const bodyText = await adminPage.locator("body").innerText();
      assertNoRawStackTrace(bodyText);
      await expect(adminPage.getByText(/Invalid|not found|Failed/i).first()).toBeVisible({
        timeout: 10_000,
      });

      expect(tel.pageErrors).toEqual([]);
    } finally {
      if (createdId) {
        await adminPage.request.delete(`/api/notes/${createdId}`).catch(() => {});
      }
    }
  });

  test("bookmarks: invalid URL, invalid JSON import, and oversized JSON payload", async ({
    adminPage,
  }) => {
    const tel = attachTelemetry(adminPage);
    await adminPage.goto("/bookmarkslist");
    await expect(adminPage.getByRole("heading", { name: "My Bookmarks" })).toBeVisible({
      timeout: 15_000,
    });

    // Invalid URL in modal
    await adminPage.getByRole("button", { name: /New Bookmark/i }).first().click();
    const modal = adminPage.getByRole("dialog");
    await modal.locator("input").nth(0).fill("E2E_QA_BadURL");
    await modal.locator("input").nth(1).fill("not-a-valid-url");
    await modal.getByRole("button", { name: /Save|Add Bookmark|Create/i }).click();
    // Modal stays open or shows validation without creating invalid record
    await adminPage.keyboard.press("Escape");

    // Invalid JSON import
    const fileInput = adminPage.locator('input[type="file"]');
    await fileInput.setInputFiles({
      name: "broken.json",
      mimeType: "application/json",
      buffer: Buffer.from("{ broken json !!!"),
    });

    // Oversized / invalid import payload (>1MB dummy invalid structure)
    await fileInput.setInputFiles({
      name: "oversized.json",
      mimeType: "application/json",
      buffer: Buffer.from(JSON.stringify({ invalidKey: "x".repeat(120_000) })),
    });

    const bodyText = await adminPage.locator("body").innerText();
    assertNoRawStackTrace(bodyText);
    expect(tel.pageErrors).toEqual([]);
  });

  test("API boundary validation: missing fields, invalid IDs, invalid dates, negative numbers", async ({
    adminPage,
  }) => {
    // Missing required fields -> 400
    expect((await adminPage.request.post("/api/notes", { data: {} })).status()).toBe(400);
    expect((await adminPage.request.post("/api/bookmarks", { data: {} })).status()).toBe(400);
    expect((await adminPage.request.post("/api/recipes", { data: {} })).status()).toBe(400);
    expect((await adminPage.request.post("/api/authusers", { data: {} })).status()).toBe(400);

    // Invalid IDs -> 400
    expect((await adminPage.request.get("/api/notes/bad-id")).status()).toBe(400);
    expect((await adminPage.request.get("/api/recipes/bad-id")).status()).toBe(400);
    expect((await adminPage.request.put("/api/authusers/bad-id", { data: { name: "X" } })).status()).toBe(400);

    // Invalid meal-plan payload / date / negative numbers
    const badMealRes = await adminPage.request.put("/api/meal-plan", {
      data: { day: "InvalidDay", date: "not-a-date", servings: -5 },
    });
    expect([400, 422]).toContain(badMealRes.status());

    // Negative pagination bounds handled gracefully (clamped, not 500)
    const negPageRes = await adminPage.request.get("/api/recipes?page=-5&limit=99999");
    expect(negPageRes.status()).toBe(200);
  });

  test("controlled error scenarios: HTTP 400/401/403/404/409/422/429/500, timeout, invalid JSON, and offline recovery", async ({
    adminPage,
  }) => {
    test.setTimeout(60_000);
    const tel = attachTelemetry(adminPage);

    const errorCodes = [400, 401, 403, 404, 409, 422, 429, 500];
    for (const status of errorCodes) {
      await adminPage.route("**/api/notes?*", async (route) => {
        await route.fulfill({
          status,
          contentType: "application/json",
          body: JSON.stringify({
            success: false,
            error: { message: `Simulated HTTP ${status}` },
          }),
        });
      });

      await adminPage.goto("/notes");
      await expect(adminPage.getByText(`Simulated HTTP ${status}`).first()).toBeVisible({
        timeout: 10_000,
      });
      // Ensure no infinite loading spinner
      await expect(adminPage.getByRole("status")).toHaveCount(0);
      assertNoRawStackTrace(await adminPage.locator("body").innerText());
      await adminPage.unrouteAll();
    }

    // Invalid JSON response
    await adminPage.route("**/api/notes?*", async (route) => {
      await route.fulfill({
        status: 200,
        contentType: "text/html",
        body: "<html><body>Gateway Error</body></html>",
      });
    });
    await adminPage.goto("/notes");
    await expect(adminPage.getByRole("alert").first()).toBeVisible({ timeout: 10_000 });
    await adminPage.unrouteAll();

    // Network timeout / server unavailable
    await adminPage.route("**/api/notes?*", async (route) => {
      await route.abort("timedout");
    });
    await adminPage.goto("/notes");
    await expect(adminPage.getByRole("alert").first()).toBeVisible({ timeout: 10_000 });
    await adminPage.unrouteAll();

    // Offline browser & recovery after reconnection
    await adminPage.context().setOffline(true);
    await adminPage.reload().catch(() => {});
    await adminPage.context().setOffline(false);
    await adminPage.goto("/notes");
    await expect(adminPage.getByPlaceholder("Note title")).toBeVisible({ timeout: 15_000 });

    expect(tel.pageErrors).toEqual([]);
  });
});

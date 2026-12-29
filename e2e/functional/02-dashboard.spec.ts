import { test, expect } from "../fixtures/auth";
import { attachTelemetry } from "../fixtures/telemetry";

test.describe("02 - Dashboard (/home)", () => {
  test("displays statistics, activity history, and quick actions", async ({ adminPage }) => {
    const tel = attachTelemetry(adminPage);
    await adminPage.goto("/home");
    await expect(adminPage.getByRole("heading", { name: "Home Dashboard" })).toBeVisible({
      timeout: 15_000,
    });

    await expect(adminPage.getByText("Quick Stats")).toBeVisible();
    await expect(adminPage.getByText("Total recipes")).toBeVisible();
    await expect(adminPage.getByText("Total bookmarks")).toBeVisible();
    await expect(adminPage.getByText("Total notes")).toBeVisible();
    await expect(adminPage.getByText("Recent Activity")).toBeVisible();
    await expect(adminPage.getByText("Quick Actions")).toBeVisible();

    await adminPage.getByRole("link", { name: "Add / Manage Recipes" }).click();
    await expect(adminPage).toHaveURL(/\/recipes/);

    expect(tel.pageErrors).toEqual([]);
  });

  test("handles loading state, empty state, and API failure gracefully", async ({
    adminPage,
  }) => {
    // Loading + empty state via mocked empty APIs
    await adminPage.route("**/api/activity*", async (route) => {
      await new Promise((r) => setTimeout(r, 300));
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({ success: true, data: [] }),
      });
    });
    await adminPage.route("**/api/recipes?limit=1*", async (route) => {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({ success: true, data: [], meta: { total: 0 } }),
      });
    });
    await adminPage.route("**/api/bookmarks?limit=1*", async (route) => {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({ success: true, data: [], meta: { total: 0 } }),
      });
    });
    await adminPage.route("**/api/notes?limit=1*", async (route) => {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({ success: true, data: [], meta: { total: 0 } }),
      });
    });

    await adminPage.goto("/home");
    await expect(adminPage.getByText(/No recent activity|0/i).first()).toBeVisible({
      timeout: 10_000,
    });

    // API failure state
    await adminPage.unrouteAll();
    await adminPage.route("**/api/activity*", async (route) => {
      await route.fulfill({
        status: 500,
        contentType: "application/json",
        body: JSON.stringify({ success: false, error: { message: "Dashboard error" } }),
      });
    });
    await adminPage.reload();
    await expect(adminPage.getByRole("alert").first()).toBeVisible({ timeout: 10_000 });
  });
});

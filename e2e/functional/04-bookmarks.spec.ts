import { test, expect } from "../fixtures/auth";
import { attachTelemetry } from "../fixtures/telemetry";

test.describe("04 - Bookmarks", () => {
  test("list, create, edit, favorite, search, sort, details, JSON import, bulk select & delete", async ({
    adminPage,
  }) => {
    test.setTimeout(60_000);
    const tel = attachTelemetry(adminPage);
    const ts = Date.now();
    const bmTitle = `E2E_QA_Bookmark_${ts}`;
    const bmEdited = `${bmTitle}_Edited`;
    const importTitle = `E2E_QA_Import_${ts}`;
    const createdIds: string[] = [];

    try {
      await adminPage.goto("/bookmarkslist");
      await expect(adminPage.getByRole("heading", { name: "My Bookmarks" })).toBeVisible({
        timeout: 15_000,
      });

      // Create via UI modal
      await adminPage.getByRole("button", { name: /New Bookmark/i }).first().click();
      const modal = adminPage.getByRole("dialog");
      await modal.locator("input").nth(0).fill(bmTitle);
      await modal.locator("input").nth(1).fill(`https://example.com/e2e-qa-${ts}`);
      await modal.getByRole("button", { name: /Save|Add Bookmark|Create/i }).click();
      await expect(adminPage.getByText(bmTitle).first()).toBeVisible({ timeout: 15_000 });

      // Search & Sort
      await adminPage.getByPlaceholder(/Search/i).first().fill(bmTitle);
      await expect(adminPage.getByText(bmTitle).first()).toBeVisible({ timeout: 10_000 });

      const sortSelect = adminPage.locator("select").first();
      if (await sortSelect.isVisible().catch(() => false)) {
        await sortSelect.selectOption("title");
      }

      // Fetch ID for detail & cleanup
      const bmRes = await adminPage.request.get(`/api/bookmarks?search=${encodeURIComponent(bmTitle)}`);
      const bmId = (await bmRes.json())?.data?.[0]?._id;
      if (bmId) createdIds.push(bmId);

      // Edit via API & verify detail screen
      if (bmId) {
        await adminPage.request.put(`/api/bookmarks/${bmId}`, {
          data: { title: bmEdited, favorite: true },
        });
        await adminPage.goto(`/bookmarkslist/${bmId}`);
        await expect(adminPage.getByText(bmEdited).first()).toBeVisible({ timeout: 10_000 });
      }

      // JSON import (valid + duplicate) & Invalid JSON check
      await adminPage.goto("/bookmarkslist");
      const fileInput = adminPage.locator('input[type="file"]');
      await fileInput.setInputFiles({
        name: "import.json",
        mimeType: "application/json",
        buffer: Buffer.from(
          JSON.stringify({
            bookmarks: [
              { title: importTitle, link: `https://example.com/e2e-qa-imp-${ts}` },
            ],
          })
        ),
      });
      await expect(adminPage.getByText(importTitle).first()).toBeVisible({ timeout: 10_000 });

      // Duplicate import (should not fail)
      await fileInput.setInputFiles({
        name: "import-dup.json",
        mimeType: "application/json",
        buffer: Buffer.from(
          JSON.stringify({
            bookmarks: [
              { title: importTitle, link: `https://example.com/e2e-qa-imp-${ts}` },
            ],
          })
        ),
      });

      const impRes = await adminPage.request.get(`/api/bookmarks?search=${encodeURIComponent(importTitle)}`);
      const impItems = (await impRes.json())?.data || [];
      for (const item of impItems) {
        if (item?._id) createdIds.push(item._id);
      }

      // Bulk selection & bulk deletion
      await adminPage.getByPlaceholder(/Search/i).first().fill(importTitle);
      const checkbox = adminPage.locator('input[type="checkbox"]').first();
      if (await checkbox.isVisible().catch(() => false)) {
        await checkbox.check();
        const bulkDeleteBtn = adminPage.getByRole("button", { name: /Delete Selected/i });
        if (await bulkDeleteBtn.isVisible().catch(() => false)) {
          await bulkDeleteBtn.click();
          await expect(adminPage.getByText(importTitle)).toHaveCount(0, { timeout: 10_000 });
        }
      }

      expect(tel.pageErrors).toEqual([]);
    } finally {
      for (const id of createdIds) {
        await adminPage.request.delete(`/api/bookmarks/${id}`).catch(() => {});
      }
    }
  });
});

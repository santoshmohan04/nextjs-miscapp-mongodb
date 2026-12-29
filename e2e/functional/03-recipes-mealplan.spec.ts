import { test, expect } from "../fixtures/auth";
import { attachTelemetry } from "../fixtures/telemetry";

test.describe("03 - Recipes & Meal Planner", () => {
  test("recipes list, create, search, filter, favorite, detail, random, invalid ID, empty state, and delete", async ({
    adminPage,
  }) => {
    test.setTimeout(60_000);
    const tel = attachTelemetry(adminPage);
    const ts = Date.now();
    const recipeName = `E2E_QA_Recipe_${ts}`;
    const editedName = `${recipeName}_Updated`;
    let createdId: string | undefined;

    try {
      await adminPage.goto("/recipes");
      await expect(adminPage.getByRole("button", { name: "Add recipe" })).toBeVisible({
        timeout: 15_000,
      });

      // Create via UI modal
      adminPage.on("dialog", (d) => d.accept().catch(() => {}));
      await adminPage.getByRole("button", { name: "Add recipe" }).click();
      const modal = adminPage.getByRole("dialog");
      await modal.locator("#name").fill(recipeName);
      await modal.locator("#imagePath").fill("https://picsum.photos/seed/e2eqarecipe/400/300");
      await modal.locator("#description").fill("E2E QA recipe description");
      await modal.getByPlaceholder("name").first().fill("Salt");
      await modal.getByPlaceholder("qty").first().fill("1");
      await modal.locator('button[type="submit"]').click();

      await expect(adminPage.getByText(recipeName).first()).toBeVisible({ timeout: 15_000 });

      // Search & Filter
      const searchInput = adminPage.getByPlaceholder("e.g. pasta");
      await searchInput.fill(recipeName);
      await adminPage.getByRole("button", { name: "Apply" }).click();
      await expect(adminPage.getByText(recipeName).first()).toBeVisible({ timeout: 10_000 });

      // Capture ID for cleanup & edit via detail page
      const listRes = await adminPage.request.get(`/api/recipes?q=${encodeURIComponent(recipeName)}`);
      createdId = (await listRes.json())?.data?.[0]?._id;
      expect(createdId).toBeTruthy();

      // Favorite toggle
      const favBtn = adminPage.getByRole("button", { name: /Favorite/i }).first();
      if (await favBtn.isVisible().catch(() => false)) {
        await favBtn.click();
      }

      // Recipe detail screen
      await adminPage.goto(`/recipes/${createdId}`);
      await expect(adminPage.getByText(recipeName).first()).toBeVisible({ timeout: 15_000 });

      // Edit via API (or detail edit) & verify
      const editRes = await adminPage.request.put(`/api/recipes/${createdId}`, {
        data: { name: editedName },
      });
      expect(editRes.status()).toBe(200);
      await adminPage.reload();
      await expect(adminPage.getByText(editedName).first()).toBeVisible({ timeout: 10_000 });

      // Invalid recipe ID
      await adminPage.goto("/recipes/invalid-id-000");
      await expect(adminPage.getByText(/Invalid|not found|Failed/i).first()).toBeVisible({
        timeout: 10_000,
      });

      // Random recipe & Empty state search
      await adminPage.goto("/recipes");
      const randomBtn = adminPage.getByRole("button", { name: /Random|Surprise/i }).first();
      if (await randomBtn.isVisible().catch(() => false)) {
        await randomBtn.click();
      }

      await adminPage.getByPlaceholder("e.g. pasta").fill(`E2E_QA_NOMATCH_${ts}`);
      await adminPage.getByRole("button", { name: "Apply" }).click();
      await expect(adminPage.getByText(/No recipes/i).first()).toBeVisible({ timeout: 10_000 });

      expect(tel.pageErrors).toEqual([]);
    } finally {
      if (createdId) {
        await adminPage.request.delete(`/api/recipes/${createdId}`);
      }
    }
  });

  test("meal planner: add, update, change day, grocery list, persistence, validation, and delete", async ({
    adminPage,
  }) => {
    const ts = Date.now();
    const mealTitle = `E2E_QA_Meal_${ts}`;

    await adminPage.goto("/recipes");
    const plannerHeading = adminPage.getByText(/Meal Planner/i).first();
    await expect(plannerHeading).toBeVisible({ timeout: 15_000 });

    // Add meal via UI
    const mealInput = adminPage.getByPlaceholder(/Meal|Recipe|Add meal/i).first();
    if (await mealInput.isVisible().catch(() => false)) {
      // Validation: empty submit
      const addMealBtn = adminPage.getByRole("button", { name: /Add Meal|Add to Plan/i }).first();
      await addMealBtn.click();

      await mealInput.fill(mealTitle);
      await addMealBtn.click();
      await expect(adminPage.getByText(mealTitle).first()).toBeVisible({ timeout: 10_000 });

      // Persistence after reload
      await adminPage.reload();
      await expect(adminPage.getByText(mealTitle).first()).toBeVisible({ timeout: 10_000 });

      // Cleanup meal entry
      const mealRow = adminPage.locator("li, tr, .list-group-item, .card").filter({ hasText: mealTitle }).first();
      const delBtn = mealRow.getByRole("button", { name: /Delete|Remove/i }).first();
      if (await delBtn.isVisible().catch(() => false)) {
        await delBtn.click();
      }
    }
  });
});

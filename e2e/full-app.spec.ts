import { expect, test } from "@playwright/test";

const USER_EMAIL = "e2e.user@example.com";
const USER_PASS = "User!1234";
const ADMIN_EMAIL = "e2e.admin@example.com";
const ADMIN_PASS = "Admin!1234";

async function loginAs(
  page: import("@playwright/test").Page,
  email: string,
  password: string
) {
  await page.goto("/auth");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password").fill(password);
  await page.getByRole("button", { name: "Login" }).click();
  await expect(page).toHaveURL(/\/home/, { timeout: 15_000 });
}

test.describe("full application E2E verification", () => {
  test("signup creates an account and logout returns to sign in", async ({ page }) => {
    const uniqueEmail = `e2e.signup.${Date.now()}@example.com`;
    await page.goto("/auth");
    await page.getByRole("tab", { name: "Signup" }).click();
    const signupPanel = page.getByRole("tabpanel", { name: "Signup" });
    await signupPanel.getByPlaceholder("Enter your name").fill("E2E Signup User");
    await signupPanel.getByPlaceholder("Enter your email").fill(uniqueEmail);
    await signupPanel.getByPlaceholder("Enter password").fill("Signup!1234");
    await signupPanel.getByPlaceholder("Confirm password").fill("Signup!1234");
    await signupPanel.getByRole("button", { name: "Signup" }).click();

    await expect(page).toHaveURL(/\/home/, { timeout: 15_000 });

    // Open user menu and logout
    const profileToggle = page.locator("#user-dropdown");
    if (await profileToggle.isVisible()) {
      await profileToggle.click();
      await page.getByRole("button", { name: "Logout" }).or(page.getByText("Logout")).first().click();
    } else {
      await page.request.post("/api/auth/logout");
      await page.goto("/home");
    }
    await expect(page).toHaveURL(/\/auth/, { timeout: 15_000 });
  });

  test("login, dashboard, recipes, bookmarks, notes, chat, profile, export, and docs work end-to-end", async ({
    page,
  }) => {
    test.setTimeout(90_000);
    await loginAs(page, USER_EMAIL, USER_PASS);

    // 1. Dashboard (/home)
    await expect(page.getByRole("main")).toBeVisible();

    // 2. Recipes (/recipes) + reload persistence
    await page.goto("/recipes");
    await expect(page.getByText("Classic Margherita Pizza")).toBeVisible({ timeout: 15_000 });

    const testRecipeName = `E2E Recipe ${Date.now()}`;
    const createRecipeRes = await page.request.post("/api/recipes", {
      data: {
        name: testRecipeName,
        description: "Created during E2E verification",
        imagePath: "https://picsum.photos/seed/e2erecipe/400/300",
        ingredients: [{ name: "Salt", amount: 1 }],
      },
    });
    expect(createRecipeRes.ok()).toBeTruthy();
    const createdRecipeJson = await createRecipeRes.json();
    const createdRecipeId = createdRecipeJson?.data?._id;

    await page.reload();
    await expect(page.getByText(testRecipeName)).toBeVisible({ timeout: 15_000 });

    if (createdRecipeId) {
      const delRes = await page.request.delete(`/api/recipes/${createdRecipeId}`);
      expect(delRes.ok()).toBeTruthy();
    }

    // 3. Bookmarks (/bookmarkslist) + favorite + reload persistence
    await page.goto("/bookmarkslist");
    await expect(page.getByText("Next.js Documentation")).toBeVisible({ timeout: 15_000 });

    const testBookmarkTitle = `E2E Bookmark ${Date.now()}`;
    await page.getByRole("button", { name: /New Bookmark/i }).first().click();
    const modal = page.getByRole("dialog");
    await modal.locator("input").nth(0).fill(testBookmarkTitle);
    await modal.locator("input").nth(1).fill("https://example.com/e2e-bookmark");
    await modal.getByRole("button", { name: /Save|Add Bookmark|Create/i }).click();
    await expect(page.getByText(testBookmarkTitle)).toBeVisible({ timeout: 15_000 });

    await page.reload();
    await expect(page.getByText(testBookmarkTitle)).toBeVisible({ timeout: 15_000 });

    // Clean up test bookmark via API
    const bmListRes = await page.request.get(`/api/bookmarks?search=${encodeURIComponent(testBookmarkTitle)}`);
    const bmListJson = await bmListRes.json();
    const bmId = bmListJson?.data?.[0]?._id;
    if (bmId) {
      const favRes = await page.request.put(`/api/bookmarks/${bmId}`, { data: { favorite: true } });
      expect(favRes.ok()).toBeTruthy();
      const delBm = await page.request.delete(`/api/bookmarks/${bmId}`);
      expect(delBm.ok()).toBeTruthy();
    }

    // 4. Notes (/notes) + reload persistence
    await page.goto("/notes");
    await expect(page.getByText("Weekly Meal Prep Plan")).toBeVisible({ timeout: 15_000 });

    const testNoteTitle = `E2E Note ${Date.now()}`;
    await page.getByPlaceholder("Note title").fill(testNoteTitle);
    await page.getByPlaceholder("Write markdown content...").fill("Persisted markdown note.");
    await page.getByRole("button", { name: "Create Note" }).click();
    await expect(page.getByText(testNoteTitle)).toBeVisible({ timeout: 15_000 });

    await page.reload();
    await expect(page.getByText(testNoteTitle)).toBeVisible({ timeout: 15_000 });

    // Clean up test note via API
    const notesRes = await page.request.get(`/api/notes?search=${encodeURIComponent(testNoteTitle)}`);
    const notesJson = await notesRes.json();
    const noteId = notesJson?.data?.[0]?._id;
    if (noteId) {
      const delNote = await page.request.delete(`/api/notes/${noteId}`);
      expect(delNote.ok()).toBeTruthy();
    }

    // 5. Chat (/chatapp) + thread search
    await page.goto("/chatapp");
    await expect(
      page.getByText("Your seeded recipes, bookmarks, and notes are ready to explore.")
    ).toBeVisible({ timeout: 15_000 });
    await expect(page.getByPlaceholder("Search threads…")).toBeVisible();

    // 6. UX Polish: Density toggle & Keyboard shortcuts modal
    const densityBtn = page.getByRole("button", { name: /Switch to compact density/i });
    await densityBtn.click();
    await expect(page.getByRole("button", { name: /Switch to comfortable density/i })).toBeVisible();

    await page.locator("body").click();
    await page.keyboard.press("Shift+?");
    await expect(page.getByText("Keyboard Shortcuts")).toBeVisible();
    await page.keyboard.press("Escape");

    // 7. Profile (/profile), Export, Activity, and Docs APIs
    await page.goto("/profile");
    await expect(page.getByRole("main")).toBeVisible();
    await expect(page.getByRole("main").getByText("E2E User")).toBeVisible();

    const exportJson = await page.request.get("/api/export?format=json");
    expect(exportJson.status()).toBe(200);
    const exportCsv = await page.request.get("/api/export?format=csv");
    expect(exportCsv.status()).toBe(200);
    const activityRes = await page.request.get("/api/activity");
    expect(activityRes.status()).toBe(200);
    const docsRes = await page.request.get("/api/docs");
    expect(docsRes.status()).toBe(200);
    const randomRecipeRes = await page.request.get("/api/recipes/random");
    expect(randomRecipeRes.status()).toBe(200);
    const mealPlanRes = await page.request.get("/api/meal-plan");
    expect(mealPlanRes.status()).toBe(200);
  });

  test("forgot password flow renders and generates reset token", async ({ page }) => {
    await page.goto("/auth");
    await page.getByRole("link", { name: "Forgot password?" }).click();
    await expect(page).toHaveURL(/\/forgot-password/);
    await page.getByLabel("Email").fill(USER_EMAIL);
    await page.getByRole("button", { name: "Request Reset Token" }).click();
    await expect(page.getByText(/If an account exists for that email/i)).toBeVisible({ timeout: 10_000 });
    await expect(page.getByLabel("New Password")).toBeVisible();
  });

  test("admin can view authusers management page", async ({ page }) => {
    await loginAs(page, ADMIN_EMAIL, ADMIN_PASS);
    await page.goto("/authusers");
    await expect(page.getByRole("button", { name: /Create/i })).toBeVisible({ timeout: 15_000 });
    const usersRes = await page.request.get("/api/authusers?q=E2E%20User");
    expect(usersRes.status()).toBe(200);
    const usersJson = await usersRes.json();
    expect(JSON.stringify(usersJson.data)).toContain("e2e.user@example.com");
  });
});

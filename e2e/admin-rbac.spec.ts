import { test, expect, loginAsAdmin } from "./fixtures/auth";

test.describe("Administrator functional & RBAC suite", () => {
  test("admin login, identity display, session restoration on reload, and logout", async ({
    page,
  }) => {
    await loginAsAdmin(page);

    // Identity displayed in user menu (works on both desktop and mobile)
    await page.locator("#user-dropdown").click();
    await expect(page.locator(".dropdown-menu").getByText("E2E Admin")).toBeVisible();
    await page.keyboard.press("Escape");

    // Session restoration after reload
    await page.reload();
    await expect(page).toHaveURL(/\/home/);
    await expect(page.locator("#user-dropdown")).toBeVisible({ timeout: 15_000 });
    const meRes = await page.request.get("/api/auth/me");
    expect(meRes.status()).toBe(200);
    const meJson = await meRes.json();
    expect(meJson?.data?.user?.role).toBe("admin");
    expect(meJson?.data?.user?.name).toBe("E2E Admin");

    // Logout
    await page.locator("#user-dropdown").click();
    await page.getByText("Logout", { exact: true }).click();
    await expect(page).toHaveURL(/\/auth/, { timeout: 15_000 });
    const postLogoutMe = await page.request.get("/api/auth/me");
    expect(postLogoutMe.status()).toBe(401);
  });

  test("admin can access all permitted application screens", async ({ adminPage }) => {
    const routes = [
      "/home",
      "/recipes",
      "/bookmarkslist",
      "/chatapp",
      "/notes",
      "/profile",
      "/authusers",
      "/docs",
    ];

    for (const route of routes) {
      await adminPage.goto(route);
      await expect(adminPage).toHaveURL(new RegExp(route.replace("/", "\\/")));
      await expect(adminPage.locator("main, .container, .swagger-ui").first()).toBeVisible({
        timeout: 15_000,
      });
    }
  });

  test("admin can update and restore own profile avatar settings", async ({ adminPage }) => {
    const meRes = await adminPage.request.get("/api/auth/me");
    expect(meRes.status()).toBe(200);
    const meJson = await meRes.json();
    const originalAvatar = meJson?.data?.user?.avatarKey || "avatar-1";
    const tempAvatar = originalAvatar === "avatar-2" ? "avatar-3" : "avatar-2";

    try {
      await adminPage.goto("/profile");
      await expect(adminPage.getByRole("main")).toBeVisible();

      const updateRes = await adminPage.request.put("/api/profile/avatar", {
        data: { avatarKey: tempAvatar },
      });
      expect(updateRes.status()).toBe(200);

      await adminPage.reload();
      const afterMeRes = await adminPage.request.get("/api/auth/me");
      const afterMeJson = await afterMeRes.json();
      expect(afterMeJson?.data?.user?.avatarKey).toBe(tempAvatar);
    } finally {
      await adminPage.request.put("/api/profile/avatar", {
        data: { avatarKey: originalAvatar },
      });
    }
  });

  test("admin user management CRUD and dedicated E2E_QA_ account password change", async ({
    adminPage,
    browser,
  }) => {
    test.setTimeout(60_000);
    const suffix = Date.now();
    const qaName = `E2E_QA_User_${suffix}`;
    const qaEmail = `e2e_qa_user_${suffix}@example.com`;
    const initialPass = "QaInit!1234";
    const updatedPass = "QaNext!5678";
    let createdUserId: string | undefined;

    try {
      // 1. Create dedicated E2E_QA_ user via admin API & verify in /authusers UI
      const createRes = await adminPage.request.post("/api/authusers", {
        data: {
          name: qaName,
          email: qaEmail,
          password: initialPass,
        },
      });
      expect(createRes.status()).toBe(201);
      const createJson = await createRes.json();
      createdUserId = createJson?.data?._id;
      expect(createdUserId).toBeTruthy();

      await adminPage.goto("/authusers");
      await adminPage.getByPlaceholder("Search name...").fill(qaName);
      await expect(adminPage.getByText(qaName, { exact: true })).toBeVisible({ timeout: 15_000 });

      // 2. Update E2E_QA_ user via admin API
      const renamedQaName = `${qaName}_Edited`;
      const updateRes = await adminPage.request.put(`/api/authusers/${createdUserId}`, {
        data: { name: renamedQaName },
      });
      expect(updateRes.status()).toBe(200);
      const updateJson = await updateRes.json();
      expect(updateJson?.data?.name).toBe(renamedQaName);

      // 3. Dedicated test account logs in & changes its own password (never touching admin password)
      const qaContext = await browser.newContext({ storageState: { cookies: [], origins: [] } });
      const qaPage = await qaContext.newPage();
      try {
        await qaPage.goto("/auth");
        await qaPage.getByLabel("Email").fill(qaEmail);
        await qaPage.getByLabel("Password").fill(initialPass);
        await qaPage.getByRole("button", { name: "Login" }).click();
        await expect(qaPage).toHaveURL(/\/home/, { timeout: 15_000 });

        const changePassRes = await qaPage.request.post("/api/auth/change-password", {
          data: {
            currentPassword: initialPass,
            newPassword: updatedPass,
            confirmPassword: updatedPass,
          },
        });
        expect(changePassRes.status()).toBe(200);

        // Verify old password fails & new password succeeds
        const oldLoginRes = await qaPage.request.post("/api/auth/login", {
          data: { email: qaEmail, password: initialPass },
        });
        expect(oldLoginRes.status()).toBe(401);

        const newLoginRes = await qaPage.request.post("/api/auth/login", {
          data: { email: qaEmail, password: updatedPass },
        });
        expect(newLoginRes.status()).toBe(200);
      } finally {
        await qaContext.close();
      }
    } finally {
      // 4. Clean up only the E2E_QA_ user created in this test
      if (createdUserId) {
        const delRes = await adminPage.request.delete(`/api/authusers/${createdUserId}`);
        expect(delRes.status()).toBe(200);
      }
    }
  });

  test("standard user cannot access admin UI, admin APIs, or admin private records", async ({
    adminPage,
    standardUserPage,
  }) => {
    // 1. Standard user cannot see Admin nav item or access /authusers data
    await standardUserPage.goto("/home");
    await expect(standardUserPage.locator('a[href="/authusers"]')).toHaveCount(0);

    await standardUserPage.goto("/authusers");
    const userAuthUsersRes = await standardUserPage.request.get("/api/authusers?limit=5");
    expect(userAuthUsersRes.status()).toBe(403);
    await expect(
      standardUserPage.getByRole("alert").filter({ hasText: /Forbidden/i }).first()
    ).toBeVisible({ timeout: 10_000 });

    // 2. Get admin ID from adminPage (read-only) for negative RBAC checks
    const adminMeRes = await adminPage.request.get("/api/auth/me");
    const adminId = (await adminMeRes.json())?.data?.user?._id;
    expect(adminId).toBeTruthy();

    // Standard user cannot invoke admin-only user management APIs or modify admin record
    const postUserRes = await standardUserPage.request.post("/api/authusers", {
      data: {
        name: `E2E_QA_Unauthorized_${Date.now()}`,
        email: `e2e_qa_unauth_${Date.now()}@example.com`,
        password: "Password!123",
      },
    });
    expect(postUserRes.status()).toBe(403);

    const putAdminRes = await standardUserPage.request.put(`/api/authusers/${adminId}`, {
      data: { name: "Tampered Name" },
    });
    expect(putAdminRes.status()).toBe(403);

    const delAdminRes = await standardUserPage.request.delete(`/api/authusers/${adminId}`);
    expect(delAdminRes.status()).toBe(403);

    // 3. Standard user cannot access or modify admin's private E2E_QA_ records
    const ts = Date.now();
    let recipeId: string | undefined;
    let bookmarkId: string | undefined;
    let noteId: string | undefined;

    try {
      const rRes = await adminPage.request.post("/api/recipes", {
        data: {
          name: `E2E_QA_Recipe_${ts}`,
          description: "Private admin recipe",
          imagePath: "https://picsum.photos/seed/qarecipe/400/300",
          ingredients: [{ name: "Water", amount: 1 }],
        },
      });
      expect(rRes.ok()).toBeTruthy();
      recipeId = (await rRes.json())?.data?._id;

      const bRes = await adminPage.request.post("/api/bookmarks", {
        data: {
          title: `E2E_QA_Bookmark_${ts}`,
          link: `https://example.com/e2e-qa-${ts}`,
          description: "Private admin bookmark",
        },
      });
      expect(bRes.ok()).toBeTruthy();
      bookmarkId = (await bRes.json())?.data?._id;

      const nRes = await adminPage.request.post("/api/notes", {
        data: {
          title: `E2E_QA_Note_${ts}`,
          content: "Private admin note",
        },
      });
      expect(nRes.ok()).toBeTruthy();
      noteId = (await nRes.json())?.data?._id;

      // Standard user GET / PUT / DELETE must all be rejected (403 or 404)
      for (const [endpoint, id] of [
        ["/api/recipes", recipeId],
        ["/api/bookmarks", bookmarkId],
        ["/api/notes", noteId],
      ] as const) {
        expect(id).toBeTruthy();
        const getRes = await standardUserPage.request.get(`${endpoint}/${id}`);
        expect([403, 404]).toContain(getRes.status());

        const putRes = await standardUserPage.request.put(`${endpoint}/${id}`, {
          data: { title: "Tampered", name: "Tampered" },
        });
        expect([403, 404]).toContain(putRes.status());

        const delRes = await standardUserPage.request.delete(`${endpoint}/${id}`);
        expect([403, 404]).toContain(delRes.status());
      }
    } finally {
      if (recipeId) await adminPage.request.delete(`/api/recipes/${recipeId}`);
      if (bookmarkId) await adminPage.request.delete(`/api/bookmarks/${bookmarkId}`);
      if (noteId) await adminPage.request.delete(`/api/notes/${noteId}`);
    }
  });
});

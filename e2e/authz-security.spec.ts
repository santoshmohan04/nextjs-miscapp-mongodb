import fs from "node:fs";
import path from "node:path";
import { SignJWT } from "jose";
import { test, expect } from "./fixtures/auth";

function readJwtSecret(): Uint8Array {
  if (process.env.JWT_SECRET) {
    return new TextEncoder().encode(process.env.JWT_SECRET);
  }
  const envPath = path.join(process.cwd(), ".env");
  if (fs.existsSync(envPath)) {
    for (const line of fs.readFileSync(envPath, "utf8").split(/\r?\n/)) {
      const t = line.trim();
      if (!t || t.startsWith("#")) continue;
      const eq = t.indexOf("=");
      if (eq === -1) continue;
      if (t.slice(0, eq).trim() === "JWT_SECRET") {
        const val = t.slice(eq + 1).trim().replace(/^['"]|['"]$/g, "");
        return new TextEncoder().encode(val);
      }
    }
  }
  throw new Error("JWT_SECRET not found in environment or .env");
}

test.describe("Authorization & session security suite", () => {
  test("1 & 2 & 9: API authorization enforced independently of frontend navigation", async ({
    adminPage,
    standardUserPage,
  }) => {
    // Admin can access permitted admin APIs directly without navigating to /authusers
    const adminListRes = await adminPage.request.get("/api/authusers?limit=5");
    expect(adminListRes.status()).toBe(200);
    const adminListJson = await adminListRes.json();
    expect(adminListJson?.success).toBe(true);
    expect(Array.isArray(adminListJson?.data)).toBe(true);

    // Standard user cannot invoke admin-only APIs directly
    const userListRes = await standardUserPage.request.get("/api/authusers?limit=5");
    expect(userListRes.status()).toBe(403);

    const userCreateRes = await standardUserPage.request.post("/api/authusers", {
      data: {
        name: `E2E_QA_Blocked_${Date.now()}`,
        email: `e2e_qa_blocked_${Date.now()}@example.com`,
        password: "Password!123",
      },
    });
    expect(userCreateRes.status()).toBe(403);
  });

  test("3: unauthenticated users cannot access protected APIs", async ({ playwright }) => {
    const apiContext = await playwright.request.newContext({
      storageState: { cookies: [], origins: [] },
    });

    try {
      const getEndpoints = [
        "/api/auth/me",
        "/api/authusers",
        "/api/recipes",
        "/api/bookmarks",
        "/api/notes",
        "/api/chat/threads",
        "/api/activity",
        "/api/export?format=json",
        "/api/meal-plan",
      ];

      for (const endpoint of getEndpoints) {
        const res = await apiContext.get(endpoint);
        expect(res.status(), `Expected 401 for unauthenticated GET ${endpoint}`).toBe(401);
      }

      const putRes = await apiContext.put("/api/profile/avatar", {
        data: { avatarKey: "avatar-1" },
      });
      expect(putRes.status()).toBe(401);

      const postRes = await apiContext.post("/api/notes", {
        data: { title: "E2E_QA_Unauth", content: "Blocked" },
      });
      expect(postRes.status()).toBe(401);
    } finally {
      await apiContext.dispose();
    }
  });

  test("4: expired sessions are rejected with 401", async ({ adminPage, playwright }) => {
    const meRes = await adminPage.request.get("/api/auth/me");
    expect(meRes.status()).toBe(200);
    const adminId = (await meRes.json())?.data?.user?._id;
    expect(adminId).toBeTruthy();

    const secret = readJwtSecret();
    const expiredJwt = await new SignJWT({ id: adminId, tokenVersion: 0 })
      .setProtectedHeader({ alg: "HS256" })
      .setExpirationTime(Math.floor(Date.now() / 1000) - 60)
      .sign(secret);

    const expiredContext = await playwright.request.newContext({
      extraHTTPHeaders: { Cookie: `token=${expiredJwt}` },
    });

    try {
      for (const endpoint of ["/api/auth/me", "/api/authusers", "/api/recipes", "/api/notes"]) {
        const res = await expiredContext.get(endpoint);
        expect(res.status(), `Expected 401 for expired JWT on ${endpoint}`).toBe(401);
      }
    } finally {
      await expiredContext.dispose();
    }
  });

  test("5: invalid and tampered tokens are rejected with 401", async ({ playwright }) => {
    const badTokens = [
      "not-a-jwt",
      "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpZCI6IjAwMDAwMDAwMDAwMDAwMDAwMDAwMDAwMCJ9.invalidsignature",
    ];

    for (const badToken of badTokens) {
      const badContext = await playwright.request.newContext({
        extraHTTPHeaders: { Cookie: `token=${badToken}` },
      });
      try {
        for (const endpoint of ["/api/auth/me", "/api/authusers", "/api/recipes"]) {
          const res = await badContext.get(endpoint);
          expect(res.status(), `Expected 401 for invalid token on ${endpoint}`).toBe(401);
        }
      } finally {
        await badContext.dispose();
      }
    }
  });

  test("6 & 7 & 8: users cannot access, modify, or delete another user's private records or profile", async ({
    adminPage,
    standardUserPage,
  }) => {
    const adminMeRes = await adminPage.request.get("/api/auth/me");
    const adminUser = (await adminMeRes.json())?.data?.user;
    const adminId = adminUser?._id;
    const adminOriginalAvatar = adminUser?.avatarKey || "avatar-1";
    expect(adminId).toBeTruthy();

    const stdMeRes = await standardUserPage.request.get("/api/auth/me");
    const stdOriginalAvatar = (await stdMeRes.json())?.data?.user?.avatarKey || "avatar-2";

    const ts = Date.now();
    let recipeId: string | undefined;
    let bookmarkId: string | undefined;
    let noteId: string | undefined;

    try {
      // Admin creates private E2E_QA_ records
      const rRes = await adminPage.request.post("/api/recipes", {
        data: {
          name: `E2E_QA_SecRecipe_${ts}`,
          description: "Owner-only recipe",
          imagePath: "https://picsum.photos/seed/secrecipe/400/300",
          ingredients: [{ name: "Salt", amount: 1 }],
        },
      });
      expect(rRes.ok()).toBeTruthy();
      recipeId = (await rRes.json())?.data?._id;

      const bRes = await adminPage.request.post("/api/bookmarks", {
        data: {
          title: `E2E_QA_SecBookmark_${ts}`,
          link: `https://example.com/e2e-qa-sec-${ts}`,
        },
      });
      expect(bRes.ok()).toBeTruthy();
      bookmarkId = (await bRes.json())?.data?._id;

      const nRes = await adminPage.request.post("/api/notes", {
        data: {
          title: `E2E_QA_SecNote_${ts}`,
          content: "Owner-only note",
        },
      });
      expect(nRes.ok()).toBeTruthy();
      noteId = (await nRes.json())?.data?._id;

      // 6 & 8: Standard user cannot read, update, or delete admin's private records
      for (const [endpoint, id] of [
        ["/api/recipes", recipeId],
        ["/api/bookmarks", bookmarkId],
        ["/api/notes", noteId],
      ] as const) {
        expect(id).toBeTruthy();
        expect([403, 404]).toContain((await standardUserPage.request.get(`${endpoint}/${id}`)).status());
        expect([403, 404]).toContain(
          (
            await standardUserPage.request.put(`${endpoint}/${id}`, {
              data: { title: "Tampered", name: "Tampered" },
            })
          ).status()
        );
        expect([403, 404]).toContain(
          (await standardUserPage.request.delete(`${endpoint}/${id}`)).status()
        );
      }

      // 7: Standard user cannot change another user's profile via admin API or ID injection
      const putOtherUserRes = await standardUserPage.request.put(`/api/authusers/${adminId}`, {
        data: { name: "Tampered Admin", avatarKey: "avatar-4" },
      });
      expect(putOtherUserRes.status()).toBe(403);

      const injectedAvatar = adminOriginalAvatar === "avatar-4" ? "avatar-3" : "avatar-4";
      await standardUserPage.request.put("/api/profile/avatar", {
        data: { avatarKey: injectedAvatar, userId: adminId, _id: adminId },
      });

      // Confirm admin profile was NOT modified
      const adminVerifyRes = await adminPage.request.get("/api/auth/me");
      const adminVerifyUser = (await adminVerifyRes.json())?.data?.user;
      expect(adminVerifyUser?.name).toBe("E2E Admin");
      expect(adminVerifyUser?.avatarKey || "avatar-1").toBe(adminOriginalAvatar);
    } finally {
      // Restore standard user's original avatarKey and delete only E2E_QA_ records
      await standardUserPage.request.put("/api/profile/avatar", {
        data: { avatarKey: stdOriginalAvatar },
      });
      if (recipeId) await adminPage.request.delete(`/api/recipes/${recipeId}`);
      if (bookmarkId) await adminPage.request.delete(`/api/bookmarks/${bookmarkId}`);
      if (noteId) await adminPage.request.delete(`/api/notes/${noteId}`);
    }
  });
});

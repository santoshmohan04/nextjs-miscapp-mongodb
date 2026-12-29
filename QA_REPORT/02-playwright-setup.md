# 02 — Playwright Authentication & Fixture Setup

**Repository:** `nextjs-miscapp-mongodb`  
**Branch:** `product-improvement`  
**Target URL:** `http://localhost:3000`  
**Date:** 2026-12-29  
**Smoke Test Status:** **10/10 PASSED** (`chromium` + `chromium-mobile`)

---

## 1. Files Created & Updated

| File | Purpose |
| :--- | :--- |
| [e2e/fixtures/auth.ts](file:///c:/My%20Files/Santosh_files/Misc_Projects/nextjs-miscapp-mongodb/e2e/fixtures/auth.ts) | Reusable auth helpers (`loginAsAdmin`, `loginAsStandardUser`, `loginAsUnauthenticatedUser`) and Playwright fixtures (`adminPage`, `standardUserPage`, `unauthenticatedPage`) |
| [e2e/auth-smoke.spec.ts](file:///c:/My%20Files/Santosh_files/Misc_Projects/nextjs-miscapp-mongodb/e2e/auth-smoke.spec.ts) | Authentication, role-isolation, redirect, and logout session-invalidation smoke suite |
| [playwright.config.ts](file:///c:/My%20Files/Santosh_files/Misc_Projects/nextjs-miscapp-mongodb/playwright.config.ts) | Loads `.env.test.local` (without overriding existing shell `process.env`) while preserving all existing projects and `webServer` settings |
| [.gitignore](file:///c:/My%20Files/Santosh_files/Misc_Projects/nextjs-miscapp-mongodb/.gitignore) | Ignores `/playwright/.auth/` so `storageState` files are never committed |

---

## 2. Implemented Auth Helpers & Fixtures

### Helpers
1. **`loginAsAdmin(page)`**:
   - Reads `E2E_ADMIN_EMAIL` and `E2E_ADMIN_PASSWORD` from `process.env` (never hardcoded or logged).
   - Navigates to `/auth`, fills Email and Password, submits `Login`, and asserts navigation to `/home`.
   - Calls `GET /api/auth/me` to verify `200`, `role === "admin"`, and email match.
   - Verifies `/authusers` is visible in navigation (opening and closing the mobile drawer `#app-navigation-drawer` via `Escape` when running on mobile viewports).
2. **`loginAsStandardUser(page)`**:
   - Uses a separate seeded standard account (`process.env.E2E_USER_EMAIL` / `process.env.E2E_USER_PASSWORD`, defaulting to the seeded `E2E User` account) and explicitly guards against reusing `E2E_ADMIN_EMAIL`.
   - Submits `/auth` login, asserts `/home`, verifies `GET /api/auth/me` returns `role === "user"`, and confirms `/authusers` is absent from navigation.
3. **`loginAsUnauthenticatedUser(page)`**:
   - Clears browser cookies, `localStorage`, and `sessionStorage`, and verifies `GET /api/auth/me` returns `401`.

### Fixtures (`test.extend<AuthFixtures>`)
4. **`adminPage`**: Reuses separated admin `storageState` (`playwright/.auth/admin.json`) if valid (`GET /api/auth/me` returns `role === "admin"`), otherwise logs in via `loginAsAdmin`, saves `storageState`, and closes the context on teardown.
5. **`standardUserPage`**: Reuses separated standard-user `storageState` (`playwright/.auth/standard-user.json`) if valid (`role === "user"`), otherwise logs in via `loginAsStandardUser`, saves `storageState`, and closes the context on teardown.
6. **`unauthenticatedPage`**: Launches an isolated context with empty `storageState` (`{ cookies: [], origins: [] }`), verifies `401` on `/api/auth/me`, and closes the context on teardown.

---

## 3. Application Defect Discovered During Smoke Testing

- **Finding (`POST /api/auth/login` omits `role` in `safeUser`):**
  - `app/api/auth/login/route.ts` returns `safeUser` without `role` (or `avatarKey`).
  - Immediately after UI login, Redux `state.auth.user.role` is `undefined`, so `components/Sidebar.tsx` (`user?.role === "admin"`) does **not** render the `/authusers` Admin link until a page reload triggers `GET /api/auth/me`.
  - **Fixture Handling:** `loginAsAdmin(page)` verifies `GET /api/auth/me` (`role === "admin"`), performs a deterministic `page.reload()` + `#user-dropdown` hydration check, and then asserts `/authusers` visibility in navigation.

---

## 4. Smoke Test Results

Command executed:
```powershell
npx playwright test e2e/auth-smoke.spec.ts
```

Result: **10 passed (16.4s)** across `chromium` and `chromium-mobile`:
- `loginAsAdmin authenticates, lands on /home, verifies admin role and /authusers nav` — **PASS** (`chromium`, `chromium-mobile`)
- `adminPage fixture provides an authenticated admin session` — **PASS** (`chromium`, `chromium-mobile`)
- `loginAsStandardUser and standardUserPage enforce non-admin privileges` — **PASS** (`chromium`, `chromium-mobile`)
- `loginAsUnauthenticatedUser and unauthenticatedPage block protected routes` — **PASS** (`chromium`, `chromium-mobile`)
- `logout invalidates the active session` — **PASS** (`chromium`, `chromium-mobile`)

---

## 5. Security & Hygiene Verification
- `playwright/.auth/` is excluded in `.gitignore` and does not appear in `git status`.
- No passwords, JWTs, or session cookies are printed in terminal logs, test assertions, or reports.
- Smoke tests were non-destructive (no database records created, modified, or deleted).

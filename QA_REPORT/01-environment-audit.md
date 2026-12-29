# 01 — Environment & Pre-E2E Audit Report

**Repository:** `nextjs-miscapp-mongodb`  
**Branch:** `product-improvement` (`cbfe101b40345e2461eb86b0ae7780cbb1c56917`)  
**Target URL:** `http://localhost:3000`  
**Audit Date:** 2026-12-29  
**Destructive Testing Safety:** **NOT SAFE (BLOCKED)** — `http://localhost:3000` is connected to the shared `test` database on MongoDB Atlas, not an isolated test database.

---

## 1. Environment Details

- **OS / Runtime:** Windows, Node.js `v22.22.3`, Next.js `16.0.4`, React `19.2.0`, Mongoose `9.0.0`, TypeScript `5.9.3`.
- **Git Branch & Commit:** `product-improvement` at `cbfe101b40345e2461eb86b0ae7780cbb1c56917` (`2026-12-29 15:12:16 +0530`).
- **Environment Files (Secret-Redacted):**
  - `.env`: Defines `MONGODB_CONNECTION_STRING` (`mongodb+srv://misccluster0.ftdnsqw.mongodb.net/`), `JWT_SECRET` (length `36`), `APP_BASE_URL` (length `21`).
  - `.env.test.local`: Defines `PLAYWRIGHT_BASE_URL=http://localhost:3000`, `E2E_ADMIN_EMAIL` (length `21`), `E2E_ADMIN_PASSWORD` (length `10`), and `E2E_TEST_DB=true`.
  - `.gitignore`: Excludes `.env`, `.env*.local`, `/coverage`, `/playwright-report`, `/test-results`, `/playwright/.auth/`.

---

## 2. Application Availability & Branch Alignment

| Check | Status | Observed Details |
| :--- | :--- | :--- |
| `http://localhost:3000` | **UP (`HTTP 200`)** | Responds with `HTTP 200` |
| Server Process | **VERIFIED** | `node.exe` (PID `2020`) running `next start` from `c:\My Files\Santosh_files\Misc_Projects\nextjs-miscapp-mongodb` |
| Build Alignment | **PASS** | `.next/BUILD_ID` (`Hgi1T0g9969XVcK_j04A4`) mtime `2026-12-29T09:42:31.223Z` (15s after commit `cbfe101` at `09:42:16Z`) |

---

## 3. Database Configuration Safety Assessment

**Verdict: UNSAFE FOR DESTRUCTIVE TESTING**

1. **Connection Logic ([mongodb.ts](file:///c:/My%20Files/Santosh_files/Misc_Projects/nextjs-miscapp-mongodb/lib/mongodb.ts)):**
   - Test isolation activates **only** when `NODE_ENV === "test"` or `process.env.E2E_TEST_DB === "1"`.
   - When inactive, Mongoose connects to `MONGODB_CONNECTION_STRING`, whose path `/` defaults to database `test`.
2. **Why `localhost:3000` Is Not Isolated:**
   - `next start` runs with `NODE_ENV=production` and does **not** load `.env.test.local`.
   - Even if loaded, `.env.test.local` sets `E2E_TEST_DB=true` instead of `"1"`.
   - `MONGODB_TEST_CONNECTION_STRING` and `MONGODB_TEST_DB_NAME` are not set.
3. **Observed Cluster State (Read-Only):**
   - Active database: `test` on `misccluster0.ftdnsqw.mongodb.net` containing **44 collections** (`authusers`: `53`, `recipes`: `67`, `bookmarks`: `24`, `notes`: `10`, `activitylogs`: `88`, plus unrelated/shared collections such as `employeesdata`, `orders`, `products`, `meetups`, `workoutPlans`).
   - Isolated `miscapp_test` database **does not exist** on the cluster.
   - `test.authusers` contains ~34+ pre-existing non-test user accounts alongside seeded E2E users and 15+ leftover `E2E Signup User` documents from prior runs.

---

## 4. Application Surface, Roles & Test Account Requirements

### Application Routes (`app/`)
- **Public:** `/` (`app/page.tsx`), `/auth`, `/forgot-password`, `/docs`
- **Authenticated (`proxy.ts` matcher):** `/home`, `/recipes`, `/recipes/[id]`, `/bookmarkslist`, `/bookmarkslist/[id]`, `/chatapp`, `/notes`, `/notes/[id]`, `/profile`, `/authusers` (admin API-enforced)
- **Key Components (`components/`):** `AppShell`, `Sidebar`, `header`, `authuserslist`, `recipelist`, `recipedetail`, `recipeitem`, `Avatar`, `AvatarPickerModal`, `DensityToggle`, `ThemeToggle`, `KeyboardShortcuts`, `FeedbackState`, `PasswordInput`, `SearchInput`, `ToastMessage`, `modalscomp`, `paginationdata`.
- **API Endpoints (`app/api/`):**
  - Auth: `/api/auth/login`, `/api/auth/signup`, `/api/auth/logout`, `/api/auth/logout-all`, `/api/auth/me`, `/api/auth/change-password`, `/api/auth/forgot-password`, `/api/auth/reset-password`
  - Admin: `/api/authusers`, `/api/authusers/[id]`
  - Domain: `/api/recipes`, `/api/recipes/[id]`, `/api/recipes/random`, `/api/bookmarks`, `/api/bookmarks/[id]`, `/api/bookmarks/bulk`, `/api/bookmarks/import`, `/api/notes`, `/api/notes/[id]`, `/api/chat/threads`, `/api/chat/threads/[id]`, `/api/chat/messages`, `/api/chat/history`, `/api/chat/prompts`, `/api/chat/save`, `/api/meal-plan`, `/api/activity`, `/api/export`, `/api/profile/avatar`, `/api/profile/update-profile-pic`, `/api/docs`

### User Roles & Auth Requirements
- Roles defined in [models/User.ts](file:///c:/My%20Files/Santosh_files/Misc_Projects/nextjs-miscapp-mongodb/models/User.ts): `"admin"` and `"user"`.
- Session mechanism: `HS256` JWT in `HttpOnly` `token` cookie ([lib/jwt.ts](file:///c:/My%20Files/Santosh_files/Misc_Projects/nextjs-miscapp-mongodb/lib/jwt.ts), [lib/auth.ts](file:///c:/My%20Files/Santosh_files/Misc_Projects/nextjs-miscapp-mongodb/lib/auth.ts)) with `tokenVersion` check.
- Admin-only endpoints (`/api/authusers*`) enforce `getSessionUser()` (`401`) and `requireRole(user, "admin")` (`403`).

### Seeded & Environment Accounts
- **Primary Admin (`E2E_ADMIN_EMAIL` / `E2E_ADMIN_PASSWORD`):** Exists in `authusers` (`id: 6b327cdd2646ac6783a8e517`, `name: "E2E Admin"`, `role: "admin"`).
- **Seeded Standard Users ([scripts/seed-all.mjs](file:///c:/My%20Files/Santosh_files/Misc_Projects/nextjs-miscapp-mongodb/scripts/seed-all.mjs)):** `E2E User` (`role: "user"`), `Alice Sample` (`role: "user"`), `Bob Sample` (`role: "user"`).

---

## 5. Existing Test Infrastructure

- **Unit / Integration (Vitest `v5.1.2`, [vitest.config.ts](file:///c:/My%20Files/Santosh_files/Misc_Projects/nextjs-miscapp-mongodb/vitest.config.ts)):**
  - `npm test` (`vitest run`): **10 test files, 38 tests passing** (`auth-api`, `bookmarks-api`, `notes-api`, `lib-helpers`, `reducers`, `store-actions`, `store-reducers`, `validation`, `feedback-state`, `ui-components`).
  - Coverage thresholds: 90% lines/functions/statements, 80% branches.
- **E2E (Playwright `1.66.1`, [playwright.config.ts](file:///c:/My%20Files/Santosh_files/Misc_Projects/nextjs-miscapp-mongodb/playwright.config.ts)):**
  - Projects: `chromium` (desktop) and `chromium-mobile` (`390x844`).
  - Existing specs:
    - [e2e/auth-navigation.spec.ts](file:///c:/My%20Files/Santosh_files/Misc_Projects/nextjs-miscapp-mongodb/e2e/auth-navigation.spec.ts): Unauthenticated redirects, auth tabs, mobile layout width, mocked login error.
    - [e2e/full-app.spec.ts](file:///c:/My%20Files/Santosh_files/Misc_Projects/nextjs-miscapp-mongodb/e2e/full-app.spec.ts): Signup/logout, recipes/bookmarks/notes CRUD, chat, density toggle, keyboard shortcuts, profile, export, activity, docs, meal-plan, forgot-password, admin `/authusers` check.
    - [e2e/fixtures/auth.ts](file:///c:/My%20Files/Santosh_files/Misc_Projects/nextjs-miscapp-mongodb/e2e/fixtures/auth.ts), [e2e/auth-smoke.spec.ts](file:///c:/My%20Files/Santosh_files/Misc_Projects/nextjs-miscapp-mongodb/e2e/auth-smoke.spec.ts), [e2e/admin-rbac.spec.ts](file:///c:/My%20Files/Santosh_files/Misc_Projects/nextjs-miscapp-mongodb/e2e/admin-rbac.spec.ts), [e2e/authz-security.spec.ts](file:///c:/My%20Files/Santosh_files/Misc_Projects/nextjs-miscapp-mongodb/e2e/authz-security.spec.ts): Auth fixtures, smoke tests, admin RBAC, and session security suites.

---

## 6. Missing Dependencies & Configuration Gaps

- `dotenv` is not in `package.json` (`playwright.config.ts` uses a lightweight file loader for `.env.test.local`).
- Dedicated test database (`miscapp_test` or `MONGODB_TEST_CONNECTION_STRING`) is not provisioned/seeded.
- `E2E_TEST_DB` in `.env.test.local` is `"true"` instead of `"1"`.

---

## 7. Risks & Blockers

1. **BLOCKER — Shared `test` Database Active:** Running destructive tests or `seed:all` without `E2E_TEST_DB=1` targets the shared `test` database containing pre-existing user data.
2. **Hardcoded Credentials & Uncleaned Signup Artifacts in `e2e/full-app.spec.ts`:** `full-app.spec.ts` uses hardcoded credentials and creates `E2E Signup User` accounts without deleting them.
3. **Post-Login `role` Omission:** `POST /api/auth/login` omits `role` in `safeUser`, delaying `Sidebar` `/authusers` rendering until a reload triggers `GET /api/auth/me`.
4. **`/docs` Swagger Definition Warning:** `/docs` renders Swagger UI with `"Unable to render this definition — The provided definition does not specify a valid version field"`.

---

## 8. Recommended Next Steps

1. Set `E2E_TEST_DB=1` and `MONGODB_TEST_DB_NAME=miscapp_test` (or `MONGODB_TEST_CONNECTION_STRING`) in the test server's environment and `.env.test.local`.
2. Start a dedicated test server instance against `miscapp_test` and seed it with `npm run seed:all` (`E2E_TEST_DB=1`).
3. Keep all test-created records prefixed with `E2E_QA_` and cleaned up in `finally` blocks; update `e2e/full-app.spec.ts` to use `e2e/fixtures/auth.ts` and clean up signup users before running destructive suites.

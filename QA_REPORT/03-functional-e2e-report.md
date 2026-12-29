# 03 — Comprehensive Functional E2E Test Report (Baseline)

**Repository:** `nextjs-miscapp-mongodb`  
**Branch:** `product-improvement`  
**Target URL:** `http://localhost:3000`  
**Command:** `npx playwright test e2e/functional --project=chromium --workers=2`  
**Execution Date:** 2026-12-29  
**Baseline Result:** **13 PASSED, 1 FAILED** (Duration: `1m 06s`)  
**HTML Report:** [playwright-report/index.html](file:///c:/My%20Files/Santosh_files/Misc_Projects/nextjs-miscapp-mongodb/playwright-report/index.html)

---

## 1. Suite Summary by Functional Area

| Area | Spec File | Cases | Passed | Failed | Notes |
| :--- | :--- | :---: | :---: | :---: | :--- |
| 01. Authentication | [01-auth.spec.ts](file:///c:/My%20Files/Santosh_files/Misc_Projects/nextjs-miscapp-mongodb/e2e/functional/01-auth.spec.ts) | 4 | 3 | 1 | Client-side exception during signup/logout-all/forgot-password flow |
| 02. Dashboard | [02-dashboard.spec.ts](file:///c:/My%20Files/Santosh_files/Misc_Projects/nextjs-miscapp-mongodb/e2e/functional/02-dashboard.spec.ts) | 2 | 2 | 0 | Stats, activity, quick actions, loading/empty/error states |
| 03. Recipes & Meal Planner | [03-recipes-mealplan.spec.ts](file:///c:/My%20Files/Santosh_files/Misc_Projects/nextjs-miscapp-mongodb/e2e/functional/03-recipes-mealplan.spec.ts) | 2 | 2 | 0 | UI create, search, filter, favorite, detail, random, invalid ID, empty state, meal planner |
| 04. Bookmarks | [04-bookmarks.spec.ts](file:///c:/My%20Files/Santosh_files/Misc_Projects/nextjs-miscapp-mongodb/e2e/functional/04-bookmarks.spec.ts) | 1 | 1 | 0 | UI create, search, sort, detail, JSON import, duplicate import, bulk select & delete |
| 05. Notes | [05-notes.spec.ts](file:///c:/My%20Files/Santosh_files/Misc_Projects/nextjs-miscapp-mongodb/e2e/functional/05-notes.spec.ts) | 1 | 1 | 0 | UI create, markdown detail, edit, search, tags, invalid ID, delete |
| 06. Chat | [06-chat.spec.ts](file:///c:/My%20Files/Santosh_files/Misc_Projects/nextjs-miscapp-mongodb/e2e/functional/06-chat.spec.ts) | 1 | 1 | 0 | Create thread, send message, reload persistence, rename, search, network error, delete |
| 07. Profile, Admin & Docs | [07-profile-admin-docs.spec.ts](file:///c:/My%20Files/Santosh_files/Misc_Projects/nextjs-miscapp-mongodb/e2e/functional/07-profile-admin-docs.spec.ts) | 3 | 3 | 0 | Profile avatar, dedicated `E2E_QA_` password validations, admin CRUD, standard user `403`, `/docs` Swagger/CDN/spec failures |
| **Total** | **7 spec files** | **14** | **13** | **1** | |

---

## 2. Detailed Baseline Results & Defect Evidence

### Passing Scenarios (13/14)
- **01-auth (3 passed):**
  - Login as admin, session persistence across `reload()`, and logout (`#user-dropdown` -> `Logout`).
  - Required fields, invalid credentials (`Invalid credentials`), weak password validation, and password mismatch on signup.
  - Protected route redirection (`/home`, `/recipes`, `/bookmarkslist`, `/notes`, `/profile`, `/authusers` -> `/auth?redirect=...`) and expired `HS256` JWT rejection.
- **02-dashboard (2 passed):**
  - Quick Stats, Recent Activity, Quick Actions navigation to `/recipes`, zero `pageerror`s.
  - Loading skeleton, empty state (`0` totals), and `500` API failure alert rendering.
- **03-recipes-mealplan (2 passed):**
  - Recipes list, UI creation modal (`#name`, `#imagePath`, `#description`, ingredients, `alert` handling), search (`e.g. pasta`), `Apply` filter, favorite toggle, `/recipes/[id]` detail, invalid ID handling, random recipe, empty state, and cleanup.
  - Meal Planner validation, adding `E2E_QA_Meal_<ts>`, reload persistence, and removal.
- **04-bookmarks (1 passed):**
  - Bookmarks list, UI modal creation, search, sort (`title`), detail screen (`/bookmarkslist/[id]`), JSON import, duplicate JSON import, bulk checkbox selection, and bulk deletion.
- **05-notes (1 passed):**
  - Notes list, UI creation with markdown & tags, search, `/notes/[id]` markdown heading render, title edit & reload persistence, invalid note ID error, and cleanup.
- **06-chat (1 passed):**
  - Create thread, empty message validation, send `E2E_QA_Message_<ts>`, reload persistence, thread rename & search (`Search threads…`), mocked `500` network error on `/api/chat/messages`, and thread deletion.
- **07-profile-admin-docs (3 passed):**
  - Admin profile details & `avatarKey` persistence (restored to `avatar-1` in `finally`), plus dedicated `E2E_QA_` account password change (`401` on invalid current password, `400` on mismatch, `200` on valid change, `200` on `/api/auth/logout-all`).
  - Admin `/authusers` UI user creation (`E2E_QA_AdminOp_<ts>`), search, duplicate email (`409`), cleanup, and standard user `403` enforcement.
  - `/docs` Swagger UI loading (`.swagger-ui`), mocked `/api/docs` `500` spec failure, and mocked `https://unpkg.com/**` CDN failure.

### Failing Scenario (1/14 — Baseline Defect)
- **Test:** `01 - Authentication › signup, duplicate email, forgot password, password reset, and logout all sessions` ([01-auth.spec.ts:70](file:///c:/My%20Files/Santosh_files/Misc_Projects/nextjs-miscapp-mongodb/e2e/functional/01-auth.spec.ts#L70))
- **Expected:** User signs up, logs out all sessions, sees duplicate-email error on re-signup, and completes forgot-password / reset-password flow without unhandled client exceptions.
- **Actual:** Browser rendered Next.js client-side error boundary (`"Application error: a client-side exception has occurred while loading localhost"`) causing the test to hit the `60000ms` timeout.
- **Evidence Retained:**
  - Screenshots: `test-results/functional-01-auth-01---Au-ed376-set-and-logout-all-sessions-chromium/test-failed-1.png`, `test-failed-2.png`
  - Trace: `test-results/functional-01-auth-01---Au-ed376-set-and-logout-all-sessions-chromium/trace.zip`
  - Error Context: `test-results/functional-01-auth-01---Au-ed376-set-and-logout-all-sessions-chromium/error-context.md`

---

## 3. Known Baseline Defects (Not Modified During Baseline Phase)
1. **Client-Side Exception During Auth Signup/Logout-All/Forgot-Password Flow** (Failure #1 above).
2. **`POST /api/auth/login` Omits `role` in `safeUser`** (Documented in `02-playwright-setup.md`; `loginAsAdmin` reloads once to hydrate `role` via `GET /api/auth/me`).
3. **`/docs` Swagger Definition Warning** (`"Unable to render this definition — The provided definition does not specify a valid version field"`).

---

## 4. Cleanup & Account Integrity
- Post-run cleanup removed the `E2E_QA_Signup_*` user left by the timed-out test (`Remaining E2E_QA_ users: 0`).
- Administrator account (`E2E Admin`, `role: admin`, `avatarKey: avatar-1`) and password remain completely intact.

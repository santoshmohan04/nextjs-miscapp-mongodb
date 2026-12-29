# 07 — Defect Resolution & Regression Verification Report

**Repository:** `nextjs-miscapp-mongodb`  
**Branch:** `product-improvement`  
**Resolution Date:** 2026-12-29  
**Verification Target:** Rebuilt production build (`npm run build` -> `next start -p 3001`) + Vitest (`npm test`)

---

## 1. Defect Classification & Resolution Summary

| Defect ID | Severity | Title | Affected File(s) | Status |
| :--- | :---: | :--- | :--- | :---: |
| **DEF-001** | **P1** | `POST /api/auth/login` omits `role` & `avatarKey` from `safeUser`, hiding `/authusers` nav until reload | [app/api/auth/login/route.ts](file:///c:/My%20Files/Santosh_files/Misc_Projects/nextjs-miscapp-mongodb/app/api/auth/login/route.ts) | **FIXED & VERIFIED** |
| **DEF-002** | **P1** | React Error #185 (infinite render loop) in `SignupForm` / `LoginForm` when toast error fires (`409` / `401`) | [components/ToastMessage.tsx](file:///c:/My%20Files/Santosh_files/Misc_Projects/nextjs-miscapp-mongodb/components/ToastMessage.tsx) | **FIXED & VERIFIED** |
| **DEF-003** | **P1** | Unhandled `SyntaxError` (`pageerror`) on invalid Bookmark JSON import | [components/bookmarks/bookmarkslist.tsx](file:///c:/My%20Files/Santosh_files/Misc_Projects/nextjs-miscapp-mongodb/components/bookmarks/bookmarkslist.tsx) | **FIXED & VERIFIED** |
| **DEF-004** | **P2** | `POST /api/bookmarks` & `POST /api/recipes` return HTTP `500` instead of `400` on missing required fields (`{}`) | [app/api/bookmarks/route.ts](file:///c:/My%20Files/Santosh_files/Misc_Projects/nextjs-miscapp-mongodb/app/api/bookmarks/route.ts), [app/api/recipes/route.ts](file:///c:/My%20Files/Santosh_files/Misc_Projects/nextjs-miscapp-mongodb/app/api/recipes/route.ts) | **FIXED & VERIFIED** |
| **DEF-005** | **P2** | `/docs` Swagger UI fails to render OpenAPI spec because `/api/docs` wraps spec in `{ success, data }` | [app/api/docs/route.ts](file:///c:/My%20Files/Santosh_files/Misc_Projects/nextjs-miscapp-mongodb/app/api/docs/route.ts) | **FIXED & VERIFIED** |
| **DEF-006** | **P2** | Unlabelled icon-only buttons (`2`) & search input (`1`) on `/authusers` | [components/authuserslist.tsx](file:///c:/My%20Files/Santosh_files/Misc_Projects/nextjs-miscapp-mongodb/components/authuserslist.tsx) | **FIXED & VERIFIED** |
| **DEF-007** | **P2/P3** | Remaining unlabelled inputs (`/notes`, `/chatapp`) and heading hierarchy (`h4` header before `h3` page heading) | `components/header.tsx`, `app/(authenticated)/notes/page.tsx`, `components/chatapp/chatui.tsx` | **DEFERRED** (tracked for follow-up) |

---

## 2. Root Causes, Minimal Fixes & Regression Evidence

### DEF-001 (P1): Missing `role` in `POST /api/auth/login`
- **Root Cause:** `safeUser` in `app/api/auth/login/route.ts` omitted `role` and `avatarKey`, leaving Redux `state.auth.user.role` `undefined` until a page reload fetched `GET /api/auth/me`.
- **Fix:** Added `role: user.role` and `avatarKey: user.avatarKey ?? ""` to `safeUser`.
- **Regression Evidence:** Removed the `page.reload()` workaround from `loginAsAdmin` in [e2e/fixtures/auth.ts](file:///c:/My%20Files/Santosh_files/Misc_Projects/nextjs-miscapp-mongodb/e2e/fixtures/auth.ts). `e2e/auth-smoke.spec.ts` passed (`5/5` on `chromium`), confirming `/authusers` appears immediately after login.

### DEF-002 (P1): React Error #185 Infinite Loop in `ToastProvider`
- **Root Cause:** `ToastProvider` in `components/ToastMessage.tsx` created a new `showToast` function and context object on every render, causing `useEffect(..., [error, showToast])` in `SignupForm` and `LoginForm` to re-trigger infinitely whenever `error` was truthy.
- **Fix:** Memoized `showToast` with `useCallback(..., [])` and the context value with `useMemo(() => ({ showToast }), [showToast])`.
- **Regression Evidence:** `e2e/functional/01-auth.spec.ts` passed (`4/4` in `6.3s`) with zero `pageerror`s on `409 Conflict` duplicate signup.

### DEF-003 (P1): Unhandled `SyntaxError` on Invalid Bookmark JSON Import
- **Root Cause:** `handleImportJson` in `components/bookmarks/bookmarkslist.tsx` used `try { JSON.parse(text) } finally {}` without a `catch` block.
- **Fix:** Added `catch` handling and an `importError` alert banner (`role="alert"`).
- **Regression Evidence:** `e2e/validation-negative.spec.ts` (`bookmarks: invalid URL, invalid JSON import, and oversized JSON payload`) passed with `pageErrors: []`.

### DEF-004 (P2): HTTP `500` on Missing Required Fields in Bookmarks & Recipes `POST`
- **Root Cause:** `POST /api/bookmarks` and `POST /api/recipes` passed unvalidated `{}` bodies to Mongoose `create()`, throwing `ValidationError` into the generic `500` `catch` block.
- **Fix:** Added explicit `400 VALIDATION_ERROR` checks for `title`/`link` in `app/api/bookmarks/route.ts` and `name` in `app/api/recipes/route.ts`.
- **Regression Evidence:** `e2e/validation-negative.spec.ts` (`API boundary validation`) passed (`5/5`).

### DEF-005 (P2): `/docs` Swagger UI Spec Wrapper Mismatch
- **Root Cause:** `GET /api/docs` returned `successResponse(spec)` (`{ success: true, data: spec }`), whereas Swagger UI expects the OpenAPI `3.0.0` object at the root.
- **Fix:** Updated `app/api/docs/route.ts` to return `NextResponse.json(spec)`.
- **Regression Evidence:** Added assertion in `e2e/functional/07-profile-admin-docs.spec.ts` verifying `"Misc App API Documentation"` is visible and `"Unable to render this definition"` has count `0`; passed (`3/3`).

### DEF-006 (P2): Unlabelled Controls on `/authusers`
- **Root Cause:** Search input and Grid/List icon buttons in `components/authuserslist.tsx` lacked `aria-label`.
- **Fix:** Added `aria-label="Search users by name"`, `aria-label="Grid view"`, and `aria-label="List view"`.
- **Regression Evidence:** `e2e/a11y-browser.spec.ts` passed (`4/4` on `chromium`), reporting `unlabelledButtons: 0` and `unlabelledInputs: 0` on `/authusers` (down from `2` and `1`).

---

## 3. Verification Summary

- **Vitest (`npm test`):** `10` test files, `38` tests **PASSED**.
- **Production Build (`npm run build`):** Compiled cleanly (`40/40` routes).
- **Playwright Regression Runs (against rebuilt `http://localhost:3001`):**
  - `e2e/auth-smoke.spec.ts`: **5/5 PASSED**
  - `e2e/functional/01-auth.spec.ts`: **4/4 PASSED**
  - `e2e/functional/07-profile-admin-docs.spec.ts`: **3/3 PASSED**
  - `e2e/validation-negative.spec.ts`: **5/5 PASSED**
  - `e2e/a11y-browser.spec.ts`: **4/4 PASSED**
- **Cleanup & Integrity:** `Remaining E2E_QA_ users: 0`; `E2E Admin` (`role=admin`, `avatarKey=avatar-1`) intact. *(Note: The original `next start` process on port `3000` was left untouched; restart it to serve the rebuilt `.next` bundle on port `3000`.)*

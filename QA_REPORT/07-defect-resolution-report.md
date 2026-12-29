# 07 — Defect Resolution & Regression Verification Report (Updated)

**Repository:** `nextjs-miscapp-mongodb`  
**Branch:** `product-improvement`  
**Verification Date:** 2026-12-29  
**Target Server:** Rebuilt `next start -p 3000` connected to isolated `miscapp_test`

---

## 1. Resolved Defects

| Defect ID | Severity | Resolution | Regression Evidence |
| :--- | :---: | :--- | :--- |
| **DEF-001** | **P1** | `POST /api/auth/login` includes `role` & `avatarKey` | `auth-smoke.spec.ts` `10/10` passed without reload |
| **DEF-002** | **P1** | `ToastProvider` memoizes `showToast` & context value | `01-auth.spec.ts` `8/8` passed (`0` React #185 errors) |
| **DEF-003** | **P1** | `handleImportJson` catches invalid JSON & shows alert | `validation-negative.spec.ts` `10/10` passed |
| **DEF-004** | **P2** | `POST /api/bookmarks` & `POST /api/recipes` return `400` on `{}` | `validation-negative.spec.ts` `10/10` passed |
| **DEF-005** | **P2** | `GET /api/docs` returns raw OpenAPI `3.0.0` spec | `07-profile-admin-docs.spec.ts` `6/6` passed |
| **DEF-006** | **P2** | `aria-label`s on `/authusers` toggles, search, and `UserCard` Edit/Delete | `a11y-browser.spec.ts` `8/8` passed (`0` unlabelled on `/authusers`) |
| **DEF-007** | **P2/P3** | `controlId` labels on `/notes`, `aria-label` on `/chatapp`, semantic `h1`->`h2` hierarchy, removed empty `<h1>` on `/profile` | `a11y-browser.spec.ts` `8/8` passed on desktop & mobile |

---

## 2. Full Verification Evidence
- `npm run lint`: **0 errors, 17 warnings**
- `npm run test:coverage`: **10/10 files, 38/38 tests passed** (`97.47%` lines)
- `npm run build`: **Passed** (`40/40` routes)
- `npm run test:e2e -- --workers=1` (`http://localhost:3000`): **90/90 passed** (`0` failed, `0` skipped, `5m 17s`)

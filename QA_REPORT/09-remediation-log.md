# 09 — QA Blocker Remediation Log

**Date:** 2026-12-29  
**Branch:** `product-improvement`  

## Files Changed and Rationale

| File | Change Summary | Reason |
| :--- | :--- | :--- |
| `.env.test.local` | Changed `E2E_TEST_DB=true` to `E2E_TEST_DB=1` and added `MONGODB_TEST_DB_NAME=miscapp_test` | Match `lib/mongodb.ts` strict `"1"` check for isolated `miscapp_test` DB |
| [eslint.config.mjs](file:///c:/My%20Files/Santosh_files/Misc_Projects/nextjs-miscapp-mongodb/eslint.config.mjs) | Added `playwright-report/**`, `test-results/**`, `coverage/**` to `globalIgnores` | Prevent ESLint from linting generated Playwright/Vitest report bundles |
| [e2e/fixtures/auth.ts](file:///c:/My%20Files/Santosh_files/Misc_Projects/nextjs-miscapp-mongodb/e2e/fixtures/auth.ts) | Renamed fixture callback parameter `use` -> `provide` | Resolve `3` `react-hooks/rules-of-hooks` ESLint false-positive errors |
| [components/header.tsx](file:///c:/My%20Files/Santosh_files/Misc_Projects/nextjs-miscapp-mongodb/components/header.tsx) | Changed `<h4>{pageTitle}</h4>` to `<h1 className="h4 mb-0">{pageTitle}</h1>` | Establish semantic `<h1>` page title while preserving `h4` visual styling |
| [app/(authenticated)/profile/page.tsx](file:///c:/My%20Files/Santosh_files/Misc_Projects/nextjs-miscapp-mongodb/app/(authenticated)/profile/page.tsx) | Removed empty `<h1></h1>` | Eliminate empty heading violation (`DEF-007`) |
| [app/(authenticated)/home/page.tsx](file:///c:/My%20Files/Santosh_files/Misc_Projects/nextjs-miscapp-mongodb/app/(authenticated)/home/page.tsx) | Changed `<h3>Home Dashboard</h3>` to `<h2 className="h3 mb-0">Home Dashboard</h2>` | Fix inverted `h4 -> h3` heading hierarchy (`DEF-007`) |
| [components/bookmarks/bookmarkslist.tsx](file:///c:/My%20Files/Santosh_files/Misc_Projects/nextjs-miscapp-mongodb/components/bookmarks/bookmarkslist.tsx) | Changed `<h3>My Bookmarks</h3>` to `<h2 className="h3 fw-bold mb-0">My Bookmarks</h2>` | Fix inverted `h4 -> h3` heading hierarchy (`DEF-007`) |
| [app/(authenticated)/notes/page.tsx](file:///c:/My%20Files/Santosh_files/Misc_Projects/nextjs-miscapp-mongodb/app/(authenticated)/notes/page.tsx) | Added `controlId` to all `5` `Form.Group`s; changed `<h3>` to `<h2 className="h3 mb-0">` | Associate `<Form.Label>` with inputs and fix heading hierarchy (`DEF-007`) |
| [components/chatapp/chatui.tsx](file:///c:/My%20Files/Santosh_files/Misc_Projects/nextjs-miscapp-mongodb/components/chatapp/chatui.tsx) | Added `aria-label="Chat message"` to message `<input>` | Resolve unlabelled chat input (`DEF-007`) |
| [components/authuserslist.tsx](file:///c:/My%20Files/Santosh_files/Misc_Projects/nextjs-miscapp-mongodb/components/authuserslist.tsx) | Changed `<h3>Auth Users</h3>` to `<h2 className="h3 fw-bold">Auth Users</h2>` | Fix inverted `h4 -> h3` heading hierarchy (`DEF-007`) |
| [components/users/UserCard.tsx](file:///c:/My%20Files/Santosh_files/Misc_Projects/nextjs-miscapp-mongodb/components/users/UserCard.tsx) | Added `aria-label` to Edit and Delete icon buttons | Resolve unlabelled icon buttons on `/authusers` cards |
| [e2e/a11y-browser.spec.ts](file:///c:/My%20Files/Santosh_files/Misc_Projects/nextjs-miscapp-mongodb/e2e/a11y-browser.spec.ts) | Added assertions for `0` unlabelled buttons/inputs, non-empty headings, and heading hierarchy | Regression coverage for `DEF-006` and `DEF-007` |
| [e2e/admin-rbac.spec.ts](file:///c:/My%20Files/Santosh_files/Misc_Projects/nextjs-miscapp-mongodb/e2e/admin-rbac.spec.ts) | Scoped `getByRole("alert")` with `.filter({ hasText: /Forbidden/i }).first()` | Avoid strict-mode collision with `#__next-route-announcer__` |
| [e2e/functional/05-notes.spec.ts](file:///c:/My%20Files/Santosh_files/Misc_Projects/nextjs-miscapp-mongodb/e2e/functional/05-notes.spec.ts) | Awaited `PUT /api/notes/:id` response before `reload()` | Eliminate mobile race condition on note save |
| [e2e/functional/07-profile-admin-docs.spec.ts](file:///c:/My%20Files/Santosh_files/Misc_Projects/nextjs-miscapp-mongodb/e2e/functional/07-profile-admin-docs.spec.ts) | Scoped `"E2E Admin"` assertion to `getByRole("main")` | Avoid matching hidden desktop sidebar on mobile |

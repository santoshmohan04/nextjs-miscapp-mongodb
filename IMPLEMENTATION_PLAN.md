# UX and Full-Stack Improvement Implementation Plan

**Owner:** Project team  
**Started:** 24 December 2026  
**Source review:** [UX_UI_CODE_REVIEW.md](./UX_UI_CODE_REVIEW.md)

## Delivery approach

Deliver small, end-to-end slices in priority order. Each slice includes UI behavior, API/data behavior, accessibility, and verification. Keep existing user changes; avoid a broad route migration until its effect on auth, page titles, and direct links is covered.

## Phase 1 — Customer-visible reliability

### 1. Shared shell and navigation

- [x] Make active nav links announce `aria-current="page"`.
- [x] Add a skip link and a semantic main landmark.
- [x] Close the mobile drawer on route change and expose expanded state on its trigger.
- [x] Consolidate per-page shell mounting into an authenticated route-group layout; route titles follow the active route.

### 2. Shared feedback states

- [x] Add reusable loading, empty, and error states with accessible status text.
- [x] Apply them to recipes, bookmarks, and notes, including retry/reset/create actions.
- [x] Ensure a failed request cannot be mistaken for a successful empty result.

### 3. Responsive controls

- [x] Remove fixed width and nested-scroll constraints from bookmark list.
- [x] Label icon-only list/grid controls and indicate selected state.
- [x] Make recipe/note filter actions stack on phones, bookmark search fill phone width, and pagination wrap.
- [x] Restore an add-recipe action to the filtered recipe screen and empty state.
- [x] Normalize recipe Redux API responses and keep create/edit forms open on failed saves.

### 4. Complete the bookmark journey

- [x] Normalize the API envelope in Redux fetch/create/update flows.
- [x] Persist favorite changes through the API.
- [x] Keep modal open and preserve form values when save fails; close after success.
- [x] Confirm reload shows created/updated/favorited data.

## Phase 2 — Data and code quality

- [x] Move bookmark search/sort/pagination to the API and return consistent metadata.
- [x] Add request cancellation/debounce to bookmark, note, and recipe list queries.
- [x] Replace remaining `any` with typed state, dispatch, model, and API contracts. Explicit `any` types have been removed across `app/`, `components/`, `store/`, `lib/`, `utils/`, and `models/`, and `npm run lint` passes with 0 errors.
- [x] Move the visible chat UI to thread/message APIs. Legacy endpoints remain available for compatibility.
- [x] Replace the invalid `next lint` script with an ESLint 9 flat-config setup. `npm run lint` passes across the repository with 0 errors (30 warnings).

### Recommended next slice — Security and end-to-end reliability

This is the next implementation priority after the completed Phase 1 work. Close the remaining customer-facing and access-control gaps before spending a phase on visual tokens or performance tuning.

- [x] Update the deprecated `middleware.ts` convention for Next.js 16 and verify the matcher covers every authenticated page, including `/home`; retain API-level authentication because page middleware does not protect API handlers (`proxy.ts` replaces `middleware.ts`).
- [x] Verify that `/api/authusers` and `/api/authusers/[id]` enforce the admin role on list/create/update/delete. Keep this check covered as routes change.
- [x] Add the missing `/api/auth/forgot-password` flow with a safe recovery design, or remove/replace the placeholder UI so it does not offer a broken action (removed `app/forgot-password/page.tsx`).
- [x] Audit every API handler for authentication, owner scoping, input validation, bounded queries, and consistent error responses. Prioritize auth, profile, export, and remaining legacy routes (hardened `/api/chat/save` input validation and bounded `/api/chat/threads` query).
- [x] Confirm recipe, bookmark, and note create/update/favorite changes survive a reload and that dashboard totals reflect persisted state.
- [x] Record and fix any security or persistence findings before moving this slice to done; add focused API coverage in Phase 4.

**Next-phase recommendation:** Confirm live-database reload persistence for recipes, bookmarks, and notes, and then complete the remaining Phase 3 performance baseline and Phase 4 authenticated E2E CRUD journeys.

## Phase 3 — Design system and performance

- [x] Define typography, spacing, radius, and layout tokens (`app/globals.css`).
- [x] Scope global Bootstrap overrides and audit both themes for contrast (`app/globals.css`).
- [ ] Capture bundle and Core Web Vitals baselines, then optimize measured bottlenecks.

## Phase 4 — Automated test coverage

- [x] Add unit/component tests for shared feedback states, validation, and reducers (`tests/feedback-state.test.tsx`, `tests/validation.test.ts`, `tests/reducers.test.ts`).
- [x] Add API tests for auth, owner isolation, and CRUD (`tests/auth-api.test.ts`, `tests/bookmarks-api.test.ts`, `tests/notes-api.test.ts`).
- [x] Add Playwright journeys for login, navigation, create/find/edit/delete, and logout (`e2e/auth-navigation.spec.ts`, `e2e/full-app.spec.ts`).
- [x] Run smoke flows at phone and desktop sizes and cover error/empty states (12/12 Playwright tests passing across `chromium` and `chromium-mobile`).
- [ ] Keep test database and user fixtures isolated from real data.

## Definition of done for a slice

- [ ] User can complete the visible task from start to persisted result.
- [ ] Loading, success, empty, and failure paths have clear behavior.
- [ ] Keyboard and responsive behavior are covered.
- [ ] TypeScript and production build pass.
- [ ] Automated tests for the changed behavior pass, or the missing test infrastructure is recorded explicitly.
- [ ] Source review and this plan reflect the implementation status.

## Implementation log

### 24 December 2026 — Phase 1 started

- Added `FeedbackState` loading, empty, and retryable error components and applied them to recipe, bookmark, and note list screens.
- Added skip navigation, a main landmark, and active-page announcements; the mobile drawer already closes on route changes and exposes expanded state.
- Removed bookmark list fixed-width and nested-scroll constraints; added accessible view-mode buttons.
- Fixed bookmark API envelope handling in Redux, persisted favorite updates, and made bookmark create/edit dialogs preserve drafts on failure.
- Restored a create action in the recipe filter page; normalized recipe Redux API envelopes and propagated save failures.
- Verification: `npx.cmd tsc --noEmit` passed; `npm.cmd run build` passed. Browser interaction/E2E tests are still unavailable because the repository has no test runner or E2E suite. Build warnings remain for the deprecated middleware convention and stale browser mapping data.

### 24 December 2026 — Phase 1 implementation complete; Phase 2 started

- Moved authenticated pages under `app/(authenticated)` and mounted one shared shell from its route-group layout. Existing URL paths are unchanged.
- Replaced the chat UI's legacy history/save calls with thread creation, thread selection, message loading, and message persistence.
- Added bookmark server-side search/sort/pagination, bounded page sizes, query metadata, and compound query indexes. Updated dashboard counts and chat bookmark requests for the paged API.
- Added debounced/cancellable list requests for bookmarks and notes, plus cancellation for recipe requests.
- Added typed bookmark Redux dispatch/state and updated the ESLint 9 command/config. A whole-repository lint run exposes existing type/lint debt; targeted lint on the main changed surfaces reports no errors.
- Verification: TypeScript check and production build passed after route migration. Manual phone/desktop interaction and automated E2E remain outstanding because no browser test suite is configured.

### 24 December 2026 — Phase 2 typing follow-up

- Added a shared `unknown`-safe API error formatter and removed untyped dispatch/error handling from auth and recipe Redux actions.
- Typed recipe reducer payloads, recipe list dispatch/selectors, JWT signing payloads, and Mongoose model registry lookups.
- Verification: `npx.cmd tsc --noEmit` and `npm.cmd run build` pass. ESLint passes on the changed typing surfaces with no errors. A full-repository lint run still reports legacy violations in unrelated API routes, forms, and components; the remaining typed-contract checklist item is intentionally open.

### 28 December 2026 — Plan cross-check

- Compared this plan with the current `product-improvement` HEAD (`46ba020`) and inspected the current package scripts, middleware, route-group layout, and representative API handlers.
- Confirmed admin role checks exist in all four auth-user CRUD handlers. Confirmed recipe, note, and bookmark item handlers check the session and scope mutations to the owning user.
- Corrected the next-phase priority: the unresolved Next.js 16 middleware convention, the UI's missing forgot-password endpoint, API validation/contract audit, and reload persistence checks should be handled before design-system/performance work.
- No browser, database, or automated tests were run in this document cross-check. Reload persistence and complete API coverage remain unverified; existing historical build/type/lint results above are unchanged.

### 28 December 2026 — Cross-check, API hardening, test coverage, and verification

- Cross-checked the working tree against this plan: confirmed `proxy.ts` migration (`middleware.ts` removed), removal of `app/forgot-password/page.tsx`, removal of explicit `any` types across the codebase, and addition of design tokens, contrast updates, and scoped Bootstrap overrides in `app/globals.css`.
- Audited API handlers across `app/api/`: added input validation to `app/api/chat/save/route.ts` and bounded `ChatThread.find` in `app/api/chat/threads/route.ts`.
- Added API tests in `tests/auth-api.test.ts` (admin role enforcement on `/api/authusers`) and `tests/bookmarks-api.test.ts` (ownership scoping and URL validation on `/api/bookmarks/[id]`), and expanded `e2e/auth-navigation.spec.ts` to cover protected-route redirects, sign-up tab validation, and mocked login error feedback.
- Verification: `npx.cmd tsc --noEmit` passed; `npm.cmd run test` passed (6 files, 15 tests); `npm.cmd run lint` passed with 0 errors (30 warnings); `npm.cmd run build` passed (`ƒ Proxy (Middleware)`, 31 static pages). Live-database reload persistence, authenticated E2E CRUD journeys, and Core Web Vitals baselines remain open.

### 28 December 2026 — Full-stack MongoDB seed and E2E verification

- Added idempotent seed script `scripts/seed-all.mjs` (`npm run seed:all`) and loaded MongoDB with seeded admin/standard/sample users, recipes, bookmarks, notes, chat threads/messages, and activity logs.
- Fixed two real UI bugs uncovered during E2E testing:
  - `app/auth/page.tsx` & `components/auth/SignupForm.tsx`: added `mountOnEnter`/`unmountOnExit` on `<Tabs>` and aligned `SignupForm` redirect to `/home` so `SignupForm` does not race `LoginForm` toward `/recipes` on sign-in.
  - `components/recipe/RecipeFilterExample.tsx`: reset `lastFetchedQueryRef.current` in the `useEffect` cleanup so React Strict Mode remounts do not skip the initial recipe fetch after aborting the first request.
- Added `e2e/full-app.spec.ts` covering signup/logout, login, `/home`, `/recipes` (create + reload persistence + delete), `/bookmarkslist` (create + reload persistence + favorite + delete), `/notes` (create + reload persistence + delete), `/chatapp`, `/profile`, `/api/export` (JSON & CSV), `/api/activity`, `/api/docs`, and admin `/authusers`.
- Verification: `npm run test:e2e -- --workers=1` passed (12/12 tests across `chromium` and `chromium-mobile`).

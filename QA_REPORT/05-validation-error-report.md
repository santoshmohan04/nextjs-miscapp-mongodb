# 05 — Negative, Boundary-Value & Error-Handling Report

**Repository:** `nextjs-miscapp-mongodb`  
**Branch:** `product-improvement`  
**Target URL:** `http://localhost:3000`  
**Suites Executed:**
- [e2e/validation-negative.spec.ts](file:///c:/My%20Files/Santosh_files/Misc_Projects/nextjs-miscapp-mongodb/e2e/validation-negative.spec.ts): **3 passed, 2 failed (10.0s)** (2 reproducible defects captured)
- [e2e/authz-security.spec.ts](file:///c:/My%20Files/Santosh_files/Misc_Projects/nextjs-miscapp-mongodb/e2e/authz-security.spec.ts): **10/10 passed** (all 9 authorization requirements verified)

---

## 1. Input Category Coverage

| # | Category | Tested Target | Result |
| :--- | :--- | :--- | :--- |
| 1 | Empty values | Login, Signup, Notes, Bookmarks, APIs | **PASS** (UI blocked; Notes/Recipes/AuthUsers APIs `400`; see Defect #2 for Bookmarks API) |
| 2 | Whitespace-only values | Login, Signup, Notes (`"   "`) | **PASS** (Rejected / not persisted) |
| 3 | Invalid email addresses | Login, Signup (`bad-email`) | **PASS** (Validation prevented submission) |
| 4 | Invalid URLs | Bookmark modal (`not-a-valid-url`) | **PASS** (Not created; no crash) |
| 5 | Very long strings | Notes content (2,500+ chars) | **PASS** (Created, rendered, cleaned up) |
| 6 | Special characters | Notes (`<>'"&`) | **PASS** (Escaped cleanly) |
| 7 | Unicode & emoji | Notes (`E2E_QA_🧪🚀_...`) | **PASS** (Persisted & displayed) |
| 8 | HTML / script-like input | Notes (`<script>window.__xss=1</script>`) | **PASS** (`window.__xss` remained `false`) |
| 9 | Duplicate records | Admin `POST /api/authusers` (`409`), Bookmark duplicate import | **PASS** |
| 10 | Invalid IDs | `/notes/not-a-valid-object-id`, `/api/notes/bad-id`, `/api/recipes/bad-id`, `/api/authusers/bad-id` | **PASS** (`400` / error UI, no raw stack trace) |
| 11 | Missing required fields | `POST /api/notes`, `/api/recipes`, `/api/authusers` (`400`); `POST /api/bookmarks` (`500` — **FAIL**) | **PARTIAL (Defect #2)** |
| 12 | Invalid dates | `POST /api/meal-plan` (`date: "not-a-date"`) | **PASS** (`400`/`422`) |
| 13 | Invalid numeric values | `POST /api/meal-plan` (`servings: -5`), `/api/recipes?page=-5&limit=99999` | **PASS** (Clamped/rejected without `500`) |
| 14 | Password boundary values | Signup `7` chars (`Ab!1234`) disabled vs `8` chars (`Ab!12345`) | **PASS** |
| 15 | Mismatched confirmation fields | Signup & Change Password mismatch | **PASS** (Signup disabled; API `400`) |
| 16 | Oversized file upload | Bookmarks JSON import (`>120KB` malformed object) | **PASS** (No crash) |
| 17 | Invalid JSON import | Bookmarks JSON import (`{ broken json !!!`) | **FAIL (Defect #1)** |
| 18 | Malformed Markdown | Notes (```` ```unclosed ````, `[broken](link`) | **PASS** (Rendered safely) |

---

## 2. Error Scenario Coverage (Controlled Interception & Offline)

| Scenario | Tested Target | Result |
| :--- | :--- | :--- |
| HTTP `400`, `401`, `403`, `404`, `409`, `422`, `429`, `500` | `/notes` (`/api/notes?*`) | **PASS** — Error alert shown, spinner stopped (`status` count `0`), no raw stack traces, no `pageerror` |
| Invalid JSON response | `/notes` (`200` `text/html` body) | **PASS** — Error alert rendered cleanly |
| Network timeout / Server unavailable | `/notes` (`route.abort("timedout")`) | **PASS** — Error alert rendered cleanly |
| Offline browser & recovery | `setOffline(true)` -> `setOffline(false)` -> `/notes` | **PASS** — Clean recovery after reconnection |

---

## 3. Reproducible Defects Discovered (Baseline — Not Fixed)

1. **Defect #1 — Unhandled JavaScript `SyntaxError` on Invalid Bookmark JSON Import:**
   - **Location:** `components/bookmarks/bookmarkslist.tsx` (`handleImportJson` uses `try { JSON.parse(text) } finally {}` without a `catch` block).
   - **Actual Behavior:** Uploading invalid JSON triggers an unhandled `pageerror`: `Expected property name or '}' in JSON at position 2 (line 1 column 3)` with no user-facing error alert.
   - **Evidence:** `test-results/validation-negative-05---N-e9d6b--and-oversized-JSON-payload-chromium/test-failed-1.png` and `trace.zip`.
2. **Defect #2 — `POST /api/bookmarks` Returns `500` Instead of `400` on Missing Required Fields:**
   - **Location:** `app/api/bookmarks/route.ts`.
   - **Actual Behavior:** Sending `{}` to `POST /api/bookmarks` returns `HTTP 500` instead of `HTTP 400 VALIDATION_ERROR`.
   - **Evidence:** `test-results/validation-negative-05---N-fe748-alid-dates-negative-numbers-chromium/test-failed-1.png` and `trace.zip`.

---

## 4. Cleanup & Integrity
- Post-run check confirmed `Remaining E2E_QA_ users: 0` and `E2E Admin` (`6b327cdd2646ac6783a8e517`, `role: admin`, `avatarKey: avatar-1`) intact.

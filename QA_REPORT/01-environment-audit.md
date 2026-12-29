# 01 — Environment & Pre-E2E Audit Report (Remediated)

**Repository:** `nextjs-miscapp-mongodb`  
**Branch:** `product-improvement` (`5b5af81` + QA remediation)  
**Target URL:** `http://localhost:3000`  
**Audit Date:** 2026-12-29  
**Destructive Testing Safety:** **SAFE (ISOLATED)** — `http://localhost:3000` is now running against the dedicated `miscapp_test` database (`E2E_TEST_DB=1`, `MONGODB_TEST_DB_NAME=miscapp_test`).

---

## 1. Environment Details

- **OS / Runtime:** Windows, Node.js `v22.22.3`, Next.js `16.0.4`, React `19.2.0`, Mongoose `9.0.0`, TypeScript `5.9.3`.
- **Environment Files (Secret-Redacted):**
  - `.env`: Defines `MONGODB_CONNECTION_STRING`, `JWT_SECRET`, `APP_BASE_URL`.
  - `.env.test.local`: Updated to set `PLAYWRIGHT_BASE_URL=http://localhost:3000`, `E2E_TEST_DB=1`, `MONGODB_TEST_DB_NAME=miscapp_test`, `E2E_ADMIN_EMAIL`, `E2E_ADMIN_PASSWORD`.
  - `.gitignore`: Excludes `.env`, `.env*.local`, `/coverage`, `/playwright-report`, `/test-results`, `/playwright/.auth/`.

---

## 2. Application Availability & Server Identity

| Check | Status | Observed Details |
| :--- | :--- | :--- |
| `http://localhost:3000` | **UP (`HTTP 200`)** | Freshly started `next start -p 3000` serving rebuilt `.next` bundle |
| Isolated Database | **VERIFIED (`miscapp_test`)** | `E2E_TEST_DB=1`, `MONGODB_TEST_DB_NAME=miscapp_test` passed to server process |
| `E2E Admin` Identity | **VERIFIED** | `id: 6b33a2aff976012d42dd974d`, `role: "admin"`, `avatarKey: "avatar-1"` (distinct from shared `test` DB) |

---

## 3. Database Isolation Verification

1. `lib/mongodb.ts` selects `MONGODB_TEST_DB_NAME` (`miscapp_test`) only when `NODE_ENV === "test"` or `process.env.E2E_TEST_DB === "1"`.
2. Production/development runs without `E2E_TEST_DB=1` continue to target the default database without accidental test-DB selection.
3. `miscapp_test` was provisioned and seeded cleanly via `npm run seed:all` under `E2E_TEST_DB=1`, leaving the shared `test` database untouched.

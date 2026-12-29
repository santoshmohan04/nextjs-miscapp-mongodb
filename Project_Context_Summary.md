# Product Development Context — Misc Apps (Next.js + MongoDB)

## 1) Executive Summary
This project is a full-stack Next.js App Router application that combines multiple business modules into one authenticated product shell:
- Authentication + session management
- User profile management (including avatar system)
- Bookmarks manager
- Recipes manager
- Notes manager with tags and search
- Chat assistant UI with threaded conversations
- Activity log tracking
- Data export (JSON/CSV)
- Auth users admin-style listing and CRUD
- API documentation via Swagger UI

It uses cookie-based JWT auth, MongoDB (Mongoose), Redux Toolkit for client state, and React Bootstrap for UI.

---

## 2) Product Modules (Current Scope)

### Authentication
- Unified auth page with Login/Signup tabs (`/auth`)
- APIs:
  - `POST /api/auth/login`
  - `POST /api/auth/signup`
  - `POST /api/auth/logout`
  - `GET /api/auth/me`
  - `POST /api/auth/change-password`
- Session token stored in `token` HttpOnly cookie (7 days)

### Profile
- My Profile page (`/profile`)
- Profile image update (URL-based, uploaded via Firebase on client)
- Avatar system with predefined SVG avatars
- Password change workflow (current/new/confirm)
- APIs:
  - `PUT /api/profile/update-profile-pic`
  - `PUT /api/profile/avatar`

### Bookmarks
- Bookmark list + CRUD UIs with pagination/search in app layer
- APIs:
  - `GET /api/bookmarks`
  - `POST /api/bookmarks`
  - `PUT /api/bookmarks/[id]`
  - `DELETE /api/bookmarks/[id]`
- Auto thumbnail enrichment through Microlink utility

### Recipes
- Recipe list/add/edit/delete for authenticated user
- APIs:
  - `GET /api/recipes` (user-scoped)
  - `POST /api/recipes` (user-scoped)
  - `PUT /api/recipes/[id]` (ownership-validated)
  - `DELETE /api/recipes/[id]` (ownership-validated)
- Seed utility added for product/demo data generation:
  - `npm run seed:recipes -- <userId>`

### Chat Assistant
- Page: `/chatapp`
- Features:
  - Threaded conversations (create, list, delete threads)
  - Persisted chat history per thread
  - Quick options (now submit immediately on click)
  - Bookmark responses rendered as clickable links
  - Show-more/show-less for large bookmark result sets
- APIs:
  - `GET /api/chat/threads` (list all user threads)
  - `POST /api/chat/threads` (create new thread)
  - `PUT /api/chat/threads/[id]` (update thread title)
  - `DELETE /api/chat/threads/[id]` (delete thread)
  - `POST /api/chat/messages` (add message to thread)
  - `GET /api/chat/history` (legacy: get chat history)
  - `POST /api/chat/save` (legacy: save chat history)

### Notes
- Page: `/notes`
- Features:
  - Full CRUD for markdown-based notes
  - Tags support (multi-tag, searchable)
  - Search by title/content
  - Pin notes
  - Pagination
- APIs:
  - `GET /api/notes` (paginated, searchable, filterable by tags)
  - `POST /api/notes` (create note)
  - `PUT /api/notes/[id]` (update note)
  - `DELETE /api/notes/[id]` (delete note)

### Activity Log
- Tracks user actions across the app
- APIs:
  - `GET /api/activity` (paginated activity feed for user)

### Data Export
- Export all user data in JSON or CSV format
- APIs:
  - `GET /api/export` (default JSON format)
  - `GET /api/export?format=csv` (CSV download)

### Auth Users
- Page: `/authusers`
- APIs:
  - `GET /api/authusers` (paginated + search)
  - `POST /api/authusers`
  - `PUT /api/authusers/[id]`
  - `DELETE /api/authusers/[id]`

### API Docs
- Page: `/docs`
- API spec endpoint: `GET /api/docs`
- Swagger generated from route annotations and `lib/swagger.ts`

---

## 3) Frontend Architecture

### Framework and Rendering
- Next.js App Router (`app/`)
- Client-heavy pages (`"use client"` on interactive screens)
- Root route (`/`) performs auth restore and redirects to `/home` or `/auth`

### State Management
- Redux Toolkit store slices:
  - `auth`
  - `recipes`
  - `authUsers`
  - `bookmarks`
  - (Notes managed via API calls without dedicated Redux slice)
- Session restoration triggered in `store/providers.tsx`

### UI System
- React Bootstrap + custom CSS modules
- Shared authenticated shell mounted from `app/(authenticated)/layout.tsx`, with auth-aware header and sidebar navigation
- Toast notification context via `ToastProvider`
- Form validation with `react-hook-form` + `yup`

### Frontend Functional Notes
- Protected pages currently enforce auth primarily via client-side checks (`router.push("/auth")`)
- Chat UI now supports structured bookmark rendering with external links opened in new tab

---

## 4) Backend Architecture

### API Layer
- Next.js Route Handlers under `app/api/**/route.ts`
- JSON request/response contract
- Cookie-based auth for protected endpoints

### Data Layer
- MongoDB via Mongoose
- Shared connection helper: `lib/mongodb.ts`

### Security
- JWT signing/verification using `jose`
- Password hashing with `bcryptjs`
- Cookie flags:
  - `httpOnly: true`
  - `sameSite: "strict"`
  - `secure` in production

### Access Control Pattern
- `getSessionUser()` resolves current authenticated user from cookie token
- Recipes APIs enforce ownership on update/delete
- Several modules require auth but not all are consistently user-scoped yet (see gaps)

---

## 5) Data Model Inventory (Actual)

### `AuthUser` (`models/User.ts`)
- `role` ("admin" | "user", default: "user")
- `name` (required)
- `email` (required, unique)
- `password` (required, excluded by default)
- `profilepic` (optional)
- `avatarKey` (optional, for SVG avatar system)
- `createdAt`, `updatedAt` (timestamps)

### `Bookmark` (`models/Bookmark.ts`)
- `title` (required)
- `link` (required)
- `description` (optional)
- `category` (optional)
- `thumbnail` (optional)
- `favorite` (default: `false`)
- `createdBy` (ObjectId ref: `AuthUser`)
- `createdAt`, `updatedAt` (timestamps)

### `Recipe` (`models/Recipe.ts`)
- `name` (required)
- `description`
- `imagePath`
- `ingredients[]` (`name`, `amount`)
- `favorite` (boolean, indexed)
- `tags[]` (string array, indexed)
- `createdBy` (required ObjectId ref: `AuthUser`)
- `createdAt`, `updatedAt` (timestamps)

### `Note` (`models/Note.ts`)
- `userId` (required ObjectId ref: `AuthUser`, indexed)
- `title` (required)
- `content` (default: "")
- `tags[]` (string array, indexed)
- `pinned` (boolean, default: false, indexed)
- `createdAt`, `updatedAt` (timestamps)

### `ChatThread` (`models/ChatThread.ts`)
- `userId` (required ObjectId ref: `AuthUser`, indexed)
- `title` (default: "New Thread")
- `lastMessageAt` (Date, indexed)
- `createdAt`, `updatedAt` (timestamps)

### `ChatMessage` (`models/ChatMessage.ts`)
- `threadId` (required ObjectId ref: `ChatThread`, indexed)
- `sender` (required string - "user" or "assistant")
- `text` (required)
- `createdAt` (timestamp, no updatedAt)

### `ActivityLog` (`models/ActivityLog.ts`)
- `userId` (required ObjectId ref: `AuthUser`, indexed)
- `type` (enum: RECIPE_CREATED, RECIPE_UPDATED, RECIPE_DELETED, BOOKMARK_CREATED, BOOKMARK_DELETED, NOTE_CREATED)
- `entityType` (string, indexed)
- `entityId` (ObjectId, indexed)
- `metadata` (mixed object for additional context)
- `createdAt` (timestamp, no updatedAt)

### `ChatHistory` (`models/ChatHistory.ts`) - Legacy
- `userId` (ObjectId)
- `messages[]` (`sender`, `text`, `time`)
- Note: Being superseded by ChatThread + ChatMessage architecture

### `Item` (`models/Item.ts`)
- Generic item model (`name`, `description`) for extensibility/testing

---

## 6) API Contract Snapshot (Product Use)

### Auth
- `POST /api/auth/signup` → register + set token cookie
- `POST /api/auth/login` → authenticate + set token cookie
- `POST /api/auth/logout` → clear token cookie
- `GET /api/auth/me` → get current user session
- `POST /api/auth/change-password` → update password for authenticated user

### Profile
- `PUT /api/profile/update-profile-pic` → update current user profile image URL
- `PUT /api/profile/avatar` → update current user avatar key

### Bookmarks
- `GET /api/bookmarks?page=1&limit=10&search=&sort=recent` → paginated, searchable, sorted bookmarks for authenticated user (`sort=title|favorites` supported)
- `POST /api/bookmarks` → create bookmark
- `PUT /api/bookmarks/[id]` → update bookmark by ID
- `DELETE /api/bookmarks/[id]` → delete bookmark by ID

### Recipes
- `GET /api/recipes` → list current user recipes
- `POST /api/recipes` → create recipe for current user
- `PUT /api/recipes/[id]` → update recipe (ownership validated)
- `DELETE /api/recipes/[id]` → delete recipe (ownership validated)

### Notes
- `GET /api/notes?page=&limit=&search=&tag=&tags=` → paginated searchable notes with tag filtering
- `POST /api/notes` → create note
- `PUT /api/notes/[id]` → update note (ownership validated)
- `DELETE /api/notes/[id]` → delete note (ownership validated)

### Chat
- `GET /api/chat/threads` → list user's chat threads
- `POST /api/chat/threads` → create new chat thread
- `PUT /api/chat/threads/[id]` → update thread title
- `DELETE /api/chat/threads/[id]` → delete thread
- `POST /api/chat/messages` → add message to thread
- `GET /api/chat/history` → legacy: get user chat history
- `POST /api/chat/save` → legacy: append message to user chat history

### Activity
- `GET /api/activity?page=&limit=` → paginated activity log for authenticated user

### Export
- `GET /api/export` → export all user data as JSON (default)
- `GET /api/export?format=csv` → export all user data as CSV file

### Auth Users
- `GET /api/authusers?page=&limit=&q=` → paginated searchable users
- `POST /api/authusers` → create user
- `PUT /api/authusers/[id]` → update user
- `DELETE /api/authusers/[id]` → delete user

### Docs
- `GET /api/docs` → OpenAPI JSON

---

## 7) Current Productization Status & Verification

1. **Server-side route protection (`proxy.ts`)**
   - `proxy.ts` protects `/home`, `/recipes`, `/bookmarkslist`, `/chatapp`, `/profile`, `/authusers`, and `/notes`.
   - All protected API handlers enforce `getSessionUser()` independently, with `tokenVersion` revocation via `POST /api/auth/logout-all`.

2. **Password recovery & auth**
   - `/forgot-password` + `POST /api/auth/forgot-password` and `POST /api/auth/reset-password` provide SHA-256 hashed, 15-minute expiring password reset tokens.

3. **Authorization model**
   - `/api/authusers` and `/api/authusers/[id]` enforce the `admin` role via `requireRole(currentUser, "admin")`.
   - Notes, bookmarks, recipes, meal plans, pinned prompts, and chat threads/messages enforce per-user ownership validation.

4. **Activity log coverage**
   - `ActivityLog` tracks `RECIPE_CREATED`, `RECIPE_UPDATED`, `RECIPE_DELETED`, `BOOKMARK_CREATED`, `BOOKMARK_UPDATED`, `BOOKMARK_DELETED`, `NOTE_CREATED`, `NOTE_UPDATED`, `NOTE_DELETED`, `CHAT_MESSAGE_SENT`, `PROFILE_UPDATED`, and `DATA_EXPORTED`.

5. **Automated tests, isolated test DB, & bundle baseline**
   - Vitest unit/component/API tests (`tests/`) and Playwright E2E tests (`e2e/`) pass (`npm run test`, `npm run test:e2e -- --workers=1`).
   - `lib/mongodb.ts` and `scripts/seed-all.mjs` isolate test runs via `MONGODB_TEST_CONNECTION_STRING` or `E2E_TEST_DB=1` (`miscapp_test`).
   - `npm run perf:baseline` baseline (Dec 29, 2026): 35 JS chunks (1216.6 KB total), 6 CSS files (241.4 KB total).

---

## 8) Recommended Product Development Roadmap

### Phase 1 — Security and Consistency (High Priority)
- Expand middleware matcher to protect all authenticated routes.
- Add role-based authorization for `authusers` management.
- Add/standardize request validation schemas for all API routes.
- Implement missing `forgot-password` API flow or remove placeholder UI.

### Phase 2 — Feature Completeness
- Add `GET /api/recipes/random` (user-scoped) to complete chat recipe intent.
- Enhance activity logging to cover all user actions (chat, profile, exports).
- Standardize API response shape (`{ data, meta, error }`) across all endpoints.
- Add bulk operations for bookmarks and notes (multi-select delete, tag assignment).

### Phase 3 — UX Polish and Integration
- Improve chat intent handling (weather integration, recipe details link, bookmark categories).
- Add "Continue where you left off" dashboard with recent activities.
- Integrate Notes with other modules (save chat message as note, add notes to recipes).
- Add improved search across all modules (unified search endpoint).

### Phase 4 — Reliability and Delivery
- Introduce API integration tests and core UI flow tests.
- Add structured logging and error correlation IDs.
- Add seed/migration tooling for environments (dev/stage/prod parity).
- Add analytics instrumentation for user actions and funnel tracking.
- Implement feature flags for incremental rollouts.

---

## 9) Developer Operations Notes
- Package manager: `npm`
- Main scripts:
  - `npm run dev`
  - `npm run build`
  - `npm run start`
  - `npm run lint` (ESLint 9 flat config)
  - `npm run test` (Vitest)
  - `npm run test:e2e` (Playwright)
  - `npm run seed:all`
  - `npm run seed:recipes -- <userId>`
  - `npm run perf:baseline`
- Environment requirements:
  - `MONGODB_CONNECTION_STRING`
  - `JWT_SECRET`
  - optional `APP_BASE_URL`

---

## 10) Conclusion
The codebase is a comprehensive modular monolith foundation for a multi-feature productivity product. Core full-stack patterns are in place with mature implementations of:
- **Authentication & Authorization**: Cookie-based JWT auth with session management
- **Core Modules**: Recipes, Bookmarks, Notes (all with full CRUD, search, tags, favorites)
- **Chat System**: Threaded conversations with persistent message history
- **Activity Tracking**: User action logging with activity feed
- **Data Export**: Full user data export in JSON/CSV formats
- **Admin Features**: User management with CRUD operations
- **API Documentation**: Auto-generated Swagger docs

The application demonstrates strong per-user data isolation with ownership validation across all major domains. For product-grade readiness, the primary focus areas are consistent server-side protection across all routes, complete auth recovery flows (forgot password), and role-based access control for administrative functions.

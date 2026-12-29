# 06 — Accessibility & Browser-Level QA Report

**Repository:** `nextjs-miscapp-mongodb`  
**Branch:** `product-improvement`  
**Target URL:** `http://localhost:3000`  
**Suite:** [e2e/a11y-browser.spec.ts](file:///c:/My%20Files/Santosh_files/Misc_Projects/nextjs-miscapp-mongodb/e2e/a11y-browser.spec.ts)  
**Browsers Tested:** `chromium` (Desktop) and `chromium-mobile` (`390x844`, touch enabled)  
**Execution Result:** **8/8 PASSED (11.8s)**  
**Tooling Note:** `@axe-core/playwright` is not installed in `package.json`; Playwright `ariaSnapshot()` and live DOM/computed-style accessibility audits were executed.

---

## 1. Accessibility & Interaction Checklist

| # | Check | Desktop (`chromium`) | Mobile (`chromium-mobile`) | Notes |
| :--- | :--- | :---: | :---: | :--- |
| 1 | Keyboard-only navigation | **PASS** | **PASS** | `Tab` advances focus across nav & controls |
| 2 | Tab order | **PASS** | **PASS** | Logical DOM order |
| 3 | Visible focus indicators | **PASS** | **PASS** | Active element focus verified |
| 4 | Enter & Space interactions | **PASS** | **PASS** | Verified on `DensityToggle` button |
| 5 | Escape handling in dialogs | **PASS** | **PASS** | Verified on Shortcuts modal & Bookmark modal |
| 6 | Accessible labels | **PARTIAL** | **PARTIAL** | See Serious findings on `/recipes`, `/notes`, `/chatapp`, `/authusers` |
| 7 | Button accessible names | **PARTIAL** | **PARTIAL** | `2` unlabelled icon buttons on `/authusers` |
| 8 | Form labels | **PARTIAL** | **PARTIAL** | Placeholder-only inputs on `/notes`, `/recipes`, `/chatapp`, `/authusers` |
| 9 | Dialog accessibility | **PASS** | **PASS** | `role="dialog"` present, Escape closes |
| 10 | Navigation landmarks | **PASS** | **PASS** | `navCount: 1`, `mainCount: 1` on all 7 screens |
| 11 | Heading hierarchy | **FAIL** | **FAIL** | `<h4>` header precedes `<h3>` page heading; empty `<h1>` on `/profile` |
| 12 | Image alternative text | **PASS** | **PASS** | `imgsWithoutAlt: 0` across all 7 screens |
| 13 | Error announcements | **PASS** | **PASS** | `role="alert"` rendered on API failure |
| 14 | Loading announcements | **PASS** | **PASS** | Loading states clear cleanly on completion |
| 15 | Color contrast | **INFO** | **INFO** | Light theme body text `rgb(33, 37, 41)` on light surface |
| 16 | Reduced-motion support | **PASS** | **PASS** | `emulateMedia({ reducedMotion: "reduce" })` verified |
| 17 | Focus management (modals) | **PASS** | **PASS** | Modal opens with focus and closes cleanly on `Escape` |

---

## 2. Keyboard Shortcuts Verification (`KeyboardShortcuts.tsx`)

| Shortcut | Expected Behavior | Desktop | Mobile |
| :--- | :--- | :---: | :---: |
| `?` | Opens Keyboard Shortcuts dialog; `Escape` closes | **PASS** | **PASS** |
| `/` | Focuses Search input on `/bookmarkslist` | **PASS** | **PASS** |
| `g` + `h` | Navigates to `/home` | **PASS** | **PASS** |
| `g` + `r` | Navigates to `/recipes` | **PASS** | **PASS** |
| `g` + `b` | Navigates to `/bookmarkslist` | **PASS** | **PASS** |
| `g` + `n` | Navigates to `/notes` | **PASS** | **PASS** |
| `g` + `c` | Navigates to `/chatapp` | **PASS** | **PASS** |
| Input non-interference | Typing `?gh` inside search input does not trigger shortcuts | **PASS** | **PASS** |

---

## 3. Accessibility Violations by Severity (Baseline — Not Modified)

### Serious
1. **Unlabelled Icon-Only Buttons on `/authusers` (`2` buttons):**
   - View-mode toggle buttons (`grid` / `list`) in `components/authuserslist.tsx` lack `aria-label` or `title` attributes.
2. **Form Inputs Relying on Placeholders Without `<label>` or `aria-label`:**
   - `/notes`: `5` unlabelled inputs (title, markdown content, tags, search, tag filter).
   - `/recipes`: `3` unlabelled inputs (filter inputs/select).
   - `/chatapp`: `1` unlabelled input.
   - `/authusers`: `1` unlabelled search input (`Search name...`).

### Moderate
3. **Heading Hierarchy Violations Across Authenticated Screens:**
   - `components/header.tsx` renders an `<h4>` page title before the page's `<h3>` heading (`"Home Dashboard"`, `"My Bookmarks"`, `"My Notes"`, `"Auth Users"`), skipping `<h1>`/`<h2>` and inverting heading levels (`h4` -> `h3`).
   - `/profile` renders an empty `<h1>` (`text: ""`) after `<h4>Profile</h4>`.

### Minor
4. **`@axe-core/playwright` Not Installed:** Automated WCAG rule scanning via axe-core was unavailable; Playwright `ariaSnapshot()` and DOM audits were used instead.

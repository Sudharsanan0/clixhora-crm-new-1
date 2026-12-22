# Stage 3B-1 Independent QA & Security Report

- **Module:** Stage 3B-1 — Auth Frontend Login, Portal Routing, Route Guards, Logout, Password Reset
- **Branch / Commit Reviewed:** `feature/auth-frontend-login` at `ac7b9a7` (based on `main` `937a663`)
- **Date:** 2026-12-22
- **Reviewer Role:** Independent QA / Security Reviewer (did not edit developer code or developer tests)
- **Environment:** macOS 12 (MacBook Air 2017) — no Docker, no local Supabase, Playwright browsers unsupported locally (Playwright runs in GitHub Actions CI)
- **Online project touched:** No

---

## 1. Build, Lint & Test Counts

### Baseline (before adding QA tests)
| Check | Result | Details |
|---|---|---|
| `npm install` | **PASS** | `up to date in 2s` |
| `npm run build` | **PASS** | `tsc -b && vite build` — 2328 modules transformed, built in 2.49s |
| `npm run lint` | **PASS** | `oxlint` — 0 warnings, 0 errors across 83 files (117ms) |
| `npm run test` | **PASS** | **5 test files, 31/31 tests passed** (14.35s) |

Per-file Vitest counts (baseline):
- `src/components/LoginPage.test.tsx`: **16 passed / 0 failed**
- `src/layouts/PortalLayout.test.tsx`: **6 passed / 0 failed**
- `src/config/navigation.test.ts`: **4 passed / 0 failed**
- `src/lib/supabase.test.ts`: **3 passed / 0 failed**
- `src/pages/LandingPage.test.tsx`: **2 passed / 0 failed**

### After Adding Adversarial QA Tests (`src/components/auth/stage3b1.qa.test.tsx`)
| Check | Result | Details |
|---|---|---|
| `npm run test` | **PASS** | **6 test files, 52/52 tests passed** (37.03s) |
| `src/components/auth/stage3b1.qa.test.tsx` | **PASS** | **21 passed / 0 failed** |

### Playwright Specs (not executed locally; run in CI)
In `tests/e2e/stage1.spec.ts` (`Stage 3B-1 auth redirects and public login checks`):
1. `redirects unauthenticated /organization and /employee to /login` — asserts direct visits to `/organization` and `/employee` redirect to `/login` and render `"Welcome back"`.
2. `renders single /login form with no Super Admin link or text, redirects legacy URLs, and toggles password` — asserts `/organization/login` and `/employee/login` redirect to `/login`; `/login` has Work email + Password show/hide toggle, zero `/super admin/i` text, zero `a[href^="/super-admin"]` links, and no horizontal overflow.
3. `/forgot-password renders the reset request form` — navigates from `/login` via `"Forgot password?"`, asserts URL `/forgot-password`, heading, Work email input, `"Send reset link"` button, and no horizontal overflow.
4. `/super-admin is blocked behind the Coming in 3B-3 page` — asserts `/super-admin` renders `/coming in 3b-3/i` and no horizontal overflow.

> **Note:** Commit `ac7b9a7` removed the earlier Stage 1 authenticated portal layout E2E assertions (sidebar, mobile drawer, 5-tab bottom bar) and the direct `/super-admin/login` Playwright assertion from `tests/e2e/stage1.spec.ts`. Those unit checks remain in `src/layouts/PortalLayout.test.tsx` and `src/components/LoginPage.test.tsx`, but CI E2E coverage for authenticated portal layouts will need seeded test users in a follow-up stage.

---

## 2. Verification Table

| Requirement | Status | Evidence (`file:line`) |
|---|---|---|
| Only `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY` used; no `service_role`, `sb_secret`, or JWT keys in `src/` or `dist/` | **OK** | `src/lib/supabase.ts:14-36`. `git grep -n -i "service_role\|sb_secret\|eyJ"` found zero matches in `src/` (only docs, migrations, Edge Function server env, and pgTAP/Deno tests). `grep -ro` on `dist/` matched only Supabase JS's built-in prefix checker `e.startsWith('sb_secret_')`, not a key. |
| One login form with `signInWithPassword`; no workspace tiles; ONE generic error for every failure; button disabled while submitting; password never logged or stored | **OK** | `src/pages/UnifiedLoginPage.tsx:43-74,112-183`; `src/lib/auth.tsx:109-127`; `src/lib/auth-context.ts:37`. `git grep` found no `console.*`, `localStorage`, or `sessionStorage` calls referencing passwords or tokens (`localStorage` is used only for theme in `src/lib/theme.tsx:11,38`). |
| Post-login routing uses `my_portal_access()` matching real SQL return shape: 1 admin → `/organization`, 1 employee → `/employee`, several → `/choose-workspace`, none → `/no-workspace-access` | **OK** | SQL: `supabase/migrations/20261217060000_auth_backend.sql:229-272` returns `{ is_platform_user: bool, organizations: [{ id, name, status, portal_type, role_key }] }`. Frontend: `src/lib/auth.tsx:12-35,47-64` validates every field strictly; `src/lib/auth-context.ts:40-49` routes accordingly. |
| Guards: logged-out → `/login` then back to requested page; internal-only return path (no open redirect); wrong portal → correct portal; `/super-admin/*` blocked for everyone | **PARTIAL** | `src/components/auth/RouteGuards.tsx:28-74` and `src/App.tsx:174-196`. Query param `?next=` is completely ignored (safe). `location.state.from` is checked by `canAccessPath()` (`src/lib/auth-context.ts:51-60`). **Low finding (B-1):** `startsWith('/organization')` / `startsWith('/employee')` lacks a `/` boundary check. |
| Logout works from sidebar, drawer, and employee bottom bar (via `More` drawer), and clears session | **OK** | `src/layouts/PortalLayout.tsx:68-78,120-123,191-195`; `src/components/PortalPlaceholderPage.tsx:24-27,61-69`; `src/lib/auth.tsx:129-136` (clears React session & `portalAccess` in `finally` even if network fails). |
| Forgot password: same message for any email; `redirectTo` is `<origin>/reset-password` | **OK** | `src/pages/ForgotPasswordPage.tsx:24-33,85-95`; `src/lib/auth-context.ts:38` (`"If an account exists, we've sent a reset link."`). Errors and thrown rejections are swallowed and show the same message. |
| Reset password: min 8 chars, confirm field, `updateUser`, then `/login`; handles expired/invalid link without crashing | **PARTIAL** | `src/pages/ResetPasswordPage.tsx:25-54` validates min 8 chars, confirm match, calls `supabase.auth.updateUser({ password })`, navigates to `/login`, and shows a friendly error if `updateUser` fails. **Low finding (B-2):** does not proactively detect an invalid/expired recovery link on page mount before the user submits the form. |
| No Super Admin link on any customer page; dev-only UI hidden when `DEV` is false | **OK** | `git grep -n "super-admin" src/` confirms zero links from customer-facing pages (`LandingPage`, `UnifiedLoginPage`, `OrganizationLayout`, `EmployeeLayout`, `ChooseWorkspacePage`, `NoWorkspaceAccessPage`, `ForgotPasswordPage`, `ResetPasswordPage`). `src/components/LoginPage.tsx:194` gates dev preview UI behind `import.meta.env.DEV`. |
| Comments state guards are UX only and RLS is the real security | **OK** | `src/components/auth/RouteGuards.tsx:9-10`. |

---

## 3. Bugs & Findings

### B-1 — `canAccessPath()` uses loose `startsWith()` prefix matching (**Low**)
- **Location:** `src/lib/auth-context.ts:51-60`
- **Steps to reproduce:** Call `canAccessPath(adminAccess, '/organization-fake')` or pass `state.from.pathname = '/organization-fake'` to `/login`.
- **Expected:** Only exact `/organization` or `/organization/...` (and `/employee` or `/employee/...`) should be accepted.
- **Actual:** `pathname.startsWith('/organization')` returns `true` for `/organization-fake` (still internal to React Router and lands on 404; **not** an external open redirect).

### B-2 — `ResetPasswordPage` waits until form submit to surface expired/invalid link (**Low**)
- **Location:** `src/pages/ResetPasswordPage.tsx:25-54`
- **Steps to reproduce:** Open `/reset-password#error=access_denied&error_code=otp_expired` with no active recovery session.
- **Expected:** Ideally show an immediate notice that the link is expired/invalid with a link back to `/forgot-password`.
- **Actual:** Renders the password form without crashing; after typing a valid matching password and clicking **Update password**, `updateUser` fails and shows `"Could not update password. Your reset link may have expired."` (no crash, no leak, but poorer UX).

### B-3 — Double `my_portal_access()` fetch on initial session load (**Low**)
- **Location:** `src/lib/auth.tsx:69-101`
- **Steps to reproduce:** Load the app with an already-persisted Supabase session.
- **Expected:** Single `my_portal_access()` RPC call on startup.
- **Actual:** Both `init()` (`getSession()`) and `onAuthStateChange` (`INITIAL_SESSION`) can trigger `fetchPortalAccess()`. Harmless for security; minor extra RPC request.

### B-4 — Authenticated portal layout E2E coverage removed in `tests/e2e/stage1.spec.ts` (**Medium**)
- **Location:** `tests/e2e/stage1.spec.ts`
- **Steps to reproduce:** Compare `git diff 937a663..HEAD -- tests/e2e/stage1.spec.ts`.
- **Expected:** Retain or track follow-up Playwright coverage for authenticated desktop sidebar / mobile drawer / employee bottom bar once CI has seeded test accounts.
- **Actual:** The 4 Stage 1 layout tests were replaced by 4 unauthenticated auth-guard/login tests. Unit tests still cover the layouts (`src/layouts/PortalLayout.test.tsx`), but browser E2E layout regression coverage is temporarily absent until seeded CI auth tests are added.

---

## 4. Adversarial QA Tests Added
Added **`src/components/auth/stage3b1.qa.test.tsx`** (21 tests, all passing):
- Open redirect query params (`?next=https://evil.com`, `//evil.com`, `/\evil.com`) are ignored and stay on our site (3 tests).
- Open redirect `location.state.from` targets (`https://evil.com`, `//evil.com`, `/\evil.com`) are rejected by `canAccessPath()` and stay on our site (3 tests).
- `my_portal_access()` failing closed to `/no-workspace-access` on: RPC error object, `null` payload, string payload, non-array `organizations`, invalid `portal_type: 'super_admin'`, and missing required fields (6 tests).
- `signInWithPassword` displaying the exact same `GENERIC_LOGIN_ERROR` on: wrong password, unconfirmed email, rate limit, and network rejection (4 tests).
- Employee-only user visiting `/organization` and `/organization/leads` redirected to `/employee`, never rendering `Organization Admin sidebar` or `Lead Assignment Rules` (2 tests).
- Logout from Employee mobile bottom bar `More` drawer calls `signOut` and navigates to `/login` (1 test).
- `ResetPasswordPage` handles `#error=access_denied&error_code=otp_expired` + `updateUser` failure without crashing (1 test).
- `ForgotPasswordPage` still displays `FORGOT_PASSWORD_MESSAGE` when `resetPasswordForEmail` throws a network error (1 test).

---

## 5. Break-It Proof
1. Temporarily replaced `RequirePortalAccess` in `src/components/auth/RouteGuards.tsx` with `return <>{children}</>;`.
2. Ran: `npx vitest run src/components/auth/stage3b1.qa.test.tsx -t "redirects employee-only user away"`
3. **Result:** Command exited with code `1` — **2 failed / 19 skipped**:
   - `redirects employee-only user away from /organization and never renders Organization Admin layout` — **FAILED** (rendered `Organization Admin navigation` instead of redirecting to `Employee Portal sidebar`).
   - `redirects employee-only user away from /organization/leads and never renders Organization Admin layout` — **FAILED** (rendered `Organization Admin navigation` instead of redirecting to `Employee Portal sidebar`).
4. Reverted `src/components/auth/RouteGuards.tsx` with `git checkout -- src/components/auth/RouteGuards.tsx` and confirmed empty `git diff src/components/auth/RouteGuards.tsx`.

---

## 6. Decision

**Decision: PASS WITH CONDITIONS**

No **Critical** or **High** security or functional defects were found. All core Stage 3B-1 auth flows, secret scans, fail-closed `my_portal_access()` validation, generic error messages, logout paths, password reset rules, Super Admin blocking, and break-it proof passed.

Conditions before moving past Stage 3B / real customer data:
1. **GitHub Actions CI** must pass Playwright E2E checks on this PR (cannot run on macOS 12 locally).
2. Complete manual QA on the online dev project using [stage3b-1-manual.md](file:///Users/fci/dev/clixhora-crm/docs/qa/stage3b-1-manual.md).
3. Track **B-4** (re-introducing authenticated portal layout E2E tests once CI seeds test users) and fix Low findings **B-1**, **B-2**, **B-3** in a small follow-up PR.

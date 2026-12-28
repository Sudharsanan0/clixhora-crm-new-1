# Stage 3B-3 Independent QA / Security Review — Super Admin Login + TOTP MFA

- **Module:** Stage 3B-3 — Super Admin login + TOTP MFA
- **Branch:** `feature/super-admin-mfa`
- **Commit reviewed:** `359a37b` (`feat(super-admin): add hidden login, TOTP MFA flow, aal2 guard, dashboard, and idle timeout`)
- **Date:** 2026-12-28
- **Environment:** macOS 12 (local Supabase unavailable; Playwright runs in GitHub Actions CI only — not executed locally)
- **Reviewer:** Independent QA / Security Reviewer

---

## Step 1 — Build, Lint, Vitest Counts, and Playwright Specs

### Commands run
- `npm install` → `up to date in 2s`
- `npm run build` (`tsc -b && vite build`) → `✓ built in 964ms` (0 errors)
- `npm run lint` (`oxlint`) → `Found 1 warning and 0 errors.` (pre-existing `react(set-state-in-effect)` warning at `src/pages/EmployeesPage.tsx:209:10`)
- `npm run test` (`vitest run`) → baseline **11 test files passed (11), 94 tests passed (94)**, Duration `28.25s`

### Per-file Vitest counts (copied from output)

| Test file | Result | Duration |
|---|---|---|
| `src/pages/stage3b2.test.tsx` | 14 passed | 4882ms |
| `src/components/auth/stage3b1.qa.test.tsx` | 21 passed | 6410ms |
| `src/components/LoginPage.test.tsx` | 16 passed | 3162ms |
| `src/pages/stage3b3.test.tsx` | 9 passed | 2737ms |
| `src/pages/stage3b2.qa.test.tsx` | 12 passed | 2522ms |
| `src/layouts/PortalLayout.test.tsx` | 6 passed | 1409ms |
| `src/pages/LandingPage.test.tsx` | 2 passed | 1661ms |
| `src/pages/stage3b2.recheck.qa.test.tsx` | 5 passed | 1104ms |
| `src/lib/supabase.test.ts` | 3 passed | 111ms |
| `src/components/ConfigurationErrorPage.test.tsx` | 2 passed | 16ms |
| `src/config/navigation.test.ts` | 4 passed | 12ms |
| **Baseline total** | **11 files, 94 passed (94)** | **28.25s** |
| `src/pages/stage3b3.qa.test.tsx` (added by QA) | **8 passed (8)** | **2294ms** |
| **Combined total** | **12 files, 102 passed (102)** | — |

### Playwright E2E specs (`tests/e2e/`)

Playwright was **not** run locally (macOS 12 unsupported; runs in GitHub Actions CI).

1. `tests/e2e/stage1.spec.ts`
   - Redirects unauthenticated `/organization` and `/employee` to `/login`.
   - Renders single `/login` form with no Super Admin link or text, redirects legacy URLs (`/organization/login`, `/employee/login`), toggles password visibility.
   - `/forgot-password` renders the reset request form.
   - `/super-admin` when logged out redirects to `/super-admin/login` with heading `Super Admin Login`.
2. `tests/e2e/seeded-portals.spec.ts`
   - Owner/admin login to Organization layout and logout.
   - Employee login to Employee layout (5-tab bottom bar on 390px) and logout.
   - Employee opening `/organization` is redirected to `/employee`.
   - No-membership user lands on `/no-workspace-access` and logs out.
3. `tests/e2e/stage3b-2-signup-invite.spec.ts`
   - Seeded owner sees `/organization/employees` with member list and `Invite employee` button.
   - Seeded employee is redirected away from `/organization/employees`.
   - `/signup` renders and requires consent checkbox.
4. `tests/e2e/stage3b-3-super-admin.spec.ts` (**Full MFA E2E exists**)
   - `/super-admin` when logged out redirects to `/super-admin/login` and `<meta name="robots" content="noindex">` is present.
   - Seeded org owner at `/super-admin/login` sees generic error (`Email or password is incorrect.`), no table, session cleared so `/super-admin` stays blocked.
   - No link to `/super-admin` on `/`, `/login`, `/signup`, `/forgot-password`, or authenticated `/organization`.
   - Local platform owner (`e2e-platform-owner@clixhora.test`) completes **full TOTP MFA enrolment** (QR via `<img>`, secret read from `data-testid="mfa-secret"`, code via `tests/e2e/utils/totp.ts`), views `Test Realty` & `Test Academy` in the dashboard table, logs out, re-logs in directly to the **verify** screen, verifies a second TOTP code, and returns to `/super-admin`. (Runs on `desktop-chrome` only via `test.skip` on other projects to avoid cross-project factor races.)

---

## Step 2 — Code & Security Verification Checklist

| Requirement | Status | Evidence (`file:line`) |
|---|---|---|
| No link to `/super-admin` anywhere in customer pages; `noindex` meta is present | **OK** | `git grep "/super-admin" -- src/ tests/` shows no `<a href="/super-admin...">` / `<Link to="/super-admin...">` in Landing, UnifiedLogin, Signup, Org, or Employee pages. `noindex` meta injected on mount and cleaned up on unmount at `src/pages/SuperAdminLoginPage.tsx:59-68`. |
| Non-platform user → `signOut` + generic message; UI never reveals Super Admin status | **OK** | `src/pages/SuperAdminLoginPage.tsx:182-186` calls `await signOut()` and displays `GENERIC_LOGIN_ERROR` (`"Email or password is incorrect."`) when `!result.access?.is_platform_user`. |
| Enrolment: old unverified factor unenrolled first; QR code only via `<img src>`; secret shown as text; `challengeAndVerify`; 5-attempt limit | **OK** | Unenroll loop: `src/pages/SuperAdminLoginPage.tsx:123-126`. Enroll call: lines `128-131`. QR via `<img src={qrCode}>`: lines `412-418`. Secret as text inside `<code data-testid="mfa-secret">`: lines `426-431`. `challengeAndVerify`: lines `217-220`. 5-attempt limit (`MFA_MAX_ATTEMPTS = 5`): lines `19`, `200-206`, `238-246`, `252-260`, `268-276`. |
| Verified-factor path: `challenge` + `verify`; `currentLevel` must be `'aal2'` before any Super Admin page renders | **PARTIAL** | `challenge` + `verify`: `src/pages/SuperAdminLoginPage.tsx:222-233`. Post-verify check requires `!aalError && aalData?.currentLevel === 'aal2'`: lines `249-251`. Guard requires `!error && data?.currentLevel === 'aal2'`: `src/components/auth/RouteGuards.tsx:92-97`. **However**, `beginMfaFlow()` at `src/pages/SuperAdminLoginPage.tsx:96-100` ignores `error` from `getAuthenticatorAssuranceLevel()` (see **SA-1** below). |
| Guard covers ALL `/super-admin/*` routes (incl. deep paths) and blocks `aal1`, missing session, and non-platform users | **OK** | `src/App.tsx:212-227` wraps the entire `/super-admin` route tree (index + all `SUPER_ADMIN_NAVIGATION` child routes) in `<RequireSuperAdmin>`. `src/components/auth/RouteGuards.tsx:119-129` redirects missing session, `!isPlatformUser`, and `!aalState.isAal2` to `/super-admin/login`. |
| Dashboard uses only `platform_list_organizations()`; no other table reads; errors are generic | **OK** | `src/pages/SuperAdminDashboardPage.tsx:86` calls only `supabase.rpc('platform_list_organizations')`. Error mapping at lines `62-72` returns `'Access denied'` for `42501` / forbidden messages and `'Unable to load organizations'` otherwise; raw error text is never rendered. |
| Idle timeout 30 min → `signOut`; activity resets timer; no tokens logged or stored by our code | **OK** | `src/layouts/SuperAdminLayout.tsx:8` (`30 * 60 * 1000`), lines `10-18` (activity events), lines `24-69` (timer reset & `signOut()` + redirect with notice). Applies **only** inside `SuperAdminLayout` — not `OrganizationLayout` or `EmployeeLayout`. `git grep` shows no `console.log`/`console.error` or token storage in `src/` (only theme preference and org-provision lock in `localStorage`). |
| No `dangerouslySetInnerHTML`; no secrets (`service_role` / `sb_secret` / `eyJ`) | **OK** | `git grep -n -E "service_role\|sb_secret\|eyJ\|dangerouslySetInnerHTML" -- src/ index.html public/` returned **0 matches**. `dist/` bundle scan returned only `@supabase/supabase-js`'s built-in prefix check `e.startsWith('sb_secret_')` (no actual secret or JWT). |

---

## Additional Required Reviews

### 1. Line-by-line diff review: `git diff main -- src/components/LoginPage.test.tsx tests/e2e/stage1.spec.ts`
- `src/components/LoginPage.test.tsx:284-291`: Only replaced the test title and assertion from `"blocks /super-admin behind a Coming in 3B-3 page"` / `getByText(/coming in 3b-3/i)` to `"redirects logged-out /super-admin to /super-admin/login"` / `getByRole('heading', { name: 'Super Admin Login' })`. **No other assertions removed or weakened.**
- `tests/e2e/stage1.spec.ts:58-62`: Only replaced the test title and assertion from `"/super-admin is blocked behind the Coming in 3B-3 page"` / `getByText(/coming in 3b-3/i)` to `"/super-admin when logged out redirects to /super-admin/login"` / `toHaveURL('/super-admin/login')` + `getByRole('heading', { name: 'Super Admin Login' })`. `expectNoHorizontalOverflow(page)` is preserved. **No other assertions removed or weakened.**

### 2. Idle timeout scope (Organization & Employee portals NOT affected)
- `src/layouts/OrganizationLayout.tsx` and `src/layouts/EmployeeLayout.tsx` render `<PortalLayout>` directly with no idle timeout.
- Verified with fake timers in `src/pages/stage3b3.qa.test.tsx`: neither Organization nor Employee portal calls `signOut()` after 60 minutes (2× the 30-minute Super Admin timeout) of inactivity.

### 3. `scripts/seed-e2e-users.ts` local-only safety check
- `LOCAL_SUPABASE_URL` is hardcoded to `'http://127.0.0.1:54321'` (`scripts/seed-e2e-users.ts:16`).
- `assertLocalUrl()` (`scripts/seed-e2e-users.ts:59-65`) throws unless the URL is strictly equal (`===`) to `'http://127.0.0.1:54321'`.
- Both `process.env.SUPABASE_URL` (if set) and `API_URL` from `npx supabase status -o env` are validated via `assertLocalUrl()` (`scripts/seed-e2e-users.ts:97-104`).
- `e2e-platform-owner@clixhora.test` (`platformRole: 'owner'`) is therefore created exclusively in the local Supabase stack.

---

## Step 3 — Adversarial QA Tests Added (`src/pages/stage3b3.qa.test.tsx`)

All **8 tests passed (8/8)** in `2294ms`:
1. Blocks an `aal1` session with `is_platform_user=true` from `/super-admin`, `/super-admin/organizations`, `/super-admin/system/data-requests`, and `/super-admin/settings`.
2. Fails closed when `getAuthenticatorAssuranceLevel` returns an error (`data: null`) or rejects/throws.
3. Blocks a 6th MFA code attempt after 5 invalid attempts and resets to credentials (code input and verify button removed; `verify` called exactly 5 times).
4. Does not inject HTML for a malicious `friendlyName` (`<img src=x onerror=...>`) or malicious QR value (`"><script>...</script><img src=x ...>`) or malicious secret (`<script>...</script>`).
5. Fails closed when `my_portal_access` returns an error on `/super-admin/organizations`.
6. Renders `"Access denied"` and no table/data when `platform_list_organizations` returns `42501` (even when `data` contains rows).
7. Resets the Super Admin idle timer on activity (`keydown` at 25 min) and signs out after 30 minutes of inactivity.
8. Does NOT sign out Organization or Employee portals after 60 minutes of inactivity.

### Break-it proof
Temporarily modified `src/components/auth/RouteGuards.tsx:97` to set `isAal2: true` (ignoring `aal2`).
- Result of `npx vitest run src/pages/stage3b3.qa.test.tsx`:
  - `Test Files 1 failed (1)`
  - `Tests 2 failed | 6 passed (8)`
  - Failed tests:
    - `blocks an aal1 session with is_platform_user=true from dashboard and deep /super-admin/* paths`
    - `fails closed when getAuthenticatorAssuranceLevel returns an error or rejects`
- Reverted `src/components/auth/RouteGuards.tsx` via `edit_file` and verified `git diff src/components/auth/RouteGuards.tsx` is **EMPTY** (0 lines).

---

## Findings / Bugs

| ID | Severity | Location | Description | Steps to Reproduce | Expected vs Actual |
|---|---|---|---|---|---|
| **SA-1** | **Medium** | `src/pages/SuperAdminLoginPage.tsx:96-100` | `beginMfaFlow()` ignores the `error` returned by `supabase.auth.mfa.getAuthenticatorAssuranceLevel()`. | Mock `getAuthenticatorAssuranceLevel()` to return `{ data: { currentLevel: 'aal2', nextLevel: 'aal2' }, error: { message: 'AAL lookup failed' } }` for a platform user visiting `/super-admin/organizations`. | **Expected:** Treated as `aal1` (fail closed), stays on `/super-admin/login` showing the MFA verification screen. **Actual:** `RequireSuperAdmin` fails closed and redirects to `/super-admin/login`, but `beginMfaFlow()` ignores `error`, sees `aalData?.currentLevel === 'aal2'`, and redirects back to `/super-admin`, causing an **infinite redirect loop** (blank screen). No protected UI/data is exposed. |
| **SA-2** | **Low (pre-existing)** | `src/pages/EmployeesPage.tsx:209:10` | Pre-existing Oxlint warning `react(set-state-in-effect)`. | Run `npm run lint`. | 1 warning, 0 errors. Unrelated to Stage 3B-3. |

---

## Decision

**PASS WITH CONDITIONS**

- No Critical or High bugs found. All route guards, fail-closed checks in `RouteGuards.tsx`, non-platform rejection, 5-attempt limit, QR `<img>` rendering, XSS safety, `42501` handling, idle timeout scoping, and `seed-e2e-users.ts` local-only checks pass.
- **Conditions:**
  1. Fix **SA-1** (`const { data: aalData, error: aalError } = await supabase.auth.mfa.getAuthenticatorAssuranceLevel(); if (!aalError && aalData?.currentLevel === 'aal2') ...`) so an AAL error with stale `aal2` data never triggers a redirect loop.
  2. Confirm GitHub Actions CI Playwright suite (including `tests/e2e/stage3b-3-super-admin.spec.ts`) is green on the PR.
  3. Complete manual QA sign-off with the senior reviewer per `docs/qa/stage3b-3-manual.md`.

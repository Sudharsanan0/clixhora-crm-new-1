# Stage 3B-2 Independent QA & Security Report

- **Module:** Stage 3B-2 — Signup, Auth Callback, Accept Invite, Employees Page (+ Stage 3B-1 QA Fixes)
- **Branch / Commit Reviewed:** `feature/auth-frontend-signup-invite` at `b656974` (based on `main` `fbc6059`)
- **Date:** 2026-12-28
- **Reviewer Role:** Independent QA / Security Reviewer (did not edit developer code or developer tests)
- **Environment:** macOS 12 (MacBook Air 2017) — no Docker, no local Supabase, Playwright browsers unsupported locally (Playwright runs in GitHub Actions CI)
- **Online project touched:** No

---

## 1. Build, Lint & Test Counts

### Baseline (before adding QA tests)
| Check | Result | Details |
|---|---|---|
| `npm install` | **PASS** | `up to date in 2s` |
| `npm run build` | **PASS** | `tsc -b && vite build` — 2334 modules transformed, built in 991ms |
| `npm run lint` | **PASS** | `oxlint` — **3 warnings, 0 errors** across 96 files (120ms) |
| `npm run test` | **PASS** | **8 test files, 68/68 tests passed** (21.69s) |

#### Per-file Vitest counts (baseline)
- `src/components/LoginPage.test.tsx`: **16 passed / 0 failed**
- `src/components/auth/stage3b1.qa.test.tsx`: **21 passed / 0 failed**
- `src/pages/stage3b2.test.tsx`: **14 passed / 0 failed**
- `src/pages/LandingPage.test.tsx`: **2 passed / 0 failed**
- `src/layouts/PortalLayout.test.tsx`: **6 passed / 0 failed**
- `src/lib/supabase.test.ts`: **3 passed / 0 failed**
- `src/components/ConfigurationErrorPage.test.tsx`: **2 passed / 0 failed**
- `src/config/navigation.test.ts`: **4 passed / 0 failed**

#### Lint warnings (3 warnings, 0 errors)
| # | File:Line | Rule | Matters? |
|---|---|---|---|
| 1 | `src/pages/EmployeesPage.tsx:43:17` | `react(only-export-components)` | **No (DX only).** `derivePortalTypeFromRole` is exported alongside `EmployeesPage`, which slightly reduces Vite Fast Refresh granularity. No runtime or security impact. |
| 2 | `src/pages/EmployeesPage.tsx:210:10` | `react(set-state-in-effect)` | **Minor (perf only).** Calling `void loadData()` inside `useEffect` triggers synchronous `setLoading(true)` and causes React Compiler to skip optimizing this component. No security or correctness defect. |
| 3 | `src/pages/AuthCallbackPage.tsx:117:7` | `react(set-state-in-effect)` | **Minor (perf only).** Calling `setErrorMessage(...)` synchronously inside `useEffect` when `!session` triggers an extra render. Safe; could be derived during render in a follow-up cleanup. |

### After Adding Adversarial QA Tests (`src/pages/stage3b2.qa.test.tsx`)
| Check | Result | Details |
|---|---|---|
| `npx vitest run src/pages/stage3b2.qa.test.tsx` | **PASS** | **9 passed / 0 failed** (3.10s) |
| Combined total (8 baseline + 1 QA file) | **PASS** | **9 test files, 77/77 tests passed** |

### New Playwright Specs (not executed locally; run in CI)
In `tests/e2e/stage3b-2-signup-invite.spec.ts` (`Stage 3B-2: Signup and Employees (local Supabase E2E)`):
1. `seeded owner sees /organization/employees with member list and Invite button` — logs in as seeded owner (`e2e-owner@clixhora.test`), asserts URL `/organization`, navigates to `/organization/employees`, asserts heading `Employees`, `Invite employee` button, and member `<table>` are visible.
2. `seeded employee is redirected away from /organization/employees` — logs in as seeded employee (`e2e-employee@clixhora.test`), asserts URL `/employee`, visits `/organization/employees`, asserts redirect back to `/employee` and `Invite employee` button count is `0`.
3. `/signup renders and requires consent checkbox` — visits `/signup`, fills all fields except consent checkbox, submits `Start free trial`, asserts `role="alert"` contains `/agree to the terms/i`.

---

## 2. Verification Table

| Requirement | Status | Evidence (`file:line`) |
|---|---|---|
| **Signup:** same message for every email; consent required; password rules; `emailRedirectTo` built only from `window.location.origin`; no secrets | **OK** | `src/pages/SignupPage.tsx:54-92,135`. `SIGNUP_CHECK_EMAIL_MESSAGE` is shown in `finally` regardless of `signUp` result or thrown error. Consent check at `lines 66-69`. Password min 8 chars + confirm match at `lines 54-61`. `emailRedirectTo: `${window.location.origin}/auth/callback`` at `line 83` (no user-controlled host). |
| **Callback:** `create_organization_with_owner` called at most once (refresh, double click, two tabs, retry after error); existing member never triggers it; `pending_org_name` cleared; expired/invalid links safe | **OK** | `src/pages/AuthCallbackPage.tsx:12-92,100-170`. Guarded by `handledRef` (`line 122`), module-level `inFlightOrgCreation` `Map` (`lines 12,22-25,86-91`), and `localStorage` lock `yajamaan-org-provision:${userId}` (`lines 14-16,28-39,69-73`). Lock is cleared on error (`lines 53-57,76-80`) so retry works. Existing member path (`existingOrgs.length > 0`, `lines 135-146`) clears `pending_org_name` and navigates without creating. Creation path clears `pending_org_name` (`line 64`). Expired/invalid URLs parsed safely via `parseAuthUrlError` (`lines 100-103`) and missing session (`lines 116-120`). |
| **Accept invite:** new-user password step; existing users skip it; `activate_my_invitation` called only after valid session; expired links handled; no way to activate for another org | **OK** | `src/pages/AcceptInvitePage.tsx:31-45,82-111,118-137,162,185-208`. `isNewInvitedUser` handles `type=invite`, `magiclink`/`email`, `password_set`, and `invited_at`. Existing users auto-activate in `useEffect` (`lines 118-123`). Both auto-activate and password form require valid `session` and `!urlError`. `supabase.rpc('activate_my_invitation')` takes zero arguments (`line 82`), so client cannot pass an `organization_id`. Errors show generic `ACTIVATE_INVITE_ERROR_MESSAGE`. |
| **Employees page:** only admin/owner can reach it (guard + UI); `'owner'` role never offered; `portalType` derived exactly as `handler.ts`; request body matches `handler.ts` | **OK** | Route guard wraps `/organization` (incl. `employees`) in `<RequirePortalAccess requiredPortal="admin">` (`src/App.tsx:203-211`). UI filters `currentOrg` by `portal_type === 'admin'` (`src/pages/EmployeesPage.tsx:108-111`). `invitableRoles` excludes `'owner'` (`lines 125-128`) and `handleInviteSubmit` blocks `selectedRoleKey === 'owner'` (`lines 236-239`). `derivePortalTypeFromRole` (`lines 43-45`) matches `roleMatchesPortal` (`supabase/functions/invite-employee/handler.ts:154-159`). Request body `{ organizationId, email, roleKey, portalType }` (`lines 249-256`) matches `handler.ts:212-218`. |
| **Employees page:** 429/500 show wait message; server's message shown ONLY for 201/409; no raw error text ever shown | **PARTIAL** | `src/pages/EmployeesPage.tsx:60-100`. 429 and 500 return `WAIT_RETRY_MESSAGE`, and 201 shows `payload.message` (`lines 264-268`). **Medium bug (B-5):** `parseInvokeError` returns `serverMessage` for *any* non-429/non-500 status (e.g. 400/403/502/503) instead of restricting server messages strictly to status `409`. |
| **B-1 fixed** (`canAccessPath` boundary check) | **PARTIAL** | `src/lib/auth-context.ts:41-43,56-65`. `/organizationX` and `/ORGANIZATION` are now rejected (`false`). **Low bug (B-6):** `matchesPathBoundary('/organization/../employee', '/organization')` still returns `true` because `..` segments are not normalized before prefix matching. |
| **B-2 fixed** (`ResetPasswordPage` detects expired/invalid link on mount) | **OK** | `src/pages/ResetPasswordPage.tsx:23-26,32-34,142-158` uses `parseAuthUrlError` to display `INVALID_RESET_LINK_MESSAGE` on mount with links to `/forgot-password` and `/login`. |
| **B-3 fixed** (double `my_portal_access()` fetch on initial session load) | **OK** | `src/lib/auth.tsx:46-47,114-125` skips `INITIAL_SESSION`, `TOKEN_REFRESHED`, `USER_UPDATED`, and duplicate `SIGNED_IN` for the same user ID via `initCompletedRef` and `fetchedForUserIdRef`. |
| **No `dangerouslySetInnerHTML` or raw HTML with user data** | **OK** | `git grep -n -i "dangerouslySetInnerHTML\|innerHTML\|outerHTML\|document\.write\|insertAdjacentHTML\|eval(" src/` returned zero matches. Malicious `<script>` / `<img>` strings render safely as text (verified in QA test). |
| **No secrets in `src/` or `dist/`** | **OK** | Zero matches for `service_role`, `sb_secret`, or `eyJ` in `src/`. `grep` on `dist/` matched only Supabase JS's built-in `sb_secret_` prefix checker string (no secret value). |
| **No Super Admin links on customer pages; dev-only UI gated** | **OK** | `git grep -n "super-admin" src/` shows only route definitions in `src/App.tsx`, `src/config/navigation.ts`, `src/pages/SuperAdminLoginPage.tsx`, and test files. `src/components/LoginPage.tsx:194` gates dev-only preview UI behind `import.meta.env.DEV`. |

---

## 3. Bugs & Findings

### B-5 — `parseInvokeError` shows server error messages for any status other than 429/500 (**Medium**)
- **Location:** `src/pages/EmployeesPage.tsx:60-100`
- **Steps to reproduce:** Mock `supabase.functions.invoke('invite-employee')` returning HTTP `403` (or `502`/`503`) with JSON body `{ error: 'RAW_SERVER_DETAIL_FOR_403' }` and submit the invite dialog.
- **Expected:** Server message should be displayed **only** for HTTP `201` (success) and `409` (already a member). HTTP `429`/`500` should show `WAIT_RETRY_MESSAGE`. All other error statuses should show the generic `'Unable to process invitation'` fallback without leaking arbitrary server error text.
- **Actual:** `parseInvokeError` displays `RAW_SERVER_DETAIL_FOR_403` directly in the UI alert. While `handler.ts` currently returns `MSG_UNABLE` for 400/401/403/405, gateway/proxy errors (502/503) or future backend messages could leak raw error strings.

### B-6 — `canAccessPath()` does not normalize `..` path traversal segments (**Low**)
- **Location:** `src/lib/auth-context.ts:41-43,56-65`
- **Steps to reproduce:** Call `canAccessPath(adminAccess, '/organization/../employee')`.
- **Expected:** Path should be normalized before checking the prefix boundary (or reject `..` segments), returning `false` for an admin-only user.
- **Actual:** `pathname.startsWith('/organization/')` matches `/organization/../employee` and returns `true`. (Client-side UX guard only; RLS enforces actual data access.)

### B-7 — Stale `localStorage` `'creating'` lock on crashed tab (**Low**)
- **Location:** `src/pages/AuthCallbackPage.tsx:33-36`
- **Steps to reproduce:** Tab 1 sets `yajamaan-org-provision:<userId> = 'creating'` in `localStorage`, then crashes or is forcefully closed before clearing or marking `'done'`. User opens `/auth/callback` in Tab 2.
- **Expected:** A timestamped lock or safe "still setting up, please wait and refresh" message with recovery path.
- **Actual:** Tab 2 sees `'creating'`, returns `'in_progress'`, calls `refreshPortalAccess()`, finds 0 orgs, and immediately redirects to `/no-workspace-access`. (No duplicate org is created; DB advisory lock still protects.)

---

## 4. Adversarial QA Tests Added
Added **`src/pages/stage3b2.qa.test.tsx`** (9 tests, all passing):
1. `calls create_organization_with_owner exactly once when 3 callback instances run in parallel`
2. `shows a safe message when create errors, and retry creates only once`
3. `renders malicious org name and full name (<script>, very long, emoji) as plain text with no crash`
4. `redirects an employee navigating to /organization/employees and never renders the page`
5. `cannot submit roleKey "owner" even if the DOM <select> option value is tampered with`
6. `shows generic error message and never shows a portal when activate_my_invitation errors`
7. `rejects /organizationX and /ORGANIZATION` (B-1)
8. `documents /organization/../employee behavior in canAccessPath` (B-6)
9. `documents that parseInvokeError currently surfaces non-429/500 server messages` (B-5)

---

## 5. Break-It Proof
1. Temporarily bypassed `inFlightOrgCreation` lookup and the `localStorage` lock in `src/pages/AuthCallbackPage.tsx`.
2. Ran: `npx vitest run src/pages/stage3b2.qa.test.tsx -t "3 callback instances run in parallel"`
3. **Result:** Command exited with code `1` — **1 failed / 8 skipped**:
   - `AssertionError: expected [ [ …(2) ], [ …(2) ], [ …(2) ] ] to have a length of 1 but got 3`
4. Reverted `src/pages/AuthCallbackPage.tsx` via `git checkout -- src/pages/AuthCallbackPage.tsx` and verified empty `git diff src/pages/AuthCallbackPage.tsx`.

---

## 6. Decision

**Decision: PASS WITH CONDITIONS**

No **Critical** or **High** security or functional defects were found. Signup enumeration safety, callback once-only provisioning (proven by break-it test), invite-acceptance session gating and zero-arg RPC isolation, role/portalType alignment with `handler.ts`, DOM tampering prevention, XSS safety, secret hygiene, and B-2/B-3 fixes all passed.

Conditions to track before production / Stage 3 exit:
1. **GitHub Actions CI** must pass Playwright E2E checks (`tests/e2e/stage3b-2-signup-invite.spec.ts` and existing specs) on this PR.
2. Complete manual QA on the online dev project using [stage3b-2-manual.md](file:///Users/fci/dev/clixhora-crm/docs/qa/stage3b-2-manual.md).
3. Fix **B-5** (restrict `parseInvokeError` server messages strictly to status `409`; show generic fallback for all other non-429/500 errors) and track Low findings **B-6** and **B-7** in a follow-up PR.

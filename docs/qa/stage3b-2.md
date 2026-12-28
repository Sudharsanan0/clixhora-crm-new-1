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

---

## 7. Re-check (B-5, B-6, B-7)

- **Commit Re-checked:** `9b3b36e` (`fix: QA 3B-2 findings B-5, B-6, B-7`) on `feature/auth-frontend-signup-invite`
- **Date:** 2026-12-28
- **Environment:** macOS 12 (MacBook Air 2017) — Playwright runs in GitHub Actions CI

### Build, Lint & Test Counts
| Check | Result | Details |
|---|---|---|
| `npm run build` | **PASS** | `tsc -b && vite build` — 2335 modules transformed, built in 1.10s |
| `npm run lint` | **PASS** | `oxlint` — **1 warning, 0 errors** across 99 files (down from 3 warnings; only `src/pages/EmployeesPage.tsx:209:10` `react(set-state-in-effect)` remains) |
| `npm run test` | **PASS** | **10 test files, 85/85 tests passed** (26.23s) |

#### Per-file Vitest counts
- `src/pages/stage3b2.recheck.qa.test.tsx`: **5 passed / 0 failed** (new)
- `src/pages/stage3b2.qa.test.tsx`: **12 passed / 0 failed**
- `src/components/auth/stage3b1.qa.test.tsx`: **21 passed / 0 failed**
- `src/pages/stage3b2.test.tsx`: **14 passed / 0 failed**
- `src/components/LoginPage.test.tsx`: **16 passed / 0 failed**
- `src/pages/LandingPage.test.tsx`: **2 passed / 0 failed**
- `src/layouts/PortalLayout.test.tsx`: **6 passed / 0 failed**
- `src/lib/supabase.test.ts`: **3 passed / 0 failed**
- `src/components/ConfigurationErrorPage.test.tsx`: **2 passed / 0 failed**
- `src/config/navigation.test.ts`: **4 passed / 0 failed**

### Fix Verification Table
| Finding | Severity | Status | Verification Evidence |
|---|---|---|---|
| **B-5** | Medium | **FIXED** | `src/pages/EmployeesPage.tsx` `parseInvokeError` returns `serverMessage` only for `status === 201 || status === 409`; returns `WAIT_RETRY_MESSAGE` for `429`/`500`; returns `'Unable to process invitation'` for all other statuses (`400`, `401`, `403`, `502`, `503`) and network/unknown errors. Verified in `src/pages/stage3b2.recheck.qa.test.tsx`. |
| **B-6** | Low | **FIXED** | `src/lib/auth-context.ts` `canAccessPath` runs `hasUnsafePathTraversal(pathname)` before `matchesPathBoundary`, returning `false` for `..` segments, `\`, and case-insensitive `%2e%2e`, `%2f`, `%5c`. Valid paths including `/organization/a..b` remain allowed. |
| **B-7** | Low | **FIXED** | `src/pages/AuthCallbackPage.tsx` stores locks as JSON `{ state: 'creating' | 'done', at: <timestamp> }`. Locks older than 60s, malformed JSON, and legacy un-timestamped `'creating'` values are treated as stale and proceed. Fresh `'creating'` locks show `"Still setting up your workspace… please wait"`, poll `refreshPortalAccess()` up to 5 times spaced 2s apart, and never redirect to `/no-workspace-access`. JSON `'done'` locks skip `create_organization_with_owner`. |

### Diff Audit of `src/pages/stage3b2.qa.test.tsx` (`02621d7..9b3b36e`)
- Only the B-5 and B-6 "documents" tests were updated to assert the new behaviour (with `// Changed per QA B-5` and `// Changed per QA B-6`), plus new B-5 and B-7 tests were added.
- **No removed, skipped, or weakened assertions.**

### Adversarial Tests Added (`src/pages/stage3b2.recheck.qa.test.tsx`)
1. `B-5 adversarial`: blocks raw server text for `400`, `401`, `403`, `502`, `503`, `429`, `500`, and network errors; allows server message for `409`; falls back to generic message for blank `409` body.
2. `B-6 adversarial`: rejects 14 traversal, backslash, and mixed-case encoded variants for both admin and employee access; keeps legitimate paths (including `/organization/a..b`) allowed.
3. `B-7 adversarial`: treats malformed JSON and legacy un-timestamped `'creating'` locks as stale and creates once.
4. `B-7 adversarial`: exhausts all 5 polls (7 total `my_portal_access` calls including AuthProvider init and initial callback check) under a fresh lock without redirecting to `/no-workspace-access` and without calling `create_organization_with_owner`.
5. `B-7 adversarial`: does not call `create_organization_with_owner` when a JSON `'done'` lock exists.

### Break-It Proof
1. Temporarily bypassed `hasUnsafePathTraversal(pathname)` in `src/lib/auth-context.ts` (`if (false && hasUnsafePathTraversal(pathname))`).
2. Ran: `npx vitest run src/pages/stage3b2.recheck.qa.test.tsx -t "B-6 adversarial"`
3. **Result:** Command exited with code `1` — **1 failed / 4 skipped**:
   - `AssertionError: admin should reject /organization/..: expected true to be false`
4. Reverted via `git checkout -- src/lib/auth-context.ts` and verified empty `git diff src/lib/auth-context.ts`.

### Re-check Decision

**Decision: PASS**

All three findings (**B-5**, **B-6**, **B-7**) are fixed and verified by independent adversarial tests, break-it proof, clean diff audit, build, lint (0 errors, 1 non-blocking warning), and 85/85 passing Vitest tests. Remaining external check before merge: GitHub Actions CI Playwright run and manual online dev verification.


---

## 7. Re-check (B-5, B-6, B-7)

- **Commit re-checked:** `9b3b36e` (`fix: QA 3B-2 findings B-5, B-6, B-7`) on `feature/auth-frontend-signup-invite`
- **Date:** 2026-12-28
- **Environment:** macOS 12 (local only; Playwright runs in GitHub Actions CI)

### Build, Lint & Test Counts

| Check | Result | Details |
|---|---|---|
| `npm run build` | **PASS** | `tsc -b && vite build` — 2335 modules transformed, built in 963ms |
| `npm run lint` | **PASS** | `oxlint` — **1 warning, 0 errors** across 98 files (143ms). Previous `only-export-components` warning in `EmployeesPage.tsx` (moved to `src/lib/roles.ts`) and `set-state-in-effect` warning in `AuthCallbackPage.tsx` are both resolved. |
| `npm run test` (baseline) | **PASS** | **9 test files, 80/80 tests passed** (23.47s) |
| `npx vitest run src/pages/stage3b2.recheck.qa.test.tsx` | **PASS** | **19/19 tests passed** (5.77s) |
| Combined total (9 baseline + 1 re-check QA file) | **PASS** | **10 test files, 99/99 tests passed** |

#### Per-file Vitest counts
- `src/pages/stage3b2.test.tsx`: **14 passed / 0 failed**
- `src/components/auth/stage3b1.qa.test.tsx`: **21 passed / 0 failed**
- `src/components/LoginPage.test.tsx`: **16 passed / 0 failed**
- `src/pages/stage3b2.qa.test.tsx`: **12 passed / 0 failed**
- `src/pages/LandingPage.test.tsx`: **2 passed / 0 failed**
- `src/layouts/PortalLayout.test.tsx`: **6 passed / 0 failed**
- `src/lib/supabase.test.ts`: **3 passed / 0 failed**
- `src/components/ConfigurationErrorPage.test.tsx`: **2 passed / 0 failed**
- `src/config/navigation.test.ts`: **4 passed / 0 failed**
- `src/pages/stage3b2.recheck.qa.test.tsx` (new QA re-check): **19 passed / 0 failed**

### Fix Verification Table

| Finding | Status | Evidence (`file:line`) | Notes |
|---|---|---|---|
| **B-5** (`parseInvokeError` leaked server messages on non-429/500 statuses) | **FIXED** | `src/pages/EmployeesPage.tsx:89-99,274-277` | `429`/`500` return `WAIT_RETRY_MESSAGE`; `serverMessage` is returned strictly for `status === 201 \|\| status === 409`; all other statuses (`400`, `403`, `502`, `503`, `422`, `null`) and the `catch` block (network/unknown errors) return `UNABLE_TO_PROCESS_MESSAGE`. |
| **B-6** (`canAccessPath` did not guard `..` traversal or encoded variants) | **FIXED** | `src/lib/auth-context.ts:45-54,67-71` | `hasUnsafePathTraversal` rejects backslashes (`\`), `%2e%2e`, `%2f`, `%5c` (case-insensitive), and `..` path segments before `matchesPathBoundary`. `/organization` and `/organization/leads` still return `true` for admins. |
| **B-7** (stale `localStorage` `'creating'` lock redirected immediately to `/no-workspace-access`) | **FIXED** | `src/pages/AuthCallbackPage.tsx:14-64,80-94,211-226` | Lock records store `{ state, at }`. `ORG_LOCK_STALE_MS = 60_000`. Stale locks (> 60 s) and corrupt/non-finite JSON return `null` from `readOrgLock` and proceed safely to provision. Fresh locks (≤ 60 s) display `'Still setting up your workspace… please wait'`, poll `refreshPortalAccess()` up to 5 times at 2 s intervals, and stay on the waiting message without redirecting to `/no-workspace-access`. |

### New Findings

- **None (0 Critical, 0 High, 0 Medium).**
- **Informational (Low / DX only):**
  - `src/pages/EmployeesPage.tsx:209:10` still has 1 `oxlint` warning (`react(set-state-in-effect)`). Non-blocking performance/DX warning.
  - `hasUnsafePathTraversal` in `src/lib/auth-context.ts:45-54` checks single-encoded traversal (`%2e%2e`, `%2f`, `%5c`) and raw `..`/`\`, not double-encoded forms (e.g. `%252e%252e`). React Router does not double-decode URLs and RLS enforces real authorization, so no action required.

### Break-It Proof (B-5)
1. Temporarily reverted the B-5 allowlist guard in `src/pages/EmployeesPage.tsx:93-96` so any truthy `serverMessage` was returned regardless of status code.
2. Ran: `npx vitest run src/pages/stage3b2.recheck.qa.test.tsx -t "B-5:"`
3. **Result:** Command exited with code `1` — **5 failed / 4 passed / 10 skipped**:
   - `400 error body` — received `INJECTED_400_DETAIL` instead of `Unable to process invitation`
   - `403 error body` — received `INJECTED_403_DETAIL` instead of `Unable to process invitation`
   - `502 error body` — received `INJECTED_502_GATEWAY` instead of `Unable to process invitation`
   - `503 error body` — received `INJECTED_503_UNAVAILABLE` instead of `Unable to process invitation`
   - `JSON body with injected message field` — received `INJECTED_JSON_MESSAGE_FIELD` instead of `Unable to process invitation`
   - (`network error`, `409`, `429`, `500` stayed passing as expected.)
4. Reverted `src/pages/EmployeesPage.tsx` and verified `git diff src/pages/EmployeesPage.tsx` produced empty output.

### Decision

**Decision: PASS**

All three findings (**B-5**, **B-6**, **B-7**) are **FIXED** and verified by targeted adversarial tests (`src/pages/stage3b2.recheck.qa.test.tsx`, 19/19 passing) plus the B-5 break-it proof. Build, lint (0 errors, 1 DX warning), and all 99/99 Vitest unit/QA tests pass. (Playwright E2E tests remain to be verified in GitHub Actions CI, and manual Supabase checks per [stage3b-2-manual.md](file:///Users/fci/dev/clixhora-crm/docs/qa/stage3b-2-manual.md) still apply before production.)

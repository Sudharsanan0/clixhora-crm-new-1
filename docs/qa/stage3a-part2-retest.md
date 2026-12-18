# QA & Security Re-Test Report — Stage 3A Part 2 (M3.2 Auth Backend)

- **Branch / Commit tested:** `feature/auth-backend` @ `e038637d503031882754d46f010290dcb1a05eae` (includes fix commit `5dd2aab`)
- **Date:** 2026-12-18
- **Environment:** Windows, Docker Desktop + WSL 2, local Supabase CLI `3.6.0`, Postgres `17.12.0.002`, GoTrue `v2.199.0`, Edge Runtime `v1.81.0`, Mailpit `v1.31.3`, Node `v22.24.0`. Deno is not installed on host `PATH`, so Edge Function Deno tests ran via Docker (`denoland/deno:alpine`) using `--no-lock`.

---

## 1. Test Counts Per File

### Frontend / Build / Lint / Unit / E2E
| Suite / Command | Files | Passed | Failed | Result |
|---|---:|---:|---:|---|
| `npm run build` (`tsc -b && vite build`) | — | — | — | **PASS** (2243 modules, 17.41s) |
| `npm run lint` (`oxlint`) | 34 | — | 0 | **PASS** (0 warnings, 0 errors) |
| `npm run test` (`vitest run`) | 4 | 13 | 0 | **PASS** (`supabase.test.ts`: 3, `PortalLayout.test.tsx`: 3, `LoginPage.test.tsx`: 3, `navigation.test.ts`: 4) |
| `npx playwright test` (`stage1.spec.ts`) | 1 | 9 | 0 | **PASS** (`desktop-chrome`: 3/3, `mobile-chrome`: 3/3, `mobile-safari`: 3/3) |

### Database (`npx supabase test db` — pgTAP)
| File | Stage / Owner | Run | Passed | Failed | Result |
|---|---|---:|---:|---:|---|
| `supabase/tests/00_rls_enabled.sql` | Stage 2 | 2 | 2 | 0 | **PASS** |
| `supabase/tests/01_privileges.sql` | Stage 2 | 4 | 4 | 0 | **PASS** |
| `supabase/tests/02_constraints.sql` | Stage 2 | 11 | 11 | 0 | **PASS** |
| `supabase/tests/03_seed.sql` | Stage 2 | 6 | 6 | 0 | **PASS** |
| `supabase/tests/10_rls_privileges_and_roles.sql` | Part 1 (Dev) | 26 | 26 | 0 | **PASS** |
| `supabase/tests/10_rls_tenant_isolation.sql` | Part 1 (Dev) | 37 | 37 | 0 | **PASS** |
| `supabase/tests/qa_m3_1_adversarial.sql` | Part 1 (QA) | 79 | 79 | 0 | **PASS** |
| `supabase/tests/qa_m3_1_persona_matrix.sql` | Part 1 (QA) | 66 | 66 | 0 | **PASS** |
| `supabase/tests/11_auth_backend.sql` | Part 2 (Dev) | 34 | 34 | 0 | **PASS** |
| `supabase/tests/qa_m3_2_auth_backend.sql` | Part 2 (QA) | 27 | 27 | 0 | **PASS** |
| `supabase/tests/qa_m3_2b_retest.sql` | Part 2 Re-test (QA) | 19 | 19 | 0 | **PASS** |
| **pgTAP Total** | **11 files** | **311** | **311** | **0** | **PASS** |

### Edge Function Deno Tests (`deno test --no-lock --allow-env supabase/functions/`)
| File | Owner | Run | Passed | Failed | Result |
|---|---|---:|---:|---:|---|
| `supabase/functions/invite-employee/handler_test.ts` | Part 2 (Dev) | 11 | 11 | 0 | **PASS** |
| `supabase/functions/invite-employee/qa_invite_employee.test.ts` | Part 2 (QA) | 5 | 5 | 0 | **PASS** |
| `supabase/functions/invite-employee/qa_invite_employee_retest.test.ts` | Part 2 Re-test (QA) | 4 | 4 | 0 | **PASS** |
| **Deno Total** | **3 files** | **20** | **20** | **0** | **PASS** |

---

## 2. Previous Findings Verification

| ID | Finding Summary | Status | Evidence |
|---|---|---|---|
| **H1** | Fixed messages; no GoTrue/Postgres error leak; `find_auth_user_id_by_email` (`SECURITY DEFINER`, `search_path = ''`, `service_role` only); existing user skips `inviteUserByEmail`, creates invited membership, sends sign-in link; existing member returns `"already belongs"` | **PARTIAL** | Fixed messages & non-leaking responses verified in `supabase/functions/invite-employee/handler.ts:11-13,149-313` and `qa_invite_employee_retest.test.ts`. `find_auth_user_id_by_email` verified in `supabase/migrations/20261217090000_auth_backend_hardening.sql:62-78` (revoked from `public, anon, authenticated`, granted only to `service_role`, tested in `qa_m3_2b_retest.sql`). **However**, `handler.ts:289-294` calls `adminClient.auth.admin.generateLink({ type: "magiclink", ... })` and discards the returned `action_link` — live verification against local GoTrue + Mailpit (`POST /auth/v1/admin/generate_link`) confirmed `status: 200`, `hasActionLink: true`, **`mailBefore: 0, mailAfter: 0`** (no sign-in email is actually sent to existing users). |
| **H2** | Origin allowlist from `ALLOWED_ORIGINS` (defaults `localhost:5173`, `127.0.0.1:5173`, Vercel domain); echoes matching `Origin` + `Vary: Origin`; rejects other origins without allow header (incl. preflight) | **FIXED** | `supabase/functions/invite-employee/handler.ts:5-9,22-67,139-152` and `supabase/functions/invite-employee/index.ts:17`; verified in `handler_test.ts:360-410` and `qa_invite_employee_retest.test.ts`. |
| **H3** | `docs/SUPABASE.md` has dry-run then push, functions deploy, secret NAMES only, dashboard auth checklist, and first-Super-Admin SQL with warning | **FIXED** | `docs/SUPABASE.md:80-136` (`db push --remote --dry-run` then `db push --remote`, `functions deploy invite-employee`, `SITE_URL` & `ALLOWED_ORIGINS` secret names only, Dashboard Auth/MFA/Email checklist, manual Super Admin SQL + warning). |
| **H4** | Deno tests cover invalid `portalType`, existing user/member, CORS, generic errors, and atomic failure | **FIXED** | `supabase/functions/invite-employee/handler_test.ts:137-410` (11 tests covering all required cases + atomic failure). |
| **M1** | `create_invited_membership` inserts membership + audit log in one transaction; `service_role` only; forced audit failure rolls back membership | **FIXED** | `supabase/migrations/20261217090000_auth_backend_hardening.sql:84-200`, tested in `11_auth_backend.sql:308-358` and `qa_m3_2b_retest.sql`. |
| **M2** | DB trigger enforces `portal_type = 'admin'` only for `owner`/`admin`, `'employee'` for all others, on INSERT and UPDATE | **FIXED** | `supabase/migrations/20261217090000_auth_backend_hardening.sql:19-57,116-119`, tested via `11_auth_backend.sql:240-276` and direct INSERT/UPDATE in `qa_m3_2b_retest.sql`. |
| **L1** | Revoke unused `INSERT, DELETE` on `profiles` and `DELETE` on `organization_memberships` for `authenticated`; pgTAP asserts it | **FIXED** | `supabase/migrations/20261217090000_auth_backend_hardening.sql:9-10`, verified in `11_auth_backend.sql:378-389` and `qa_m3_2b_retest.sql`. |

### Regression Checks
- `create_organization_with_owner`, `my_portal_access`, `activate_my_invitation`, JWT check, `is_org_admin` checked as caller: **PASS** (`11_auth_backend.sql` + `qa_m3_2_auth_backend.sql` + `qa_m3_2b_retest.sql` + `handler_test.ts`).
- Secret scan (`git grep -n -i "sb_secret\|service_role\|eyJ\|password"`): **PASS** (zero secrets/keys/passwords in git).

---

## 3. New Bugs Found

### Bug #1 (High): Existing user invited to a second workspace does NOT receive any sign-in email (`generateLink` does not send email)
- **Location:** `supabase/functions/invite-employee/handler.ts:289-299`
- **Steps to Reproduce:**
  1. Have an already-registered user (e.g., an active member of Test Academy).
  2. Invite them into Test Realty via `invite-employee` (`userAlreadyExisted === true`).
  3. Observe `handler.ts:290-294` calls `adminClient.auth.admin.generateLink({ type: "magiclink", email, options: { redirectTo } })` and ignores the returned `data` (`properties.action_link`).
  4. Verified directly against live local GoTrue + Mailpit (`POST http://127.0.0.1:54321/auth/v1/admin/generate_link` with `type: "magiclink"`): returns HTTP `200` with `action_link` in JSON (`hasActionLink: true`), while Mailpit inbox remains empty (`mailBefore: 0, mailAfter: 0`).
- **Expected:** Existing user receives a Magic Link / OTP sign-in email via GoTrue SMTP (e.g., via `auth.signInWithOtp({ email, options: { emailRedirectTo: redirectTo, shouldCreateUser: false } })` or custom email dispatch of `action_link`).
- **Actual:** `generateLink` only generates a link URL in the API response, `handler.ts` discards `data`, and zero emails are sent.

### Bug #2 (Medium): Partial failure / orphan state if `inviteUserByEmail` or `create_invited_membership` is followed by a failure in `handler.ts`
- **Location:** `supabase/functions/invite-employee/handler.ts:257-299`
- **Steps to Reproduce:**
  1. Call `invite-employee` with a nonexistent `roleKey` (e.g., `"nonexistent"`) for a brand-new email: `inviteUserByEmail` (L259) creates the `auth.users` row and sends an invite email before `create_invited_membership` (L269) fails with `Role not found in target organization`, returning HTTP `500`.
  2. Call `invite-employee` for an existing user when email dispatch (Step 3, L289) fails: `create_invited_membership` (L269) already committed the `'invited'` membership and audit log, returning HTTP `500`; retrying returns `409 This person already belongs to this workspace`.
- **Expected:** Validate `roleKey` existence in the target org before calling `inviteUserByEmail`, and handle Step 3 link-sending failure without leaving the admin stuck with `409` or partial state.
- **Actual:** Returning `500` after `inviteUserByEmail` or `create_invited_membership` leaves committed `auth.users` / `organization_memberships` rows behind.

---

## 4. "Break It" Mutation Proof (CORS Wildcard)

1. **Mutation:** Temporarily restored `"Access-Control-Allow-Origin": "*"` in `supabase/functions/invite-employee/handler.ts` (`corsHeaders`).
2. **Result on `deno test --no-lock --allow-env supabase/functions/`:** **FAILED | 17 passed | 3 failed**:
   - `handler_test.ts:360` (`CORS echoes allowed origin with Vary: Origin and rejects disallowed origin without allow header`) — expected `undefined`, got `"*"`.
   - `qa_invite_employee.test.ts:227` (`QA: CORS Access-Control-Allow-Origin is restricted (not wildcard '*')`) — failed `assertFalse`.
   - `qa_invite_employee_retest.test.ts:216` (`QA Retest: Origin https://evil.example gets no Access-Control-Allow-Origin header on OPTIONS or POST`) — expected `null`, got `"*"`.
3. **Revert:** Removed `"Access-Control-Allow-Origin": "*"` from `handler.ts` and re-ran `deno test --no-lock --allow-env supabase/functions/`: all **20/20 tests passed (0 failed)**.

---

## 5. Decision & Exact Fix List

**Decision: `FAIL`** (1 High bug open in `H1`: existing users invited to an organization never receive the sign-in link email).

### Exact Fixes Required
1. **Fix existing-user sign-in email delivery (`H1` / Bug #1) in `supabase/functions/invite-employee/handler.ts` (and `index.ts` / `handler_test.ts`):**
   - Replace `adminClient.auth.admin.generateLink({ type: "magiclink", ... })` (which only returns `action_link` and never sends email) with an email-sending call such as `callerClient.auth.signInWithOtp({ email, options: { emailRedirectTo: redirectTo, shouldCreateUser: false } })` (or a dedicated anon client calling `auth.signInWithOtp`).
   - Verify empirically against local Supabase + Mailpit (`http://127.0.0.1:54324`) that inviting an existing user actually delivers 1 Magic Link email to Mailpit with the expected `/employee/accept-invite` or `/organization/accept-invite` redirect URL.
2. **(Recommended — Medium / Bug #2):** Validate that `roleKey` exists in `public.roles` for `organizationId` before calling `inviteUserByEmail` so an invalid `roleKey` fails cleanly with `400` instead of creating an orphan `auth.users` account and returning `500`.

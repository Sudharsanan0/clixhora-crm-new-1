# QA & Security Re-Test 2 Report — Stage 3A Part 2 (M3.2 Auth Backend)

- **Branch / Commit tested:** `feature/auth-backend` @ `2c7a6a9faac23e1c5311b47d62d619b6622b4ae0` (including QA test commit `c95aa4a`)
- **Date:** 2026-12-18
- **Environment:** Windows, Docker Desktop + WSL 2, local Supabase CLI `3.6.0`, Postgres `17.12.0.002`, GoTrue `v2.199.0`, Edge Runtime `v1.81.0`, Mailpit `v1.31.3`, Node `v22.24.0`. Deno is not installed on the host `PATH`, so Edge Function Deno tests ran via Docker (`denoland/deno:alpine`) using `--no-lock`.

---

## 1. Test Counts Per File

### Frontend / Build / Lint / Unit / E2E
| Suite / Command | Files | Passed | Failed | Result |
|---|---:|---:|---:|---|
| `npm run build` (`tsc -b && vite build`) | — | — | — | **PASS** (2243 modules, 17.47s) |
| `npm run lint` (`oxlint`) | 35 | — | 0 | **PASS** (0 warnings, 0 errors) |
| `npm run test` (`vitest run`) | 4 | 13 | 0 | **PASS** (`PortalLayout.test.tsx`: 3, `supabase.test.ts`: 3, `LoginPage.test.tsx`: 3, `navigation.test.ts`: 4) |
| `npx playwright test` (`tests/e2e/stage1.spec.ts`) | 1 | 9 | 0 | **PASS** (`desktop-chrome`: 3/3, `mobile-chrome`: 3/3, `mobile-safari`: 3/3) |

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
| `supabase/tests/qa_m3_2b_retest.sql` | Part 2 Re-test 1 (QA) | 19 | 19 | 0 | **PASS** |
| `supabase/tests/qa_m3_2c_retest2.sql` | Part 2 Re-test 2 (QA) | 6 | 6 | 0 | **PASS** |
| **pgTAP Total** | **12 files** | **317** | **317** | **0** | **PASS** |

### Edge Function Deno Tests (`deno test --no-lock --allow-env supabase/functions/`)
| File | Owner | Run | Passed | Failed | Result |
|---|---|---:|---:|---:|---|
| `supabase/functions/invite-employee/handler_test.ts` | Part 2 (Dev) | 15 | 15 | 0 | **PASS** |
| `supabase/functions/invite-employee/qa_invite_employee.test.ts` | Part 2 (QA) | 5 | 5 | 0 | **PASS** |
| `supabase/functions/invite-employee/qa_invite_employee_retest.test.ts` | Part 2 Re-test 1 (QA) | 4 | 4 | 0 | **PASS** |
| `supabase/functions/invite-employee/qa_invite_employee_retest2.test.ts` | Part 2 Re-test 2 (QA) | 4 | 4 | 0 | **PASS** |
| **Deno Total** | **4 files** | **28** | **28** | **0** | **PASS** |

---

## 2. Line-by-Line Review of Commit A (`c95aa4a`)

Reviewed `git show c95aa4a` (`test(qa): update re-test for OTP email and invited re-invite (senior-approved)`). Only `supabase/functions/invite-employee/qa_invite_employee_retest.test.ts` was modified:
- Replaced the `generateLink` mock/assertion with `createAnonClient()` + `signInWithOtp` (`shouldCreateUser: false` and `emailRedirectTo: "https://clixhora-crm-new-1.vercel.app/employee/accept-invite"`), plus `adminClient.from("roles" | "organization_memberships")` mock lookups required by the pre-flight checks in `2c7a6a9`.
- Updated the second call on an `'invited'` membership to expect `201` `"Invitation sent"` with `signInWithOtpCalls.length === 2` and `memberships.get(ORG_REALTY)?.size === 1`.
- Added the third call with status `'active'` expecting `409` `"This person already belongs to this workspace"` and no extra OTP call.
- Left enumeration indistinguishability, `https://evil.example` CORS rejection, and allowed-origin echo tests intact without weakening any assertions.

**Result:** Clean — strictly within approved scope; no weakened security assertions.

---

## 3. Fixes & Regression Verification Table

| Item | Status | Evidence |
|---|---|---|
| **Bug #1** (`generateLink` removed; `signInWithOtp` runs on ANON/publishable client only; `index.ts` never passes `service_role`/`sb_secret` to anon client; OTP errors incl. `429` return only `"Unable to process invitation"`) | **FIXED** | `supabase/functions/invite-employee/handler.ts:346-353,389-396`; `supabase/functions/invite-employee/index.ts:12-15,38-42`. Verified in `handler_test.ts:370-426`, `qa_invite_employee_retest2.test.ts`, and live against Mailpit (`1` magiclink email delivered, `redirect_to` = `/employee/accept-invite`, verification + `activate_my_invitation()` succeeded). |
| **Bug #2a** (invalid `roleKey` or role/portal mismatch returns `400` before any auth user is created or any email sent) | **FIXED** | `supabase/functions/invite-employee/handler.ts:240-242,265-290`. Verified in `handler_test.ts:278-312`, `qa_invite_employee_retest2.test.ts`, and live (`400`, `auth.users` count unchanged, `0` emails). |
| **Bug #2b** (`deleteUser` runs only for a user created in the same request, never for an existing user) | **FIXED** | `supabase/functions/invite-employee/handler.ts:435-444` (only in Step 3 brand-new user branch; absent in Step 2 existing-user branch `L311-410`). Verified in `handler_test.ts:488-523` and `qa_invite_employee_retest2.test.ts`. |
| **Bug #2c** (`'invited'` member is re-sent email `201`, 1 row; any other status returns `409`; race on `ALREADY_WORKSPACE_MEMBER` returns `409`) | **FIXED** | `supabase/functions/invite-employee/handler.ts:341-367,381-383,446-448`; verified in `handler_test.ts:428-486`, `qa_invite_employee_retest2.test.ts`, `qa_m3_2c_retest2.sql`, and live against Mailpit (`201` on resend past `1s` cooldown, 1 membership row, link verified + activated; `500` generic within rate limit). |
| **Regression: H1–H4, M1, M2, L1** | **FIXED** | All 317 pgTAP tests (Stage 2, Part 1, Part 2 + QA suites) and 28 Deno tests pass; CORS allowlist + `Vary: Origin`, `docs/SUPABASE.md`, `create_invited_membership` atomicity, role/portal DB trigger, and revoked table grants remain intact. |
| **Secret scan** (`git grep -n -i "sb_secret\|service_role\|eyJ\|password"`) | **PASS** | Zero secrets, tokens, or passwords committed in git (only docs, UI labels, test fixtures `'hash'`, and `Deno.env.get(...)`). |

---

## 4. Live Adversarial Tests (Local Supabase + Mailpit)

Executed end-to-end against `http://127.0.0.1:54321/functions/v1/invite-employee`, GoTrue, Postgres, and Mailpit (`http://127.0.0.1:54324`):
1. **Existing Academy user invited into Realty:** Returned `201` `{"message":"Invitation sent",...}`, delivered `1` magiclink email with `redirect_to=http://localhost:5173/employee/accept-invite`; opening the verify link signed the user in (`303` with `#access_token=...`), and `activate_my_invitation()` returned `{"activated_count":1,"organization_ids":["11111111-1111-4111-8111-111111111101"]}` with Academy membership remaining `active` untouched.
2. **Brand-new email invited, never accepts, then re-invited past rate limit (`> 1s` `max_frequency`):** Returned `201` with same `membershipId` (`1` membership row), delivered `1` new verification email, opening the link signed in (`303` with `#access_token=...`), and `activate_my_invitation()` activated the membership.
3. **Re-invite within rate limit (`< 1s` OTP cooldown):** Returned `500` `{"error":"Unable to process invitation"}` with zero GoTrue rate-limit text leaked, `0` new emails, and still `1` membership row.
4. **Invalid `roleKey` (`nonexistent_role`) for a new email:** Returned `400` `{"error":"Unable to process invitation"}`, `auth.users` count unchanged, `0` emails in Mailpit.
5. **Unknown email vs existing account elsewhere:** Both returned `201` with identical JSON keys and identical `message: "Invitation sent"` / `status: "invited"` (no account-existence enumeration).

---

## 5. New Bugs / Observations

No Critical, High, or Medium bugs found. Two Low operational/UX notes observed:
1. **Low — Cold-start `WorkerResourceExhausted` under local Docker `per_worker` policy:** During local testing, cold-booting `invite-employee` (`npm:@supabase/supabase-js@2`) on slow Docker Desktop occasionally hit `edge-runtime` `CPU time soft/hard limit reached` (Kong returned `500`) before warming up. Local Docker resource/policy note only (`supabase/config.jsonc:457`).
2. **Low — Resending invite for an `'invited'` member does not update `role_id` if changed:** In `supabase/functions/invite-employee/handler.ts:341-367`, re-inviting an `'invited'` member resends `signInWithOtp` and echoes the request's `roleKey`/`portalType` in the `201` JSON without updating the stored `role_id`/`portal_type` if the admin passed a different role on resend.

---

## 6. "Break It" Mutation Proof (`generateLink` vs `signInWithOtp`)

1. **Mutation:** Temporarily replaced `anonClient.auth.signInWithOtp(...)` at `supabase/functions/invite-employee/handler.ts:389-392` with a `generateLink({ type: "magiclink", ... })` call.
2. **Result on `deno test --no-lock --allow-env supabase/functions/`:** **FAILED | 24 passed | 4 failed**:
   - `handler_test.ts:370` (`existing user calls signInWithOtp ...`)
   - `handler_test.ts:409` (`OTP error (including 429 rate limit) ...`)
   - `qa_invite_employee_retest.test.ts:162` (`Existing Academy user invited into Realty sends OTP email ...`)
   - `qa_invite_employee_retest2.test.ts:248` (`Existing user uses signInWithOtp (never generateLink) ...`)
3. **Revert:** Restored `anonClient.auth.signInWithOtp(...)` in `handler.ts` and re-ran `deno test --no-lock --allow-env supabase/functions/`: **28 passed | 0 failed**.

---

## 7. Decision

**Decision: `PASS`**

All High and Medium blockers from prior reviews (`H1–H4`, `M1`, `M2`, `L1`, Bug #1, and Bug #2a–c) are verified fixed and covered by automated pgTAP, Deno, and live local Supabase + Mailpit tests. Only Low non-blocking observations remain.

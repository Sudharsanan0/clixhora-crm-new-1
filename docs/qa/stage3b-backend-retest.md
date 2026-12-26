# Independent QA Re-Check — Stage 3B Backend Finding #1 (`fix/owner-check-guard`)

- **Branch / Commit Tested:** `fix/owner-check-guard` at `46e779ed344817a53f1e4b56fcc66550fa78cbf3` (`46e779e`, base `main` `afbc813` before PR #24 merge)
- **Diff Scope Checked (`git diff --stat afbc813..fix/owner-check-guard`):**
  - `A supabase/migrations/20261226071500_owner_check_guard.sql` (`+58`)
  - `A supabase/tests/13_owner_check_guard.sql` (`+316`)
  - `M docs/SUPABASE.md` (`+6`)
  - Confirmed: **only ONE new migration** was added (`20261226071500_owner_check_guard.sql`); `20261219120000_membership_protection.sql` and all existing migrations/tests were **not** edited.
- **Files Added by QA (zero developer files edited):**
  - `supabase/tests/qa_m3b_guard_retest.sql` (36 pgTAP assertions)
  - `docs/qa/stage3b-backend-retest.md` (this report)
- **Review Date:** 2026-12-26
- **Environment:** Windows, Docker Desktop + local Supabase CLI `v3.6.0` (`127.0.0.1:54322`), Deno via Docker `denoland/deno:alpine`, Node/Vitest `v5.1.2`, Vite `v8.4.2`, `oxlint`. **LOCAL ONLY** (zero `--linked`, `--remote`, `db push`, `functions deploy`, or `secrets set`).

---

## 1. Requirement Verification

| Check | Status | Evidence |
| --- | --- | --- |
| Only a NEW migration was added | **PASS** | `git diff --stat afbc813..fix/owner-check-guard` shows only `20261226071500_owner_check_guard.sql` added; `20261219120000_membership_protection.sql` untouched. |
| Function metadata & ACLs | **PASS** | Live `pg_proc` query confirmed `prosecdef = true` (`SECURITY DEFINER`), `proconfig = {"search_path=\"\""}`, and `proacl = {postgres=X/postgres,service_role=X/postgres,authenticated=X/postgres}` (no `PUBLIC`, no `anon`). `authenticated` retains `EXECUTE` solely because the `SECURITY INVOKER` trigger `protect_membership_owner_and_identity()` calls `org_has_other_active_owner(...)` as `authenticated`. |
| Cross-tenant or no-membership `authenticated` call → `42501` | **PASS** | Verified in `13_owner_check_guard.sql` and `qa_m3b_guard_retest.sql` for: `anon`, Academy owner for Realty, Academy admin for Realty, no-membership user for Realty and Academy, deactivated Realty owner, invited Realty owner, non-owner Realty admin, Realty employee, `authenticated` spoofing `request.jwt.claims` `role=service_role`, active Realty owner for Academy, active owner with `null` org, and direct `postgres` session with `role=none` — all rejected with SQLSTATE `42501` (`Forbidden`). Also confirmed zero advisory locks held in `pg_locks` after denied calls. |
| Owner and `service_role` calls work | **PASS** | Active Realty owner calling for Realty returns `true` (`null` exclude and self-exclude with 2nd owner) and `false` when sole owner excluding self; sole Academy owner excluding self returns `false`; `service_role` returns `true` for Realty and `false` for `null` org. |
| Trigger behaviour unchanged | **PASS** | All 5 triggers on `public.organization_memberships` remain enabled (`tgenabled = O`). Verified non-owner admin cannot `INSERT` owner, promote employee, demote owner, or deactivate owner; Owner A cannot self-demote even with Owner B active; Owner A **can** demote Owner B via the `SECURITY INVOKER` trigger calling `org_has_other_active_owner` as `authenticated`; demoted Owner B cannot demote Owner A; `service_role` cannot demote/deactivate/delete the last active owner or mutate `user_id`; deleting a temporary org with an active owner still cascades cleanly. |
| All test suites pass | **PASS** | All 15 pgTAP files (`396/396`), all 4 Deno files (`30/30`), all 7 Vitest files (`54/54`*), `npm run build`, and `npm run lint` pass. |

*\* Note: On the first full `npm run test` run executed concurrently with `npx supabase test db`, 6/7 files (53/54 tests) passed while `LandingPage.test.tsx` timed out on its lazy-loaded heading (`Loading Yajamaan CRM…`). Re-running `npx vitest run src/pages/LandingPage.test.tsx` without Docker CPU contention passed `2/2` cleanly.*

---

## 2. Test Counts Per File

### 2.1 pgTAP Database Suite (`npx supabase test db`) — **15 files, 396 / 396 passed**

*(Note: `qa_m3b_membership_protection.sql` resides on the unmerged `qa/stage3b-backend` branch and is not part of `fix/owner-check-guard`.)*

| File | Passed | Failed |
| --- | ---: | ---: |
| `supabase/tests/00_rls_enabled.sql` | 2 | 0 |
| `supabase/tests/01_privileges.sql` | 4 | 0 |
| `supabase/tests/02_constraints.sql` | 11 | 0 |
| `supabase/tests/03_seed.sql` | 6 | 0 |
| `supabase/tests/10_rls_privileges_and_roles.sql` | 26 | 0 |
| `supabase/tests/10_rls_tenant_isolation.sql` | 37 | 0 |
| `supabase/tests/11_auth_backend.sql` | 34 | 0 |
| `supabase/tests/12_membership_protection.sql` | 21 | 0 |
| `supabase/tests/13_owner_check_guard.sql` | 22 | 0 |
| `supabase/tests/qa_m3_1_adversarial.sql` | 79 | 0 |
| `supabase/tests/qa_m3_1_persona_matrix.sql` | 66 | 0 |
| `supabase/tests/qa_m3_2_auth_backend.sql` | 27 | 0 |
| `supabase/tests/qa_m3_2b_retest.sql` | 19 | 0 |
| `supabase/tests/qa_m3_2c_retest2.sql` | 6 | 0 |
| `supabase/tests/qa_m3b_guard_retest.sql` *(New QA)* | 36 | 0 |
| **Total pgTAP** | **396** | **0** |

### 2.2 Edge Function Deno Suite (`denoland/deno:alpine`) — **4 files, 30 / 30 passed**

*(Note: `qa_invite_employee_3b.test.ts` resides on the unmerged `qa/stage3b-backend` branch.)*

| File | Passed | Failed |
| --- | ---: | ---: |
| `supabase/functions/invite-employee/handler_test.ts` | 17 | 0 |
| `supabase/functions/invite-employee/qa_invite_employee.test.ts` | 5 | 0 |
| `supabase/functions/invite-employee/qa_invite_employee_retest.test.ts` | 4 | 0 |
| `supabase/functions/invite-employee/qa_invite_employee_retest2.test.ts` | 4 | 0 |
| **Total Deno** | **30** | **0** |

### 2.3 Frontend Build, Lint & Unit Tests — **All Passed**

| Check | Command | Result |
| --- | --- | --- |
| Linter | `npm run lint` (`oxlint`) | **PASS** — 0 warnings, 0 errors (86 files, 116 rules) |
| Production build | `npm run build` (`tsc -b && vite build`) | **PASS** — 2,329 modules transformed, 0 errors |
| Unit tests | `npm run test` + isolated re-run of `LandingPage.test.tsx` | **PASS** — 7 files, 54 / 54 passed (`LandingPage.test.tsx`: 2, `supabase.test.ts`: 3, `PortalLayout.test.tsx`: 6, `LoginPage.test.tsx`: 16, `stage3b1.qa.test.tsx`: 21, `navigation.test.ts`: 4, `ConfigurationErrorPage.test.tsx`: 2) |

---

## 3. Break-It Proof (Guard Removed → Fails → Reverted → Passes)

1. **Removed guard in local DB only** (via `CREATE OR REPLACE FUNCTION` without the `pg_catalog.pg_trigger_depth() = 0` check; migration file on disk never modified):
   - `13_owner_check_guard.sql`: **7 / 22 failed** (tests `5, 6, 7, 8, 9, 12, 13` — `caught: no exception`, `wanted: 42501`).
   - `qa_m3b_guard_retest.sql`: **13 / 36 failed** (tests `6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 19, 23` — `caught: no exception`, `wanted: 42501`, and test **`16`** failed, proving unauthorized callers *did* acquire the target tenant's advisory lock without the guard).
2. **Reverted** by re-applying `supabase/migrations/20261226071500_owner_check_guard.sql` via `psql`.
3. **Verified restoration:**
   - `pg_get_functiondef('public.org_has_other_active_owner(uuid, uuid)'::regprocedure)` matches the migration exactly.
   - Re-ran full `npx supabase test db`: **`Files=15, Tests=396, Result: PASS`**.

---

## 4. Minor QA Notes

- **Test fix during QA authoring:** Initial draft of `qa_m3b_guard_retest.sql` test #2 checked `proacl::text not like '%=X/%'`, which matched `postgres=X/postgres`. Fixed inside `qa_m3b_guard_retest.sql` to check `{=X/%` and `%,=X/%` (plus `proacl is not null`), matching the actual ACL `{postgres=X/postgres,service_role=X/postgres,authenticated=X/postgres}`.
- **Direct `postgres` calls (`role=none`):** Strictly matching the spec, direct calls without `set role service_role` (or an active org owner JWT) raise `42501 Forbidden`. Trigger execution (`pg_trigger_depth() > 0`) is unaffected.
- **Finding #2 (Low, documented):** `docs/SUPABASE.md` records the accepted behaviour under `## 8. Known behaviours` ("If the invite email fails after a re-invite role change, the new role is saved; retrying resends the email (QA 3B backend Finding #2).").

---

## 5. Decision

**Decision: `PASS`**

QA Stage 3B Backend Finding #1 (Medium) is closed. Zero Critical, High, or Medium findings remain open for `public.org_has_other_active_owner(p_org, p_exclude_id)`.

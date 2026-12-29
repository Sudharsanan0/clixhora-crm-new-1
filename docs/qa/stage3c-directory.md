# Independent QA & Security Review — `feature/org-member-directory` (`org_member_directory`)

- **Branch / Commit Reviewed:** `feature/org-member-directory` at `ea80c7e492389bedab27272e3179b45e6ea38074` (`ea80c7e`), reviewed on QA branch `qa/stage3c-directory`
- **Diff Verified (`git show ea80c7e --stat`):**
  - `2 files changed, 424 insertions(+)`
  - `supabase/migrations/20261228130000_org_member_directory.sql` (`58` lines, new migration)
  - `supabase/tests/16_org_member_directory.sql` (`366` lines, new pgTAP suite)
  - Confirmed: **only** one new migration (`20261228130000_org_member_directory.sql`) was added; zero existing migrations were edited.
- **Review Date:** 2026-12-29 (`2026-12-29T11:55+05:30`)
- **Environment:** Windows, Docker Desktop + local Supabase CLI `v3.6.0` (local DB reset via `npx supabase db reset`), Deno tests via Docker `denoland/deno:alpine`. All checks ran **locally only** (zero `--linked`, `--remote`, `db push`, `functions deploy`, or `secrets set`).

---

## 1. Test Counts Per File

### 1.1 pgTAP Database Suite (`npx supabase test db`) — **22 files, 644 / 644 passed**

| File | Origin | Run | Passed | Failed |
| --- | --- | ---: | ---: | ---: |
| `supabase/tests/00_rls_enabled.sql` | Stage 2 | 2 | 2 | 0 |
| `supabase/tests/01_privileges.sql` | Stage 2 | 4 | 4 | 0 |
| `supabase/tests/02_constraints.sql` | Stage 2 | 11 | 11 | 0 |
| `supabase/tests/03_seed.sql` | Stage 2 | 6 | 6 | 0 |
| `supabase/tests/10_rls_privileges_and_roles.sql` | Stage 3A Part 1 | 27 | 27 | 0 |
| `supabase/tests/10_rls_tenant_isolation.sql` | Stage 3A Part 1 | 38 | 38 | 0 |
| `supabase/tests/11_auth_backend.sql` | Stage 3A Part 2 | 34 | 34 | 0 |
| `supabase/tests/12_membership_protection.sql` | Stage 3B | 21 | 21 | 0 |
| `supabase/tests/13_owner_check_guard.sql` | Stage 3B Guard | 22 | 22 | 0 |
| `supabase/tests/14_platform_admin.sql` | Stage 3B-3 | 34 | 34 | 0 |
| `supabase/tests/15_platform_role_lockdown.sql` | Stage 4.0 Lockdown | 44 | 44 | 0 |
| `supabase/tests/16_org_member_directory.sql` | **Org Member Directory (Dev)** | 20 | 20 | 0 |
| `supabase/tests/qa_m3_1_adversarial.sql` | QA Stage 3A Part 1 | 83 | 83 | 0 |
| `supabase/tests/qa_m3_1_persona_matrix.sql` | QA Stage 3A Part 1 | 66 | 66 | 0 |
| `supabase/tests/qa_m3_2_auth_backend.sql` | QA Stage 3A Part 2 | 27 | 27 | 0 |
| `supabase/tests/qa_m3_2b_retest.sql` | QA Stage 3A Part 2 Retest 1 | 19 | 19 | 0 |
| `supabase/tests/qa_m3_2c_retest2.sql` | QA Stage 3A Part 2 Retest 2 | 6 | 6 | 0 |
| `supabase/tests/qa_m3b_membership_protection.sql` | QA Stage 3B | 24 | 24 | 0 |
| `supabase/tests/qa_m3b_guard_retest.sql` | QA Stage 3B Guard | 36 | 36 | 0 |
| `supabase/tests/qa_m3b3_platform_admin.sql` | QA Stage 3B-3 | 30 | 30 | 0 |
| `supabase/tests/qa_m3c_directory.sql` | **QA Org Directory (New)** | 20 | 20 | 0 |
| `supabase/tests/qa_m4_0_lockdown.sql` | QA Stage 4.0 Lockdown | 70 | 70 | 0 |
| **Total pgTAP** | | **644** | **644** | **0** |

### 1.2 Edge Function Deno Suite (`denoland/deno:alpine`) — **5 files, 34 / 34 passed**

| File | Run | Passed | Failed |
| --- | ---: | ---: | ---: |
| `supabase/functions/invite-employee/handler_test.ts` | 17 | 17 | 0 |
| `supabase/functions/invite-employee/qa_invite_employee.test.ts` | 5 | 5 | 0 |
| `supabase/functions/invite-employee/qa_invite_employee_retest.test.ts` | 4 | 4 | 0 |
| `supabase/functions/invite-employee/qa_invite_employee_retest2.test.ts` | 4 | 4 | 0 |
| `supabase/functions/invite-employee/qa_invite_employee_3b.test.ts` | 4 | 4 | 0 |
| **Total Deno** | **34** | **34** | **0** |

### 1.3 Lint, Build & Vitest

| Suite | Command | Result & Per-File Counts |
| --- | --- | --- |
| Linter | `npm run lint` (`oxlint`) | **0 errors, 1 pre-existing warning** (`src/pages/EmployeesPage.tsx:209` `react(set-state-in-effect)`) across 104 files |
| Build | `npm run build` (`tsc -b && vite build`) | **PASS** (2,336 modules compiled cleanly in 2m 48s) |
| Unit tests (sequential) | `npx vitest run --no-file-parallelism` | **PASS — 12 files, 104 / 104 passed**: `stage3b1.qa.test.tsx` (21), `stage3b2.recheck.qa.test.tsx` (5), `LandingPage.test.tsx` (2), `stage3b3.test.tsx` (11), `stage3b2.test.tsx` (14), `stage3b2.qa.test.tsx` (12), `LoginPage.test.tsx` (16), `stage3b3.qa.test.tsx` (8), `supabase.test.ts` (3), `PortalLayout.test.tsx` (6), `ConfigurationErrorPage.test.tsx` (2), `navigation.test.ts` (4). *(Note: an earlier default parallel `npm run test` timed out on 7 tests under heavy CPU load; all 104 passed with 0 failures sequentially.)* |

---

## 2. Security & Requirement Verification (`file:line` Evidence)

| Requirement | Status | Evidence |
| --- | --- | --- |
| Only one new migration added; no old migrations edited | **PASS** | `git show ea80c7e --stat` shows only `supabase/migrations/20261228130000_org_member_directory.sql` and `supabase/tests/16_org_member_directory.sql`. |
| `SECURITY DEFINER`, `set search_path = ''`, explicit grants | **PASS** | `supabase/migrations/20261228130000_org_member_directory.sql:23-26,57-58`: `language plpgsql stable security definer set search_path = ''`; `revoke all on function public.org_member_directory(uuid) from public, anon, authenticated; grant execute on function public.org_member_directory(uuid) to authenticated;`. |
| `Forbidden` check runs first | **PASS** | `supabase/migrations/20261228130000_org_member_directory.sql:29-31`: `if not public.is_org_admin(p_org) then raise exception 'Forbidden' using errcode = '42501'; end if;` runs before `return query`. |
| Returns ONLY `p_org` rows | **PASS** | `supabase/migrations/20261228130000_org_member_directory.sql:47-52`: joins `public.roles` with `and r.organization_id = p_org` and filters `where om.organization_id = p_org`. Includes `active`, `invited`, and `deactivated` statuses for `p_org` only. |
| Exposes ONLY the `email` column from `auth.users` | **PASS** | `supabase/migrations/20261228130000_org_member_directory.sql:12-22,34-43`: returns `(membership_id, user_id, full_name, email, role_key, role_name, portal_type, status, created_at)` where `u.email::text as email` is the sole column projected from `auth.users` (`full_name` comes from `public.profiles`). Zero `encrypted_password`, `phone`, `raw_app_meta_data`, `raw_user_meta_data`, or `last_sign_in_at` columns exposed. |

---

## 3. Adversarial Cases & Platform-Admin Behavior (`qa_m3c_directory.sql` — 20 / 20 Passed)

1. **Admin passes another org's ID:** Realty active admin passing Academy's UUID (`11111111-...-1102`) and Academy active admin passing Realty's UUID (`11111111-...-1101`) both fail immediately with `42501 Forbidden`.
2. **Admin of two orgs sees each ONLY with matching ID:** A dual-org user (active `admin` in Test Realty and active `owner` in Test Academy) gets all 5 Realty memberships (0 Academy-only or non-member emails) when passing Realty's ID, and gets only the 2 Academy memberships (0 Realty-only emails) when passing Academy's ID.
3. **Employee of the same org:** Active `sales_executive` in Realty calling `org_member_directory(Realty)` fails with `42501 Forbidden`.
4. **Invited (not yet active) admin & deactivated admin:** Invited admin (`status = 'invited'`) and deactivated admin (`status = 'deactivated'`) in Realty calling `org_member_directory(Realty)` both fail with `42501 Forbidden`.
5. **Platform admin (`aal2`) with NO membership (reported behaviour):** A `platform_users` `'owner'` with `aal2` who holds no active admin/owner membership in `p_org` is **denied with `42501 Forbidden`** on both Realty and Academy. `org_member_directory(p_org)` gates strictly on `public.is_org_admin(p_org)` (not `or public.is_platform_admin()`), which prevents platform staff from enumerating tenant emails through this org-scoped RPC.
6. **SQL-injection-like & degenerate `p_org` inputs:**
   - `null` -> `42501 Forbidden` (`public.is_org_admin(null)` returns `false`)
   - Random non-existent UUID (`deadbeef-dead-4ead-bead-deadbeef0000`) -> `42501 Forbidden`
   - SQL-injection string literals (`'...' OR '1'='1'`, `'... UNION SELECT ... FROM auth.users--'`) -> rejected by PostgreSQL's typed `uuid` parameter parsing (`22P02`, `invalid_text_representation`) before entering PL/pgSQL.
7. **`anon` and unauthenticated `service_role`:** Blocked with `42501`.

---

## 4. Break-It Proof (`-- // BREAK-IT`)

1. **Temporary edit:** Commented out `if not public.is_org_admin(p_org) then raise exception 'Forbidden' using errcode = '42501'; end if;` in `supabase/migrations/20261228130000_org_member_directory.sql` (marked `-- // BREAK-IT`) and applied it to local Postgres (`supabase_db_clixhora-crm`).
2. **Failure observed (`npx supabase test db`):** Failed **16 subtests across 2 files** (`Result: FAIL`):
   - `supabase/tests/16_org_member_directory.sql`: **6 / 20 failed** (tests `12-17`: cross-org admin, employee, non-member, deactivated admin, invited admin, and `null` `p_org` all returned without throwing `42501`)
   - `supabase/tests/qa_m3c_directory.sql`: **10 / 20 failed** (tests `4-5, 10-16, 20`: cross-org admins, employee, invited admin, deactivated admin, platform admin without membership, `null`, random UUID, and unauthenticated `service_role` all stopped throwing `42501`)
3. **Revert & empty diff proof:** Reverted with `git checkout -- supabase/migrations/20261228130000_org_member_directory.sql`, verified **`git diff` output is completely empty**, restored the original function in local Postgres, and re-ran `npx supabase test db`: **`Files=22, Tests=644, Result: PASS`**.

---

## 5. Findings & Decision

- **Blocking / Non-blocking Findings in `feature/org-member-directory`:** **None** (0 Critical, 0 High, 0 Medium, 0 Low). *(Pre-existing `oxlint` warning in `src/pages/EmployeesPage.tsx:209` is unrelated to this branch.)*
- **Decision:** **`PASS`**

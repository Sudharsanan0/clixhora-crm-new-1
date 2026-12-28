# Independent QA & Security Review — Stage 3B-3 Backend: Platform Admin

- **PR / Branch Tested:** PR #27 — `feature/platform-admin-backend` at `1b76a82` (commits `177cd48`, `85c3ee7`, `1b76a82` on top of `main` `d2f8768`), reviewed on QA branch `qa/stage3b-3-backend`
- **Diff Verified (`git diff main --stat`):**
  - `3 files changed, 473 insertions(+), 4 deletions(-)`
  - `M docs/SUPABASE.md` (`32 +-`)
  - `A supabase/migrations/20261228101500_platform_list_organizations.sql` (`54 +++`)
  - `A supabase/tests/14_platform_admin.sql` (`391 +++`)
  - Confirmed: **only** one new migration (`20261228101500_platform_list_organizations.sql`) was added; zero existing migrations were edited.
- **Review Date:** 2026-12-28 (`2026-12-28T11:55+05:30`)
- **Environment:** Windows, Docker Desktop + local Supabase CLI `v3.6.0` (started with `-x realtime,studio,imgproxy,logflare,vector,postgres-meta --ignore-health-check`, reset via `npx supabase db reset`), Deno tests via Docker `denoland/deno:alpine`, local E2E users seeded via `scripts/seed-e2e-users.ts` against `http://127.0.0.1:54321`, Playwright E2E against `vite preview` (`127.0.0.1:4173`). All checks ran **locally only** (zero `--linked`, `--remote`, `db push`, `functions deploy`, or `secrets set`).

---

## 1. Test Counts Per File

### 1.1 pgTAP Database Suite (`npx supabase test db`) — **18 files, 481 / 481 passed**

| File | Stage / Owner | Run | Passed | Failed |
| --- | --- | ---: | ---: | ---: |
| `supabase/tests/00_rls_enabled.sql` | Stage 2 | 2 | 2 | 0 |
| `supabase/tests/01_privileges.sql` | Stage 2 | 4 | 4 | 0 |
| `supabase/tests/02_constraints.sql` | Stage 2 | 11 | 11 | 0 |
| `supabase/tests/03_seed.sql` | Stage 2 | 6 | 6 | 0 |
| `supabase/tests/10_rls_privileges_and_roles.sql` | Stage 3A Part 1 | 26 | 26 | 0 |
| `supabase/tests/10_rls_tenant_isolation.sql` | Stage 3A Part 1 | 37 | 37 | 0 |
| `supabase/tests/11_auth_backend.sql` | Stage 3A Part 2 | 34 | 34 | 0 |
| `supabase/tests/12_membership_protection.sql` | Stage 3B | 21 | 21 | 0 |
| `supabase/tests/13_owner_check_guard.sql` | Stage 3B Guard | 22 | 22 | 0 |
| `supabase/tests/14_platform_admin.sql` | **Stage 3B-3 (Dev)** | 34 | 34 | 0 |
| `supabase/tests/qa_m3_1_adversarial.sql` | QA Stage 3A Part 1 | 79 | 79 | 0 |
| `supabase/tests/qa_m3_1_persona_matrix.sql` | QA Stage 3A Part 1 | 66 | 66 | 0 |
| `supabase/tests/qa_m3_2_auth_backend.sql` | QA Stage 3A Part 2 | 27 | 27 | 0 |
| `supabase/tests/qa_m3_2b_retest.sql` | QA Stage 3A Part 2 Retest 1 | 19 | 19 | 0 |
| `supabase/tests/qa_m3_2c_retest2.sql` | QA Stage 3A Part 2 Retest 2 | 6 | 6 | 0 |
| `supabase/tests/qa_m3b_membership_protection.sql` | QA Stage 3B | 24 | 24 | 0 |
| `supabase/tests/qa_m3b_guard_retest.sql` | QA Stage 3B Guard | 36 | 36 | 0 |
| `supabase/tests/qa_m3b3_platform_admin.sql` | **QA Stage 3B-3 (New)** | 27 | 27 | 0 |
| **Total pgTAP** | | **481** | **481** | **0** |

### 1.2 Edge Function Deno Suite (`denoland/deno:alpine`) — **5 files, 34 / 34 passed**

| File | Run | Passed | Failed |
| --- | ---: | ---: | ---: |
| `supabase/functions/invite-employee/handler_test.ts` | 17 | 17 | 0 |
| `supabase/functions/invite-employee/qa_invite_employee.test.ts` | 5 | 5 | 0 |
| `supabase/functions/invite-employee/qa_invite_employee_retest.test.ts` | 4 | 4 | 0 |
| `supabase/functions/invite-employee/qa_invite_employee_retest2.test.ts` | 4 | 4 | 0 |
| `supabase/functions/invite-employee/qa_invite_employee_3b.test.ts` | 4 | 4 | 0 |
| **Total Deno** | **34** | **34** | **0** |

### 1.3 Lint, Build, Vitest & Playwright E2E — **All Passed**

| Suite | Command | Per-File / Project Breakdown | Passed | Failed |
| --- | --- | --- | ---: | ---: |
| Linter | `npm run lint` (`oxlint`) | 89 files, 116 rules | 0 errs | 0 |
| Build | `npm run build` (`tsc -b && vite build`) | 2,329 modules (against local Supabase `127.0.0.1:54321`) | PASS | 0 |
| Vitest | `npm run test` (`vitest run`) | 7 files: `stage3b1.qa.test.tsx` (21), `LoginPage.test.tsx` (16), `LandingPage.test.tsx` (2), `PortalLayout.test.tsx` (6), `ConfigurationErrorPage.test.tsx` (2), `supabase.test.ts` (3), `navigation.test.ts` (4) | **54** | **0** |
| Playwright E2E | `npx playwright test` | 2 files × 3 projects (`desktop-chrome`, `mobile-chrome`, `mobile-safari`): `seeded-portals.spec.ts` (5 × 3 = 15), `stage1.spec.ts` (4 × 3 = 12) | **27** | **0** |

---

## 2. Requirement Verification Table

| Requirement | Status | File:Line Evidence |
| --- | --- | --- |
| `is_platform_admin()` is `true` ONLY with a `platform_users` row AND JWT `aal = 'aal2'` | **PASS** | `supabase/migrations/20261214174500_rls_tenant_isolation.sql:23-40`: `SECURITY DEFINER`, `set search_path = ''`, checks `auth.uid() is not null and coalesce(auth.jwt() ->> 'aal', '') = 'aal2' and exists (select 1 from public.platform_users pu where pu.user_id = auth.uid())`; revoked from `public, anon`, granted to `authenticated`. Verified for `aal2`, `aal1`, missing `aal`, org owner with `aal2`, and plain user with `aal2` in `14_platform_admin.sql:85-123` and `qa_m3b3_platform_admin.sql:55-97`. |
| `platform_users` cannot be written by `anon` or `authenticated` | **PASS** | `supabase/migrations/20261214121500_identity_schema.sql:119-121`: RLS enabled, `revoke all ... from anon, authenticated`, `grant select ... to authenticated`. `supabase/migrations/20261214174500_rls_tenant_isolation.sql:281-285`: only `SELECT` policy (`platform_users_select_platform_admin`); zero `INSERT`/`UPDATE`/`DELETE`/`ALL` policies. Confirmed via pgTAP for `anon`, org owner (`aal2`), and existing platform admin (`aal2`). |
| `my_portal_access()` never reveals another user's platform status | **PASS** | `supabase/migrations/20261217060000_auth_backend.sql:229-272`: zero parameters (`my_portal_access()`), `SECURITY DEFINER`, `set search_path = ''`, checks `pu.user_id = auth.uid()` only; executed by `authenticated` only. Verified in `14_platform_admin.sql:208-253` and `qa_m3b3_platform_admin.sql:61`. |
| `platform_list_organizations()`: `SECURITY DEFINER`, `set search_path = ''`, explicit `REVOKE`/`GRANT`, `Forbidden` first, no PII in output, 1 audit row per allowed call and 0 on denied calls | **PASS** | `supabase/migrations/20261228101500_platform_list_organizations.sql:8-54`: `SECURITY DEFINER` (`L19`), `set search_path = ''` (`L20`), `volatile` (`L18`), `if not public.is_platform_admin() then raise exception 'Forbidden' using errcode = '42501'; end if;` at top (`L23-L25`), `perform public.log_audit(null, 'platform.list_organizations', 'organization', ...)` (`L27-L35`), returns `id, name, status, trial_ends_at, created_at, member_count` (`L9-L16`, `L38-L49`, active memberships only via `filter (where om.status = 'active')`, zero emails/PII), `revoke all ... from public, anon, authenticated` (`L53`) + `grant execute ... to authenticated` (`L54`). Verified in `14_platform_admin.sql:258-386` and `qa_m3b3_platform_admin.sql`. |
| Manual Super Admin SQL docs (`docs/SUPABASE.md`) & deleted-row revocation | **PASS** | `docs/SUPABASE.md:107-148`: documents signup + TOTP MFA prerequisite, manual SQL `INSERT` with warning, and `DELETE` removal SQL taking effect on next call. Verified live in `qa_m3b3_platform_admin.sql:148-171` (same session loses access immediately). |

---

## 3. Adversarial Tests Added (`supabase/tests/qa_m3b3_platform_admin.sql` — 27 / 27 Passed)

- **Org owner with `aal2` and no `platform_users` row:** `is_platform_admin()` false, `my_portal_access()` hides platform users (`false`), `platform_users` returns 0 rows, `organizations` returns only own org (1 of 2), `platform_list_organizations()` raises `42501 Forbidden`, `log_audit(null, ...)` raises `P0001`, `INSERT organizations` denied (`42501`).
- **Platform user with `aal1`:** `is_platform_admin()` false, 0 rows readable from `organizations`, `organization_memberships`, `audit_logs`, and `platform_users`, `platform_list_organizations()` raises `42501 Forbidden` (writes 0 audit rows).
- **Platform privilege self/peer escalation blocked:** Platform owner (`aal2`) cannot `INSERT` another user into `platform_users` or `UPDATE` another `platform_users.platform_role` (`42501`).
- **Deleted `platform_users` row (same session):** After `DELETE FROM public.platform_users`, keeping the exact same `authenticated` `aal2` JWT claims immediately returns `false` from `is_platform_admin()` and `my_portal_access() ->> 'is_platform_user'`, 0 rows from `organizations` / `audit_logs` / `platform_users`, `42501 Forbidden` from `platform_list_organizations()`, and writes 0 post-delete audit rows.
- **Stage 4 High Demonstration (`platform_role = 'readonly'` with `aal2`):** Confirmed live in rolled-back pgTAP assertions (`qa_m3b3_platform_admin.sql:112-135`) that `'readonly'` passes `is_platform_admin()`, can `INSERT`/`UPDATE`/`DELETE` `public.organizations`, and can write cross-org `audit_logs` via `log_audit()`.

---

## 4. Findings & Stage 4 Platform Write Policies (Report Only)

### Blocking Findings for PR #27: **None (0 Critical, 0 current-stage High)**

### Non-Blocking Finding — **High-for-Stage-4 (REPORT ONLY, do not fix in PR #27)**
Because `public.is_platform_admin()` (`supabase/migrations/20261214174500_rls_tenant_isolation.sql:23-37`) checks only `exists (select 1 from public.platform_users pu where pu.user_id = auth.uid())` + `aal = 'aal2'` without restricting `pu.platform_role` (`'owner'`, `'admin'`, `'support'`, `'finance'`, `'readonly'`), **any** platform staff role — including `platform_role = 'readonly'` with `aal2` — can currently execute the following write operations:

| Policy / RPC | Table | Command | Condition (`file:line`) | Current `readonly` + `aal2` Effect |
| --- | --- | --- | --- | --- |
| `organizations_insert_platform_admin` | `public.organizations` | `INSERT` | `WITH CHECK (public.is_platform_admin())` (`20261214174500_rls_tenant_isolation.sql:237-241`) | **Allowed** (proven in `qa_m3b3_platform_admin.sql:116-130`) |
| `organizations_update_platform_admin` | `public.organizations` | `UPDATE` | `USING (public.is_platform_admin()) WITH CHECK (public.is_platform_admin())` (`20261214174500_rls_tenant_isolation.sql:243-248`) | **Allowed** (proven in `qa_m3b3_platform_admin.sql:116-130`) |
| `organizations_delete_platform_admin` | `public.organizations` | `DELETE` | `USING (public.is_platform_admin())` (`20261214174500_rls_tenant_isolation.sql:250-254`) | **Allowed** — cascades `DELETE` to tenant child tables (proven in `qa_m3b3_platform_admin.sql:116-130`) |
| `public.log_audit(...)` (`SECURITY DEFINER` RPC) | `public.audit_logs` | `INSERT` via RPC | `p_org IS NULL`: `is_platform_admin()`; `p_org IS NOT NULL`: `is_member(p_org) or is_platform_admin()` (`20261214174500_rls_tenant_isolation.sql:154-162`) | **Allowed** for platform-wide or any tenant `organization_id` (proven in `qa_m3b3_platform_admin.sql:132-135`) |

*(Note: Tenant tables `organization_memberships`, `roles`, `role_permissions`, `departments`, `teams`, and `team_members` require `is_org_admin(...)` for writes, `profiles` restricts `UPDATE` to `id = auth.uid()`, and `platform_users`/`permissions` have zero write policies — though `organizations_delete_platform_admin` can cascade-delete tenant rows via `ON DELETE CASCADE`. As noted in `20261214174500_rls_tenant_isolation.sql:20-21`, this must be locked down by `platform_role` before Stage 4 Super Admin writes or non-`owner` staff accounts are enabled.)*

---

## 5. Break-It Proof (`is_platform_admin()` without `aal2`)

1. **Temporary mutation applied in local PostgreSQL (`supabase_db_clixhora-crm`):** Removed `and coalesce(auth.jwt() ->> 'aal', '') = 'aal2'` from `public.is_platform_admin()`.
2. **Test result (`npx supabase test db`):** Failed **28 subtests across 5 files** (`Result: FAIL`):
   - `supabase/tests/10_rls_privileges_and_roles.sql`: **3 / 26 failed** (tests `13-15`: `aal1` platform user accepted as admin and read 2 orgs + `platform_users`)
   - `supabase/tests/14_platform_admin.sql`: **6 / 34 failed** (tests `2-3, 28-29, 31, 33`: `aal1` & missing-`aal` checks + RPC allowed at `aal1` + extra audit row)
   - `supabase/tests/qa_m3_1_adversarial.sql`: **3 / 79 failed** (tests `61-63`: `aal1` read orgs, departments, audit logs)
   - `supabase/tests/qa_m3_1_persona_matrix.sql`: **10 / 66 failed** (tests `45-52, 54-55`: `Platform aal1` gained cross-tenant read matrix access across all 10 checked tables)
   - `supabase/tests/qa_m3b3_platform_admin.sql`: **6 / 27 failed** (tests `8, 10-11, 13-14, 27`: `aal1` passed `is_platform_admin()`, read orgs/memberships/`platform_users`, called RPC, and wrote an unexpected audit row)
3. **Revert & re-verification:** Restored the original `public.is_platform_admin()` definition with `coalesce(auth.jwt() ->> 'aal', '') = 'aal2'` and re-ran `npx supabase test db`: **`Files=18, Tests=481, Result: PASS`**.

---

## 6. Decision

- **Decision:** **`PASS WITH CONDITIONS`**
  - **PR #27 (`feature/platform-admin-backend`) satisfies every Stage 3B-3 backend security and functionality requirement with 0 Critical and 0 blocking High issues.**
  - **Stage 4 Condition (non-blocking for PR #27 while zero `platform_users` exist):** Before onboarding `readonly` / `support` / `finance` platform users or enabling Super Admin UI writes in Stage 4, replace `is_platform_admin()` in tenant write policies (`organizations_insert_platform_admin`, `organizations_update_platform_admin`, `organizations_delete_platform_admin`) and any new Stage 4 write policies with a role-aware helper (e.g., permitting writes only for `platform_role in ('owner', 'admin')`), and scope `log_audit()` so `readonly` cannot forge arbitrary cross-org audit events.

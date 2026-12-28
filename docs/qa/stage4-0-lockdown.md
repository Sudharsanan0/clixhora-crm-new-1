# Independent QA & Security Review — Stage 4.0: Platform Role Lockdown

- **Module / Branch Tested:** `feature/platform-role-lockdown` at `e881a92` (commits `bcdf7fd`, `5c1be60`, `59e05a1`, `8af381b`, `e881a92`), PR #28 ([Sudharsanan0/clixhora-crm-new-1#28](https://github.com/Sudharsanan0/clixhora-crm-new-1/pull/28))
- **QA Branch:** `qa/stage4-0-lockdown` (PR opened, **not** merged)
- **PR #28 Status Note:** GitHub reports PR #28 as `MERGED` at `2026-12-28T07:29:20Z` (`12:59:20 IST`, merge commit `02dc5f0f5d05b84c6ceaf59130fa991fef3f03e6`, local `origin/main` ref at `da3b0fa`). Review was conducted independently against `feature/platform-role-lockdown` (`e881a92`) locally only.
- **Step 0 — Migration Scope Check:**
  - `git diff --name-status origin/main..HEAD -- supabase/migrations/` → **1 file only:** `A supabase/migrations/20261228123000_platform_role_lockdown.sql`
  - `git diff --name-status origin/feature/platform-admin-backend..HEAD -- supabase/migrations/` → **1 file only:** `A supabase/migrations/20261228123000_platform_role_lockdown.sql`
  - Confirmed: **no** existing migrations were edited.
- **Review Date:** 2026-12-28 (`2026-12-28T13:25+05:30`)
- **Environment:** Windows, Docker Desktop + local Supabase CLI `v3.6.0` (`-x realtime,studio,imgproxy,logflare,vector,postgres-meta --ignore-health-check`), reset via `npx supabase db reset`, Deno tests via `denoland/deno:alpine`, live REST probes against `http://127.0.0.1:54321`. **Local only** (zero `--linked`, `--remote`, `db push`, `functions deploy`, or `secrets set`).

---

## 1. Test Counts Per File

### 1.1 pgTAP Database Suite (`npx supabase test db`) — **20 files, 604 / 604 passed**

| File | Owner / Stage | Run | Passed | Failed |
| --- | --- | ---: | ---: | ---: |
| `supabase/tests/00_rls_enabled.sql` | Stage 2 | 2 | 2 | 0 |
| `supabase/tests/01_privileges.sql` | Stage 2 | 4 | 4 | 0 |
| `supabase/tests/02_constraints.sql` | Stage 2 | 11 | 11 | 0 |
| `supabase/tests/03_seed.sql` | Stage 2 | 6 | 6 | 0 |
| `supabase/tests/10_rls_privileges_and_roles.sql` | Stage 3A Part 1 (updated in `5c1be60`) | 27 | 27 | 0 |
| `supabase/tests/10_rls_tenant_isolation.sql` | Stage 3A Part 1 (updated in `5c1be60`) | 38 | 38 | 0 |
| `supabase/tests/11_auth_backend.sql` | Stage 3A Part 2 | 34 | 34 | 0 |
| `supabase/tests/12_membership_protection.sql` | Stage 3B | 21 | 21 | 0 |
| `supabase/tests/13_owner_check_guard.sql` | Stage 3B Guard | 22 | 22 | 0 |
| `supabase/tests/14_platform_admin.sql` | Stage 3B-3 | 34 | 34 | 0 |
| `supabase/tests/15_platform_role_lockdown.sql` | **Stage 4.0 (Dev)** | 44 | 44 | 0 |
| `supabase/tests/qa_m3_1_adversarial.sql` | QA Stage 3A Part 1 (updated in `5c1be60`) | 83 | 83 | 0 |
| `supabase/tests/qa_m3_1_persona_matrix.sql` | QA Stage 3A Part 1 | 66 | 66 | 0 |
| `supabase/tests/qa_m3_2_auth_backend.sql` | QA Stage 3A Part 2 | 27 | 27 | 0 |
| `supabase/tests/qa_m3_2b_retest.sql` | QA Stage 3A Part 2 Retest 1 | 19 | 19 | 0 |
| `supabase/tests/qa_m3_2c_retest2.sql` | QA Stage 3A Part 2 Retest 2 | 6 | 6 | 0 |
| `supabase/tests/qa_m3b_guard_retest.sql` | QA Stage 3B Guard | 36 | 36 | 0 |
| `supabase/tests/qa_m3b_membership_protection.sql` | QA Stage 3B | 24 | 24 | 0 |
| `supabase/tests/qa_m3b3_platform_admin.sql` | QA Stage 3B-3 (updated in `e881a92`) | 30 | 30 | 0 |
| `supabase/tests/qa_m4_0_lockdown.sql` | **QA Stage 4.0 (New)** | 70 | 70 | 0 |
| **Total pgTAP** | | **604** | **604** | **0** |

### 1.2 Edge Function Deno Suite (`denoland/deno:alpine`) — **5 files, 34 / 34 passed**

| File | Run | Passed | Failed |
| --- | ---: | ---: | ---: |
| `supabase/functions/invite-employee/handler_test.ts` | 17 | 17 | 0 |
| `supabase/functions/invite-employee/qa_invite_employee.test.ts` | 5 | 5 | 0 |
| `supabase/functions/invite-employee/qa_invite_employee_3b.test.ts` | 4 | 4 | 0 |
| `supabase/functions/invite-employee/qa_invite_employee_retest.test.ts` | 4 | 4 | 0 |
| `supabase/functions/invite-employee/qa_invite_employee_retest2.test.ts` | 4 | 4 | 0 |
| **Total Deno** | **34** | **34** | **0** |

### 1.3 Lint, Build, Vitest & Playwright E2E

| Suite | Command | Per-File / Detail | Passed | Failed |
| --- | --- | --- | ---: | ---: |
| Linter | `npm run lint` (`oxlint`) | 89 files, 116 rules | 0 errs, 0 warns | 0 |
| Build | `npm run build` (`tsc -b && vite build`) | 2,329 modules (`36.79s`) | PASS | 0 |
| Vitest | `npm run test` (`vitest run`) | 7 files: `stage3b1.qa.test.tsx` (21*), `LoginPage.test.tsx` (16), `LandingPage.test.tsx` (2), `PortalLayout.test.tsx` (6), `ConfigurationErrorPage.test.tsx` (2), `supabase.test.ts` (3), `navigation.test.ts` (4) | **54** | **0** |
| Playwright E2E | *(not run)* | Zero `src/` or `tests/e2e/` files changed on `feature/platform-role-lockdown`; last green baseline on Stage 3B-3 was 27/27. | N/A | N/A |

*\*Note: During the initial Vitest run running concurrently with `supabase db reset`, `src/components/auth/stage3b1.qa.test.tsx` had 1 lazy-load timeout (`?next=https://evil.com`, `13,688ms` vs container CPU contention). Re-running `npx vitest run src/components/auth/stage3b1.qa.test.tsx` immediately after DB reset finished passed **21 / 21**.*

---

## 2. Line-by-Line Review of Changed Old Assertions (`5c1be60` + `e881a92`)

Every single modified old assertion across both commits was checked line by line against PR #28's description. **Zero assertions were weakened.**

### 2.1 Commit `5c1be60` (`test: log_audit no longer callable by clients (senior-approved 2026-12-28)`)

| File & Lines | Plan Δ | Listed in PR #28? | Old Assertion | New Assertion(s) | Verdict | Internal-Guard Reset-Role Coverage? |
| --- | --- | --- | --- | --- | --- | --- |
| `10_rls_privileges_and_roles.sql:156-188` | `26 → 27` | Yes | `lives_ok(log_audit('...01', 'member.invited', ...))` as `authenticated` | `throws_ok(..., '42501')` as `authenticated` **+** `reset role` + matching JWT claims + `lives_ok(...)` + `set local role authenticated` | **STRICTER** | **Yes** (`reset role` + `aal1` claims) |
| `10_rls_tenant_isolation.sql:119-123` | `37 → 38` | Yes | `is_empty(delete from public.organizations where id = '...02' returning 1)` | `throws_ok(delete from public.organizations where id = '...02', '42501', ...)` | **STRICTER** (grant denial replaces 0-row filter; see Low Finding #2 for comment typo) | N/A (table privilege revoked) |
| `10_rls_tenant_isolation.sql:273-284` | *(same +1 above)* | Yes | `throws_ok(log_audit('...02', 'fake', ...), 'P0001')` as `authenticated` | `throws_ok(..., '42501')` as `authenticated` **+** `reset role` + matching JWT claims + `throws_ok(..., 'P0001')` + `set local role authenticated` | **STRICTER** | **Yes** (`reset role` + `aal1` claims) |
| `qa_m3_1_adversarial.sql:377-388` | `79 → 83` | Yes | `throws_ok(log_audit('...02', 'rogue', ...), 'P0001')` as `authenticated` | `throws_ok(..., '42501')` as `authenticated` **+** `reset role` + matching JWT claims + `throws_ok(..., 'P0001')` + `set local role authenticated` | **STRICTER** | **Yes** (`reset role` + `aal1` claims) |
| `qa_m3_1_adversarial.sql:390-401` | *(incl. in +4)* | Yes | `throws_ok(log_audit(null, 'platform.hack', ...), 'P0001')` as `authenticated` | `throws_ok(..., '42501')` as `authenticated` **+** `reset role` + matching JWT claims + `throws_ok(..., 'P0001')` + `set local role authenticated` | **STRICTER** | **Yes** (`reset role` + `aal1` claims) |
| `qa_m3_1_adversarial.sql:514-525` | *(incl. in +4)* | Yes | `throws_ok(log_audit('...01', 'ghost', ...), 'P0001')` as `authenticated` | `throws_ok(..., '42501')` as `authenticated` **+** `reset role` + matching JWT claims + `throws_ok(..., 'P0001')` + `set local role authenticated` | **STRICTER** | **Yes** (`reset role` + `aal1` claims) |
| `qa_m3_1_adversarial.sql:541-552` | *(incl. in +4)* | Yes | `lives_ok(log_audit(null, 'platform.check', ...))` as `authenticated` (`aal2`) | `throws_ok(..., '42501')` as `authenticated` **+** `reset role` + matching `aal2` JWT claims + `lives_ok(...)` + `set local role authenticated` | **STRICTER** | **Yes** (`reset role` + `aal2` claims) |

### 2.2 Commit `e881a92` (`test(qa): readonly platform user is now denied writes (senior-approved)`)

| File & Lines | Plan Δ | Listed in PR #28? | Old Assertion | New Assertion(s) | Verdict | Internal-Guard Reset-Role Coverage? |
| --- | --- | --- | --- | --- | --- | --- |
| `qa_m3b3_platform_admin.sql:77-91` | `27 → 30` | **No (Medium Finding #1)** | `throws_ok(log_audit(null, 'qa.forged', ...), 'P0001')` as `authenticated` (org owner `aal2`) | `throws_ok(..., '42501')` as `authenticated` **+** `reset role` + matching `aal2` JWT claims + `throws_ok(..., 'P0001')` + `set local role authenticated` | **STRICTER** | **Yes** (`reset role` + `aal2` claims) |
| `qa_m3b3_platform_admin.sql:139-147` | *(incl. in +3)* | **No (Medium Finding #1)** | `lives_ok(insert into public.organizations ... '2222...2299' ...)` (`readonly` `aal2`) | `throws_ok(insert into public.organizations ... '2222...2299' ..., '42501', null, ...)` | **STRICTER** (closes Stage 4 demo hole) | N/A |
| `qa_m3b3_platform_admin.sql:149-159` | *(incl. in +3)* | **No (Medium Finding #1)** | `lives_ok(update public.organizations ... where id = '2222...2299')` (`readonly` `aal2`) | `is_empty(update public.organizations set name = 'Readonly Renamed Org' where id = '11111111-1111-4111-8111-111111111101' returning 1)` (existing row targeted) | **STRICTER** (closes Stage 4 demo hole) | N/A |
| `qa_m3b3_platform_admin.sql:161-169` | *(incl. in +3)* | **No (Medium Finding #1)** | `lives_ok(delete from public.organizations where id = '2222...2299')` (`readonly` `aal2`) | `throws_ok(delete from public.organizations where id = '11111111-1111-4111-8111-111111111101', '42501', null, ...)` | **STRICTER** (closes Stage 4 demo hole) | N/A |
| `qa_m3b3_platform_admin.sql:171-176` | *(incl. in +3)* | **No (Medium Finding #1)** | `lives_ok(select public.log_audit('1111...1101', 'qa.readonly_write', ...))` (`readonly` `aal2`) | `throws_ok(select public.log_audit('1111...1101', 'qa.readonly_write', ...), '42501', null, ...)` | **STRICTER** (closes Stage 4 demo hole) | Internal `log_audit` via `platform_list_organizations()` verified in `qa_m4_0_lockdown.sql` tests 69-70 |

*(Note: Line 137 `select is(public.is_platform_admin(), true, ...)` for `readonly` + `aal2` remained unchanged.)*

---

## 3. Requirement Verification Table (Step 3)

| Requirement | Status | Evidence (Source & Live Catalog / Runtime) |
| --- | --- | --- |
| `is_platform_writer()` requires `aal2` + `platform_users` row + `platform_role in ('owner', 'admin')` | **PASS** | `supabase/migrations/20261228123000_platform_role_lockdown.sql:12-29`: `SECURITY DEFINER`, `STABLE`, `set search_path = ''`, calls `public.is_platform_admin()` (`auth.uid() is not null` + `coalesce(auth.jwt() ->> 'aal', '') = 'aal2'` + `platform_users` row) AND checks `pu.platform_role in ('owner', 'admin')`. Live `\df+`: `definer`, `stable`, `postgres=X/postgres`, `service_role=X/postgres`, `authenticated=X/postgres` (`anon` lacks EXECUTE). Verified in `15_platform_role_lockdown.sql` and `qa_m4_0_lockdown.sql`. |
| `organizations` INSERT and UPDATE policies use `is_platform_writer()` | **PASS** | `20261228123000_platform_role_lockdown.sql:35-50`. Live `pg_policies` on `public.organizations` returns **exactly 3 rows**: `organizations_select_member_or_platform_admin` (`SELECT`, `qual: (is_member(id) OR is_platform_admin())`), `organizations_insert_platform_writer` (`INSERT`, `with_check: is_platform_writer()`), `organizations_update_platform_writer` (`UPDATE`, `qual: is_platform_writer()`, `with_check: is_platform_writer()`). |
| No `DELETE` policy, and no `DELETE` grant for `anon`/`authenticated` | **PASS** | `20261228123000_platform_role_lockdown.sql:37, 52`. Live `pg_policies`: zero `DELETE` or `ALL` policies. Live `information_schema.role_table_grants`: `authenticated` has `INSERT`, `SELECT`, `UPDATE` only; `anon` and `PUBLIC` have zero privileges. Live REST `DELETE /rest/v1/organizations?id=eq.11111111-1111-4111-8111-111111111101` as authenticated returned **`403` (`42501 permission denied for table organizations`)**. |
| `log_audit` is not executable by `public`/`anon`/`authenticated`, while all real flows still write audit rows | **PASS** | `20261228123000_platform_role_lockdown.sql:58`. Live `has_function_privilege`: `public = f`, `anon = f`, `authenticated = f`. Live `\df+`: `postgres=X/postgres`, `service_role=X/postgres`. Live REST `POST /rest/v1/rpc/log_audit` as authenticated returned **`403` (`42501 permission denied for function log_audit`)** (control `POST /rest/v1/rpc/is_platform_writer` with same JWT returned `200 false`). Real flows confirmed writing audit rows: `platform_list_organizations()` (`15_platform_role_lockdown.sql` tests 38–39 & `qa_m4_0_lockdown.sql` tests 69–70), `create_organization_with_owner()` (tests 40–41), `activate_my_invitation()` (tests 42–43), `create_invited_membership()` (test 44). |
| `readonly` / `support` / `finance` can still `SELECT organizations` with `aal2` and NOT with `aal1` | **PASS** | Verified for all 3 roles in `qa_m4_0_lockdown.sql`: with `aal2` each reads all `2` seeded organizations (tests 11, 19, 27); with `aal1` each returns `0` rows (tests 34, 36, 38). |

---

## 4. Adversarial Tests Added (`supabase/tests/qa_m4_0_lockdown.sql` — 70 / 70 Passed)

| Area | Checks Covered | Result |
| --- | --- | --- |
| Metadata, grants & policies (Tests 1–8) | `is_platform_writer()` flags/grants, `log_audit()` revoked from `public`/`anon`/`authenticated`, `organizations` lacks `DELETE` grant, exactly 3 policies on `organizations`, `INSERT`/`UPDATE` use `is_platform_writer()`, no `DELETE`/`ALL` policy | **8 / 8 PASS** |
| `readonly` + `aal2` (Tests 9–16) | `is_platform_admin()` true, `is_platform_writer()` false, `SELECT` = 2, `INSERT` `42501`, `UPDATE` name empty, `UPDATE status = 'deactivated'` empty, `DELETE` `42501`, direct `log_audit` `42501` | **8 / 8 PASS** |
| `support` + `aal2` (Tests 17–24) | Same full matrix as above | **8 / 8 PASS** |
| `finance` + `aal2` (Tests 25–32) | Same full matrix as above | **8 / 8 PASS** |
| `readonly`/`support`/`finance` + `aal1` (Tests 33–38) | `is_platform_writer()` false and `SELECT organizations` empty for all 3 roles | **6 / 6 PASS** |
| `owner`/`admin` + `aal1` & missing `aal` (Tests 39–52) | `owner`/`admin` with `aal1`: `SELECT` empty, `INSERT` `42501`, `UPDATE` name empty, `UPDATE status = 'deactivated'` empty, `DELETE` `42501`; `owner` without `aal` key: `is_platform_writer()` false, `INSERT` `42501` | **14 / 14 PASS** |
| Non-platform org owner + `aal2` (Tests 53–60) | Cannot `INSERT`, `UPDATE` own org name, set own org `status = 'deactivated'`, or `DELETE` own org; **no other policy on `public.organizations` lets them update it** (`pg_policies` has only 3 policies); verified `Test Realty` remained `('Test Realty', 'active')` | **8 / 8 PASS** |
| Platform writers (`owner`/`admin` + `aal2`) (Tests 61–66) | Both can `INSERT` and `UPDATE ... SET status = 'deactivated'`, both denied `DELETE` (`42501`) | **6 / 6 PASS** |
| `anon` + non-writer RPC audit trail (Tests 67–70) | `anon` denied `is_platform_writer()` (`42501`) and `log_audit()` (`42501`); `readonly` + `aal2` can still run `platform_list_organizations()` and writes exactly 1 audit row | **4 / 4 PASS** |

### Live REST RPC Probes (`http://127.0.0.1:54321`, temporary user created and deleted)

| Probe | Status & Body |
| --- | --- |
| `POST /rest/v1/rpc/is_platform_writer` (control) | `200 false` |
| `POST /rest/v1/rpc/log_audit` | `403 {"code":"42501","details":null,"hint":null,"message":"permission denied for function log_audit"}` |
| `DELETE /rest/v1/organizations?id=eq.11111111-1111-4111-8111-111111111101` | `403 {"code":"42501","details":null,"hint":"Grant the required privileges to the current role with: GRANT DELETE ON public.organizations TO authenticated;","message":"permission denied for table organizations"}` |
| Temp user cleanup (`DELETE /auth/v1/admin/users/:id`) | `200` |

---

## 5. Findings

**Blocking Security Findings: None (0 Critical, 0 High).**

| # | Severity | Area | Finding & Remediation |
| --- | --- | --- | --- |
| 1 | **Medium** | Governance / PR Documentation | PR #28's description listed every changed assertion in commit `5c1be60`, but **omitted** the 5 changed assertions in commit `e881a92` (`supabase/tests/qa_m3b3_platform_admin.sql`, `plan 27 → 30`). Additionally, PR #28 was merged at `2026-12-28T07:29:20Z` before this independent QA review finished. All 5 changes in `e881a92` were independently verified as **stricter** (zero weakening). *Action:* Update PR #28's description/comment to record the `e881a92` assertion changes and wait for QA sign-off before merging future security PRs. Target date: **2026-12-29**. |
| 2 | **Low** | Test Comment | `supabase/tests/10_rls_tenant_isolation.sql:119` (added in `5c1be60`) reads `-- Changed 2026-12-28 per senior decision: log_audit is internal-only (QA 3B-3 Stage 4 condition)` above the `delete from public.organizations` assertion; it should reference the `organizations` `DELETE` revocation. Target date: next test-touch PR. |
| 3 | **Low** | Test Descriptions | `supabase/tests/10_rls_privileges_and_roles.sql:170` and `supabase/tests/qa_m3_1_adversarial.sql:544` retain `"can call log_audit..."` in the test description alongside `"(direct call denied)"`, even though the assertions correctly expect `42501`. Target date: next test-touch PR. |

### Informational Design Notes (Not Defects)
- **Can an org owner update their own `organizations` row via any other policy?** **No.** `pg_policies` contains only 3 policies on `public.organizations`, and the single `UPDATE` policy (`organizations_update_platform_writer`) requires `public.is_platform_writer()`. If tenant self-service workspace rename is introduced later, expose a narrow `SECURITY DEFINER` RPC restricted to non-privileged columns (never `status`, `type`, or `trial_ends_at`).
- **`service_role` retains `EXECUTE` on `public.log_audit(...)`:** `revoke all ... from public, anon, authenticated` leaves `service_role=X/postgres`. `log_audit()` still checks `auth.uid() is not null` + `is_member`/`is_platform_admin`, so unauthenticated/service calls without JWT claims fail cleanly.
- **`readonly`/`support`/`finance` inside `SECURITY DEFINER` callers of `log_audit()`:** Intended — `log_audit()` checks `is_platform_admin()` (not `is_platform_writer()`), so `platform_list_organizations()` can still record its audit entry for non-writer platform staff while direct client calls are blocked.

---

## 6. Break-It Proof (`is_platform_writer()` ignoring `platform_role`)

1. **Temporary mutation applied in local PostgreSQL (`supabase_db_clixhora-crm`):** Replaced `public.is_platform_writer()` body with `select public.is_platform_admin();` (dropping the `platform_role in ('owner', 'admin')` check).
2. **Test result (`npx supabase test db`):** **`Result: FAIL` (`BREAKIT_EXIT=1`) — 27 subtests failed across 3 files:**
   - `supabase/tests/15_platform_role_lockdown.sql`: **9 / 44 failed** (tests `7, 9-10, 12-14, 16-18` — `readonly`, `support`, and `finance` all passed `is_platform_writer()`, inserted orgs, and updated orgs)
   - `supabase/tests/qa_m3b3_platform_admin.sql`: **3 / 30 failed** (tests `19-20, 23` — `readonly` inserted and updated `organizations`, inflating org count to 3)
   - `supabase/tests/qa_m4_0_lockdown.sql`: **15 / 70 failed** (tests `10, 12-14, 18-22, 26-30, 60` — all three non-writer roles wrote/deactivated `organizations` and mutated `Test Realty` to `('QA4 Readonly Hack', 'deactivated')`)
3. **Revert & re-verification:** Restored exact original `public.is_platform_writer()` definition from `20261228123000_platform_role_lockdown.sql`, verified with `pg_get_functiondef`, and re-ran `npx supabase test db`: **`Files=20, Tests=604, Result: PASS` (`REVERT_EXIT=0`)**.

---

## 7. Decision

- **Decision:** **`PASS WITH CONDITIONS`**
  - **Technical / Security Verdict:** All platform role lockdown controls, `organizations` write/delete restrictions, `log_audit()` revocation, real-flow audit logging, break-it detection, and changed assertions pass independently with **0 Critical** and **0 High** findings.
  - **Open Conditions (non-blocking for code correctness):**
    1. *(Medium — target 2026-12-29)* Record the `e881a92` assertion changes in PR #28's description/notes and follow the merge-after-QA gate on future security PRs.
    2. *(Low — next test-touch PR)* Fix the copy-pasted comment at `10_rls_tenant_isolation.sql:119` and clarify the two `"(direct call denied)"` test titles.

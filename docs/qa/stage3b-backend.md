# Independent QA & Security Review — Stage 3B Backend: Membership Protection

- **Commit / Branch Tested:** `qa/stage3b-backend` branched from `main` at `548669d572c28d3f1c34ac685fb46d76f9fc3a0b` (`548669d`, including Stage 3B PR #20 merge `07ba296` — commits `950fc1c`, `a1f1da0`, `e38b01c`)
- **Stage 3B Scope Diff Checked (`git diff 937a663..07ba296 --stat`):**
  - `4 files changed, 792 insertions(+), 4 deletions(-)`
  - `M supabase/functions/invite-employee/handler.ts`
  - `M supabase/functions/invite-employee/handler_test.ts`
  - `A supabase/migrations/20261219120000_membership_protection.sql`
  - `A supabase/tests/12_membership_protection.sql`
  - Confirmed: **only** one new migration (`20261219120000_membership_protection.sql`) was added; zero existing migrations were edited.
- **Review Date:** 2026-12-26 (`2026-12-26T11:18+05:30`)
- **Environment:** Windows, Docker Desktop + local Supabase CLI `v3.6.0` (started with `-x realtime,studio,imgproxy,logflare,vector,postgres-meta --ignore-health-check`), Deno tests executed via Docker `denoland/deno:alpine` (`deno test --no-lock --allow-env supabase/functions/`). All checks ran **locally only** (zero `--linked`, `--remote`, `db push`, `functions deploy`, or `secrets set`).

---

## 1. Test Counts Per File

### 1.1 pgTAP Database Suite (`npx supabase test db`) — **14 files, 362 / 362 passed**

| File | Origin | Run | Passed | Failed |
| --- | --- | ---: | ---: | ---: |
| `supabase/tests/00_rls_enabled.sql` | Stage 2 | 2 | 2 | 0 |
| `supabase/tests/01_privileges.sql` | Stage 2 | 4 | 4 | 0 |
| `supabase/tests/02_constraints.sql` | Stage 2 | 11 | 11 | 0 |
| `supabase/tests/03_seed.sql` | Stage 2 | 6 | 6 | 0 |
| `supabase/tests/10_rls_privileges_and_roles.sql` | Stage 3A Part 1 | 26 | 26 | 0 |
| `supabase/tests/10_rls_tenant_isolation.sql` | Stage 3A Part 1 | 37 | 37 | 0 |
| `supabase/tests/11_auth_backend.sql` | Stage 3A Part 2 | 34 | 34 | 0 |
| `supabase/tests/12_membership_protection.sql` | **Stage 3B (Dev)** | 21 | 21 | 0 |
| `supabase/tests/qa_m3_1_adversarial.sql` | QA Stage 3A Part 1 | 79 | 79 | 0 |
| `supabase/tests/qa_m3_1_persona_matrix.sql` | QA Stage 3A Part 1 | 66 | 66 | 0 |
| `supabase/tests/qa_m3_2_auth_backend.sql` | QA Stage 3A Part 2 | 27 | 27 | 0 |
| `supabase/tests/qa_m3_2b_retest.sql` | QA Stage 3A Part 2 Retest 1 | 19 | 19 | 0 |
| `supabase/tests/qa_m3_2c_retest2.sql` | QA Stage 3A Part 2 Retest 2 | 6 | 6 | 0 |
| `supabase/tests/qa_m3b_membership_protection.sql` | **QA Stage 3B (New)** | 24 | 24 | 0 |
| **Total pgTAP** | | **362** | **362** | **0** |

### 1.2 Edge Function Deno Suite (`denoland/deno:alpine`) — **5 files, 34 / 34 passed**

| File | Origin | Run | Passed | Failed |
| --- | --- | ---: | ---: | ---: |
| `supabase/functions/invite-employee/handler_test.ts` | Stage 3A / **Stage 3B (Dev)** | 17 | 17 | 0 |
| `supabase/functions/invite-employee/qa_invite_employee.test.ts` | QA Stage 3A Part 2 | 5 | 5 | 0 |
| `supabase/functions/invite-employee/qa_invite_employee_retest.test.ts` | QA Stage 3A Part 2 Retest 1 | 4 | 4 | 0 |
| `supabase/functions/invite-employee/qa_invite_employee_retest2.test.ts` | QA Stage 3A Part 2 Retest 2 | 4 | 4 | 0 |
| `supabase/functions/invite-employee/qa_invite_employee_3b.test.ts` | **QA Stage 3B (New)** | 4 | 4 | 0 |
| **Total Deno** | | **34** | **34** | **0** |

### 1.3 Frontend Build, Lint & Unit Tests — **All Passed**

| Check | Command | Scope / Files | Result |
| --- | --- | --- | --- |
| Production build | `npm run build` (`tsc -b && vite build`) | 2,278 modules | **PASS** (0 errors) |
| Linter | `npm run lint` (`oxlint`) | 77 files, 116 rules | **PASS** (0 warnings, 0 errors) |
| Unit tests | `npm run test` (`vitest run`) | 5 files (`PortalLayout.test.tsx`: 5, `LandingPage.test.tsx`: 2, `supabase.test.ts`: 3, `LoginPage.test.tsx`: 6, `navigation.test.ts`: 4) | **PASS** (20 / 20 passed) |

---

## 2. Requirement Verification Table

| Requirement | Status | File:Line Evidence & Notes |
| --- | --- | --- |
| **Function hardening (`20261219120000_membership_protection.sql`):** Every new function is `SECURITY DEFINER`, sets `search_path = ''`, revokes from `public, anon, authenticated`, minimal grants; pending-invite role-update RPC executable by `service_role` ONLY | **PARTIAL** | - `is_org_owner(uuid)` (`L10-L31`): `SECURITY DEFINER`, `set search_path = ''`, `REVOKE ALL FROM public, anon, authenticated`, `GRANT EXECUTE TO authenticated, service_role`.<br>- `org_has_other_active_owner(uuid, uuid)` (`L38-L64`): `SECURITY DEFINER`, `set search_path = ''`, `REVOKE ALL FROM public, anon, authenticated`, **granted to `authenticated, service_role` (`L64`) without tenant-membership guard** (see **Finding #1**).<br>- `protect_membership_owner_and_identity()` (`L73-L135`): `set search_path = ''`, `REVOKE ALL FROM public, anon, authenticated`, **intentionally `SECURITY INVOKER`** (`L67-L68, L73-L77`) so `current_user = 'authenticated'` distinguishes client calls from `service_role`/`postgres`.<br>- `protect_last_org_owner_on_delete()` (`L147-L180`): `SECURITY DEFINER`, `set search_path = ''`, `REVOKE ALL FROM public, anon, authenticated`.<br>- `update_invited_membership_role(...)` (`L187-L299`): `SECURITY DEFINER`, `set search_path = ''`, `REVOKE ALL FROM public, anon, authenticated`, `GRANT EXECUTE ... TO service_role` ONLY (`L298-L299`). Verified blocked for `anon` and `authenticated` (even org owner) in `qa_m3b_membership_protection.sql`. |
| **Owner protection:** Admin cannot assign `'owner'`; cannot change, demote, or deactivate owner; last active owner cannot be removed or demoted (including by owner themselves) | **FIXED** | `protect_membership_owner_and_identity()` (`L88-L93` INSERT `'owner'` guard, `L110-L129` UPDATE promotion/modification/last-owner guard using `pg_advisory_xact_lock` in `org_has_other_active_owner` `L48`); `protect_last_org_owner_on_delete()` (`L147-L185`) blocks deleting the last active owner while allowing `ON DELETE CASCADE` when the parent `organizations` row is deleted (`L165-L170`). Self-demotion/self-deactivation is also blocked by `guard_membership_update()` (`20261214174500_rls_tenant_isolation.sql:198-216`). Two-owner sequential/separate-session demotion verified in `12_membership_protection.sql`, `qa_m3b_membership_protection.sql`, and two-session `psql` check. `update_invited_membership_role()` (`L219-L221`) also rejects `'owner'`. |
| **Identity immutability on `UPDATE`:** `organization_memberships.user_id` and `organization_id` cannot change for anyone (owner included) | **FIXED** | Enforced for all roles (employees, org admins, owners, platform admins, `service_role`) in `protect_membership_owner_and_identity()` (`L99-L103`) and redundantly in `guard_membership_update()` (`20261214174500_rls_tenant_isolation.sql:200-203`). Tested for org admin, org owner, and `service_role` in `12_membership_protection.sql` and `qa_m3b_membership_protection.sql`. |
| **`invite-employee` (`handler.ts`):** Re-invite of `'invited'` member with new role updates `role_id` & `portal_type` atomically with audit row; active member -> `409`; messages generic; CORS allowlist unchanged | **FIXED** | `handler.ts:341-409`: `'invited'` check (`L342`), cross-org/invalid/`'owner'`/`portalType` mismatch validation (`L241-L246`, `L295-L312`) before any auth/membership mutation, atomic `update_invited_membership_role` RPC call (`L353-L376`) updating `role_id` & `portal_type` + writing `member.invite_updated` to `audit_logs` (`20261219120000_membership_protection.sql:255-293`), followed by `anonClient.auth.signInWithOtp` (`L379-L386`). Active (and deactivated) status returns `409` `{ error: MSG_ALREADY_MEMBER }` (`L342-L344`). Messages (`L11-L13`) and `DEFAULT_ALLOWED_ORIGINS` / `buildCorsHeaders` (`L5-L65`) unchanged. Minor boundary behavior noted in **Finding #2**. |
| **Ownership-transfer path:** Works with `>= 1` owner at all times, or report absence | **NONE (2-step only)** | No dedicated `transfer_ownership` RPC exists. Transfer works cleanly via two steps: (1) active owner promotes another active member to `'owner'` (`portal_type = 'admin'`), then (2) that second owner demotes the original owner (self-demotion is blocked by `guard_membership_update`). At zero points can an organization have 0 active owners. |
| **No regression:** Stage 2, Stage 3A Part 1, Stage 3A Part 2 (and all prior QA suites) still pass | **FIXED** | All 14 pgTAP suites (362 tests), all 5 Deno test suites (34 tests), all 5 Vitest suites (20 tests), `oxlint`, and `vite build` pass after Stage 3B changes. Secret scan (`git grep -n -i "sb_secret\|service_role\|eyJ\|password"`) shows zero committed secrets. |

---

## 3. Adversarial Tests Added & Live Two-Session Check

1. **`supabase/tests/qa_m3b_membership_protection.sql` (24 pgTAP assertions — all 24 passed):**
   - Academy admin cross-tenant `INSERT` of owner, `UPDATE` demotion, or deactivation of Realty owner -> denied (`42501` / 0 rows).
   - Realty org admin self-promotion to `'owner'` via `UPDATE` -> denied (`P0001`).
   - Realty org admin assigning a role from another org (`academy_only_custom`) to self or teammate -> denied.
   - `user_id` and `organization_id` mutation blocked for org admin, org owner (self), AND `service_role`.
   - Two-owner scenario in one transaction: Owner A cannot self-demote (`P0001`), Owner A demotes Owner B (succeeds), demoted Owner B cannot demote Owner A (`P0001`), and `service_role` cannot demote the last active Owner A (`Organization must keep at least one active owner`), leaving 1 active owner.
   - Direct RPC calls to `update_invited_membership_role` by `authenticated` (even org owner) and `anon` -> `42501` permission denied.
   - `service_role` calls to `update_invited_membership_role` with another org's role, `'owner'`, or role/portal mismatch -> rejected (`P0001`), pending invite row unchanged.
   - All 5 new functions block `anon` `EXECUTE` and define `search_path = ""`.
2. **`supabase/functions/invite-employee/qa_invite_employee_3b.test.ts` (4 Deno tests — all 4 passed):**
   - Re-invite of an `'invited'` member with a role from another org -> `400` generic `"Unable to process invitation"`, 0 RPC/OTP calls, membership unchanged.
   - Re-invite of an `'invited'` member with `'owner'` or role/portal mismatch -> `400` generic error, membership unchanged.
   - Re-invite of an `'invited'` member with a new valid role (`admin` / `admin`) -> `201` `"Invitation sent"`, `update_invited_membership_role` called, `signInWithOtp` redirected to `/organization/accept-invite`.
   - Active member returns `409` `"This person already belongs to this workspace"` and disallowed CORS origin (`https://evil.example`) receives `403` with no `Access-Control-Allow-Origin` and `Vary: Origin`.
3. **Separate Postgres session check (via `docker exec ... psql`):**
   - Session 1 (Owner A) demoted Owner B (`UPDATE 1; COMMIT`).
   - Session 2 (demoted Owner B in a fresh transaction) attempted to demote Owner A -> `ERROR: Forbidden: only an organization owner may modify an owner membership` (`ROLLBACK`), preserving Owner A as `'owner'`.
   - Session 3 (Academy user / unrelated `authenticated` session) executed `SELECT public.org_has_other_active_owner(<realty_org_id>, null)` -> returned `t` (confirmed **Finding #1**).

---

## 4. Bugs & Security Findings

### Finding #1 — Medium: `org_has_other_active_owner(p_org, p_exclude_id)` is `SECURITY DEFINER`, granted to `authenticated`, and lacks a tenant/trigger guard
- **Location:** `supabase/migrations/20261219120000_membership_protection.sql:38-64`
- **Steps to Reproduce:**
  1. Authenticate as any user (e.g., an Academy admin or a user with zero organization memberships) with Postgres role `authenticated`.
  2. Call `SELECT public.org_has_other_active_owner('<target_realty_org_uuid>', null);` (or invoke `/rest/v1/rpc/org_has_other_active_owner`).
- **Expected:** Cross-tenant/unprivileged `authenticated` users cannot probe another tenant's active-owner status or acquire another organization's advisory lock (`'org_owner:' || p_org::text`).
- **Actual:** Executed live against `supabase_db_clixhora-crm` (`Session 3`) and returned `t` without verifying `is_member(p_org)`, `is_org_owner(p_org)`, or trigger context (`pg_trigger_depth() > 0`). (Does not leak PII/rows or grant write escalation, hence **Medium**.)

### Finding #2 — Low: Re-invite role update commits before `signInWithOtp` sends email
- **Location:** `supabase/functions/invite-employee/handler.ts:352-387`
- **Steps to Reproduce:**
  1. Admin re-invites a pending `'invited'` member with a different `roleKey` (e.g., `sales_executive` -> `manager`).
  2. `update_invited_membership_role` commits the updated `role_id`, `portal_type`, and `member.invite_updated` `audit_logs` row.
  3. GoTrue `anonClient.auth.signInWithOtp` then fails (e.g., `429` rate limit).
- **Expected / Actual:** DB mutation and audit log remain atomic with each other, while the Edge Function returns `500` (`"Unable to process invitation"`) with the role change already persisted (if the user verifies an earlier email link, they join under the newly saved role). Retrying the same request afterwards resends the OTP (`roleChanged === false`). Inherent to calling GoTrue after Postgres RPC; recorded as **Low**.

---

## 5. Break-It Proof (Trigger Disable / Revert)

Note: Both `trg_organization_memberships_protect_owner` (`20261219120000_membership_protection.sql:137-140`) and `trg_organization_memberships_guard_self_update` (`20261214174500_rls_tenant_isolation.sql:221-224`) enforce `new.organization_id is distinct from old.organization_id or new.user_id is distinct from old.user_id`.

1. **Step A — Temporarily disabled ONLY `trg_organization_memberships_protect_owner`:**
   - Verified `tgenabled = D` on `trg_organization_memberships_protect_owner` while `trg_organization_memberships_guard_self_update` stayed `O`.
   - `npx supabase test db` failed:
     - `12_membership_protection.sql`: **9 / 21 failed** (tests `2-5, 8-12`: owner protection checks)
     - `qa_m3b_membership_protection.sql`: **3 / 24 failed** (tests `14-16`: two-owner / last-owner checks)
     - `user_id` / `organization_id` tests still passed due to `trg_organization_memberships_guard_self_update`.
2. **Step B — Temporarily ALSO disabled `trg_organization_memberships_guard_self_update` (full `user_id`/`organization_id` lock removal):**
   - `npx supabase test db` failed **24 subtests across 4 files**:
     - `10_rls_privileges_and_roles.sql`: **1 / 26 failed** (test `10`)
     - `12_membership_protection.sql`: **11 / 21 failed** (tests `2-12`, explicitly including test `6` `"Org admin cannot change user_id"` and test `7` `"Org admin cannot change organization_id"`)
     - `qa_m3_1_adversarial.sql`: **2 / 79 failed** (tests `1, 22`)
     - `qa_m3b_membership_protection.sql`: **10 / 24 failed** (tests `5-6, 8-12, 14-16`, explicitly including tests `8` `"Admin cannot change user_id"` — caught no exception, `9` `"Owner cannot change own user_id"`, `10` `"Owner cannot change own organization_id"`, `11` `"Even service_role cannot change user_id"`).
3. **Step C — Reverted both triggers (`ENABLE TRIGGER`) & re-verified:**
   - Confirmed all 5 triggers on `public.organization_memberships` show `tgenabled = O`.
   - Re-ran `npx supabase test db`: **`Files=14, Tests=362, Result: PASS`**.

---

## 6. Decision & Fix List

- **Decision:** **`PASS WITH CONDITIONS`** (0 Critical, 0 High, 1 Medium, 1 Low open)

### Recommended Fixes Before Final Hardening Sign-off
1. **Fix Finding #1 (Medium):** Guard `public.org_has_other_active_owner(p_org, p_exclude_id)` (`supabase/migrations/20261219120000_membership_protection.sql:47-48`) so direct `authenticated` RPC calls outside trigger context (`pg_trigger_depth() = 0 and current_user = 'authenticated'`) are rejected (`raise exception 'Forbidden'`), or require `public.is_org_owner(p_org)` when called directly by `authenticated`, preventing cross-tenant owner-status probing and cross-tenant advisory locks. Add a pgTAP assertion verifying an external `authenticated` user receives `P0001`/`42501` when calling `org_has_other_active_owner(other_org, null)`.
2. **Note Finding #2 (Low, optional):** In `supabase/functions/invite-employee/handler.ts:352-387`, optionally send a warning note or keep the current idempotent retry behavior documented for admins when GoTrue rate-limits OTP re-sends after a role update.

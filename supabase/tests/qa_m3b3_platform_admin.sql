begin;

create extension if not exists pgtap with schema extensions;
set local search_path = public, extensions, auth;

select plan(30);

-- ---------------------------------------------------------------------------
-- Fixtures (rolled back at end of transaction):
-- - QA PA Owner:    90000000-0000-4000-8000-000000000001 (platform_users: owner)
-- - QA PA Readonly: 90000000-0000-4000-8000-000000000002 (platform_users: readonly)
-- - QA Org Owner:   90000000-0000-4000-8000-000000000003 (active owner of Realty only)
-- - QA Plain User:  90000000-0000-4000-8000-000000000004 (no memberships, no platform row)
-- ---------------------------------------------------------------------------
insert into auth.users (
  instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
  raw_app_meta_data, raw_user_meta_data, created_at, updated_at
)
values
  (
    '00000000-0000-0000-0000-000000000000',
    '90000000-0000-4000-8000-000000000001',
    'authenticated', 'authenticated', 'qa3b3-pa-owner@clixhora.test', 'hash', now(),
    '{"provider":"email","providers":["email"]}'::jsonb, '{"full_name":"QA3B3 PA Owner"}'::jsonb, now(), now()
  ),
  (
    '00000000-0000-0000-0000-000000000000',
    '90000000-0000-4000-8000-000000000002',
    'authenticated', 'authenticated', 'qa3b3-pa-readonly@clixhora.test', 'hash', now(),
    '{"provider":"email","providers":["email"]}'::jsonb, '{"full_name":"QA3B3 PA Readonly"}'::jsonb, now(), now()
  ),
  (
    '00000000-0000-0000-0000-000000000000',
    '90000000-0000-4000-8000-000000000003',
    'authenticated', 'authenticated', 'qa3b3-org-owner@clixhora.test', 'hash', now(),
    '{"provider":"email","providers":["email"]}'::jsonb, '{"full_name":"QA3B3 Org Owner"}'::jsonb, now(), now()
  ),
  (
    '00000000-0000-0000-0000-000000000000',
    '90000000-0000-4000-8000-000000000004',
    'authenticated', 'authenticated', 'qa3b3-plain@clixhora.test', 'hash', now(),
    '{"provider":"email","providers":["email"]}'::jsonb, '{"full_name":"QA3B3 Plain"}'::jsonb, now(), now()
  );

insert into public.platform_users (user_id, platform_role)
values
  ('90000000-0000-4000-8000-000000000001', 'owner'),
  ('90000000-0000-4000-8000-000000000002', 'readonly');

insert into public.organization_memberships (organization_id, user_id, role_id, portal_type, status)
values (
  '11111111-1111-4111-8111-111111111101',
  '90000000-0000-4000-8000-000000000003',
  (select id from public.roles where organization_id = '11111111-1111-4111-8111-111111111101' and key = 'owner'),
  'admin', 'active'
);

-- ---------------------------------------------------------------------------
-- 1. Org owner with aal2 and NO platform_users row -> denied everywhere
-- ---------------------------------------------------------------------------
set local role authenticated;
set local request.jwt.claims = '{"sub":"90000000-0000-4000-8000-000000000003","role":"authenticated","aal":"aal2"}';

select is(public.is_platform_admin(), false, 'QA 3B3: Org owner with aal2 and no platform row is NOT platform admin');
select is((public.my_portal_access() ->> 'is_platform_user')::boolean, false, 'QA 3B3: Org owner my_portal_access hides other platform users');
select is_empty($$ select user_id from public.platform_users $$, 'QA 3B3: Org owner with aal2 sees 0 rows in platform_users');
select is(
  (select count(*)::int from public.organizations),
  1,
  'QA 3B3: Org owner with aal2 sees only own org (1 of 2)'
);
select throws_ok(
  $$ select * from public.platform_list_organizations() $$,
  '42501', 'Forbidden',
  'QA 3B3: Org owner with aal2 cannot call platform_list_organizations()'
);
-- Changed 2026-12-28 per senior decision: log_audit is internal-only
select throws_ok(
  $$ select public.log_audit(null, 'qa.forged', 'organization', null, null, null, 'forged') $$,
  '42501', null,
  'QA 3B3: Org owner with aal2 cannot write platform-wide audit logs (direct call denied)'
);
reset role;
set local request.jwt.claims = '{"sub":"90000000-0000-4000-8000-000000000003","role":"authenticated","aal":"aal2"}';
select throws_ok(
  $$ select public.log_audit(null, 'qa.forged', 'organization', null, null, null, 'forged') $$,
  'P0001', null,
  'QA 3B3: Org owner with aal2 cannot write platform-wide audit logs (SECURITY DEFINER internal check)'
);
set local role authenticated;
select throws_ok(
  $$ insert into public.organizations (name, slug, status) values ('Rogue Org', 'rogue-org-qa3b3', 'active') $$,
  '42501', null,
  'QA 3B3: Org owner with aal2 cannot INSERT into organizations'
);

-- ---------------------------------------------------------------------------
-- 2. Platform user with aal1 -> cannot read other orgs, cannot write, cannot call RPC
-- ---------------------------------------------------------------------------
set local request.jwt.claims = '{"sub":"90000000-0000-4000-8000-000000000001","role":"authenticated","aal":"aal1"}';

select is(public.is_platform_admin(), false, 'QA 3B3: Platform user with aal1 fails is_platform_admin()');
select is((public.my_portal_access() ->> 'is_platform_user')::boolean, true, 'QA 3B3: Platform user sees own is_platform_user = true before MFA step-up');
select is_empty($$ select id from public.organizations $$, 'QA 3B3: Platform user with aal1 reads 0 organizations');
select is_empty($$ select id from public.organization_memberships $$, 'QA 3B3: Platform user with aal1 reads 0 memberships');
select is_empty($$ select id from public.audit_logs $$, 'QA 3B3: Platform user with aal1 reads 0 audit_logs');
select is_empty($$ select user_id from public.platform_users $$, 'QA 3B3: Platform user with aal1 reads 0 platform_users');
select throws_ok(
  $$ select * from public.platform_list_organizations() $$,
  '42501', 'Forbidden',
  'QA 3B3: Platform user with aal1 cannot call platform_list_organizations()'
);

-- ---------------------------------------------------------------------------
-- 3. Platform user (aal2) cannot promote anyone or modify platform_users
-- ---------------------------------------------------------------------------
set local request.jwt.claims = '{"sub":"90000000-0000-4000-8000-000000000001","role":"authenticated","aal":"aal2"}';

select throws_ok(
  $$ insert into public.platform_users (user_id, platform_role) values ('90000000-0000-4000-8000-000000000004', 'owner') $$,
  '42501', null,
  'QA 3B3: Platform owner (aal2) cannot insert another user into platform_users'
);
select throws_ok(
  $$ update public.platform_users set platform_role = 'owner' where user_id = '90000000-0000-4000-8000-000000000002' $$,
  '42501', null,
  'QA 3B3: Platform owner (aal2) cannot elevate another platform_users role'
);

-- ---------------------------------------------------------------------------
-- 4. Report-only Stage 4 demonstration:
--    platform_role = 'readonly' with aal2 currently passes is_platform_admin(),
--    allowing INSERT / UPDATE / DELETE on organizations and cross-org log_audit()
-- ---------------------------------------------------------------------------
set local request.jwt.claims = '{"sub":"90000000-0000-4000-8000-000000000002","role":"authenticated","aal":"aal2"}';

select is(public.is_platform_admin(), true, 'QA 3B3 (Stage 4 High demo): readonly platform user with aal2 currently passes is_platform_admin()');

-- Changed 2026-12-28 per senior decision: Stage 4 lockdown closes the hole this test demonstrated
select throws_ok(
  $$
    insert into public.organizations (id, name, slug, status)
    values ('22222222-2222-4222-8222-222222222299', 'Readonly Created Org', 'readonly-created-qa3b3', 'trialing')
  $$,
  '42501', null,
  'QA 3B3 (Stage 4 lockdown): platform_role readonly with aal2 cannot INSERT organizations'
);

-- Changed 2026-12-28 per senior decision: Stage 4 lockdown closes the hole this test demonstrated
select is_empty(
  $$
    update public.organizations
    set name = 'Readonly Renamed Org'
    where id = '11111111-1111-4111-8111-111111111101'
    returning 1
  $$,
  'QA 3B3 (Stage 4 lockdown): platform_role readonly with aal2 cannot UPDATE organizations'
);

-- Changed 2026-12-28 per senior decision: Stage 4 lockdown closes the hole this test demonstrated
select throws_ok(
  $$
    delete from public.organizations
    where id = '11111111-1111-4111-8111-111111111101'
  $$,
  '42501', null,
  'QA 3B3 (Stage 4 lockdown): platform_role readonly with aal2 cannot DELETE organizations'
);

-- Changed 2026-12-28 per senior decision: Stage 4 lockdown closes the hole this test demonstrated
select throws_ok(
  $$ select public.log_audit('11111111-1111-4111-8111-111111111101', 'qa.readonly_write', 'organization', 'test', null, null, 'demo') $$,
  '42501', null,
  'QA 3B3 (Stage 4 lockdown): platform_role readonly with aal2 cannot call log_audit() directly'
);

-- ---------------------------------------------------------------------------
-- 5. Deleted platform_users row -> access gone in the SAME session immediately
-- ---------------------------------------------------------------------------
set local request.jwt.claims = '{"sub":"90000000-0000-4000-8000-000000000001","role":"authenticated","aal":"aal2"}';

select is(
  (select count(*)::int from public.platform_list_organizations()),
  2,
  'QA 3B3: Platform owner sees all 2 orgs via RPC before removal'
);

-- Simulate senior engineer removing the platform_users row while user still holds valid aal2 JWT
reset role;
delete from public.platform_users where user_id = '90000000-0000-4000-8000-000000000001';
set local role authenticated;
set local request.jwt.claims = '{"sub":"90000000-0000-4000-8000-000000000001","role":"authenticated","aal":"aal2"}';

select is(public.is_platform_admin(), false, 'QA 3B3: After platform_users delete, is_platform_admin() is immediately false in same session');
select is((public.my_portal_access() ->> 'is_platform_user')::boolean, false, 'QA 3B3: After platform_users delete, my_portal_access() immediately returns false');
select is_empty($$ select id from public.organizations $$, 'QA 3B3: After platform_users delete, SELECT organizations immediately returns 0 rows');
select is_empty($$ select id from public.audit_logs $$, 'QA 3B3: After platform_users delete, SELECT audit_logs immediately returns 0 rows');
select is_empty($$ select user_id from public.platform_users $$, 'QA 3B3: After platform_users delete, SELECT platform_users immediately returns 0 rows');
select throws_ok(
  $$ select * from public.platform_list_organizations() $$,
  '42501', 'Forbidden',
  'QA 3B3: After platform_users delete, platform_list_organizations() immediately throws 42501 Forbidden'
);

-- ---------------------------------------------------------------------------
-- 6. Audit accuracy: 1 row from RPC before deletion + 0 rows after denial
-- ---------------------------------------------------------------------------
reset role;
select is(
  (
    select count(*)::int
    from public.audit_logs
    where action = 'platform.list_organizations'
      and actor_user_id = '90000000-0000-4000-8000-000000000001'
  ),
  1,
  'QA 3B3: Exactly 1 audit row written for the single allowed call (0 for denied post-delete call)'
);

select * from finish();
rollback;

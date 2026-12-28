begin;

create extension if not exists pgtap with schema extensions;
set local search_path = public, extensions, auth;

select plan(70);

-- ---------------------------------------------------------------------------
-- Fixtures (all rolled back at end of transaction):
-- - QA4 Owner:     91000000-0000-4000-8000-000000000001 (platform_users: owner)
-- - QA4 Admin:     91000000-0000-4000-8000-000000000002 (platform_users: admin)
-- - QA4 Readonly:  91000000-0000-4000-8000-000000000003 (platform_users: readonly)
-- - QA4 Support:   91000000-0000-4000-8000-000000000004 (platform_users: support)
-- - QA4 Finance:   91000000-0000-4000-8000-000000000005 (platform_users: finance)
-- - QA4 Org Owner: 91000000-0000-4000-8000-000000000006 (active owner of Test Realty only)
-- ---------------------------------------------------------------------------
insert into auth.users (
  instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
  raw_app_meta_data, raw_user_meta_data, created_at, updated_at
)
values
  (
    '00000000-0000-0000-0000-000000000000',
    '91000000-0000-4000-8000-000000000001',
    'authenticated', 'authenticated', 'qa4-owner@clixhora.test', 'hash', now(),
    '{"provider":"email","providers":["email"]}'::jsonb, '{"full_name":"QA4 Owner"}'::jsonb, now(), now()
  ),
  (
    '00000000-0000-0000-0000-000000000000',
    '91000000-0000-4000-8000-000000000002',
    'authenticated', 'authenticated', 'qa4-admin@clixhora.test', 'hash', now(),
    '{"provider":"email","providers":["email"]}'::jsonb, '{"full_name":"QA4 Admin"}'::jsonb, now(), now()
  ),
  (
    '00000000-0000-0000-8000-000000000000',
    '91000000-0000-4000-8000-000000000003',
    'authenticated', 'authenticated', 'qa4-readonly@clixhora.test', 'hash', now(),
    '{"provider":"email","providers":["email"]}'::jsonb, '{"full_name":"QA4 Readonly"}'::jsonb, now(), now()
  ),
  (
    '00000000-0000-0000-8000-000000000000',
    '91000000-0000-4000-8000-000000000004',
    'authenticated', 'authenticated', 'qa4-support@clixhora.test', 'hash', now(),
    '{"provider":"email","providers":["email"]}'::jsonb, '{"full_name":"QA4 Support"}'::jsonb, now(), now()
  ),
  (
    '00000000-0000-0000-8000-000000000000',
    '91000000-0000-4000-8000-000000000005',
    'authenticated', 'authenticated', 'qa4-finance@clixhora.test', 'hash', now(),
    '{"provider":"email","providers":["email"]}'::jsonb, '{"full_name":"QA4 Finance"}'::jsonb, now(), now()
  ),
  (
    '00000000-0000-0000-0000-000000000000',
    '91000000-0000-4000-8000-000000000006',
    'authenticated', 'authenticated', 'qa4-org-owner@clixhora.test', 'hash', now(),
    '{"provider":"email","providers":["email"]}'::jsonb, '{"full_name":"QA4 Org Owner"}'::jsonb, now(), now()
  );

insert into public.platform_users (user_id, platform_role)
values
  ('91000000-0000-4000-8000-000000000001', 'owner'),
  ('91000000-0000-4000-8000-000000000002', 'admin'),
  ('91000000-0000-4000-8000-000000000003', 'readonly'),
  ('91000000-0000-4000-8000-000000000004', 'support'),
  ('91000000-0000-4000-8000-000000000005', 'finance');

insert into public.organization_memberships (organization_id, user_id, role_id, portal_type, status)
values (
  '11111111-1111-4111-8111-111111111101',
  '91000000-0000-4000-8000-000000000006',
  (select id from public.roles where organization_id = '11111111-1111-4111-8111-111111111101' and key = 'owner'),
  'admin', 'active'
);

-- ---------------------------------------------------------------------------
-- 1. Metadata, RLS policies, and privilege verification (Tests 1-8)
-- ---------------------------------------------------------------------------
select is(
  (
    select p.prosecdef
       and p.provolatile = 's'
       and array_to_string(p.proconfig, ',') like '%search_path=""%'
    from pg_catalog.pg_proc p
    join pg_catalog.pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'public'
      and p.proname = 'is_platform_writer'
  ),
  true,
  'QA4: is_platform_writer() is SECURITY DEFINER, STABLE, search_path = '''''
);

select is(
  has_function_privilege('anon', 'public.is_platform_writer()', 'EXECUTE') = false
  and has_function_privilege('authenticated', 'public.is_platform_writer()', 'EXECUTE') = true,
  true,
  'QA4: anon lacks EXECUTE and authenticated has EXECUTE on is_platform_writer()'
);

select is(
  has_function_privilege('public', 'public.log_audit(uuid, text, text, text, jsonb, jsonb, text)', 'EXECUTE') = false
  and has_function_privilege('anon', 'public.log_audit(uuid, text, text, text, jsonb, jsonb, text)', 'EXECUTE') = false
  and has_function_privilege('authenticated', 'public.log_audit(uuid, text, text, text, jsonb, jsonb, text)', 'EXECUTE') = false,
  true,
  'QA4: public, anon, and authenticated lack EXECUTE on log_audit()'
);

select is(
  has_table_privilege('anon', 'public.organizations', 'DELETE') = false
  and has_table_privilege('authenticated', 'public.organizations', 'DELETE') = false,
  true,
  'QA4: anon and authenticated lack DELETE grant on public.organizations'
);

select is(
  (
    select count(*)::int
    from pg_catalog.pg_policies
    where schemaname = 'public'
      and tablename = 'organizations'
  ),
  3,
  'QA4: public.organizations has exactly 3 RLS policies (SELECT, INSERT, UPDATE only)'
);

select is(
  (
    select with_check like '%is_platform_writer()%'
    from pg_catalog.pg_policies
    where schemaname = 'public'
      and tablename = 'organizations'
      and policyname = 'organizations_insert_platform_writer'
      and cmd = 'INSERT'
  ),
  true,
  'QA4: organizations INSERT policy checks is_platform_writer()'
);

select is(
  (
    select qual like '%is_platform_writer()%'
       and with_check like '%is_platform_writer()%'
    from pg_catalog.pg_policies
    where schemaname = 'public'
      and tablename = 'organizations'
      and policyname = 'organizations_update_platform_writer'
      and cmd = 'UPDATE'
  ),
  true,
  'QA4: organizations UPDATE policy uses is_platform_writer() in USING and WITH CHECK'
);

select is_empty(
  $$
    select policyname::text
    from pg_catalog.pg_policies
    where schemaname = 'public'
      and tablename = 'organizations'
      and cmd in ('DELETE', 'ALL')
  $$,
  'QA4: public.organizations has no DELETE or ALL policy'
);

-- ---------------------------------------------------------------------------
-- 2. readonly with aal2: SELECT ok; INSERT/UPDATE/deactivate/DELETE/log_audit denied (Tests 9-16)
-- ---------------------------------------------------------------------------
set local role authenticated;
set local request.jwt.claims = '{"sub":"91000000-0000-4000-8000-000000000003","role":"authenticated","aal":"aal2"}';

select is(public.is_platform_admin(), true, 'QA4: readonly aal2 passes is_platform_admin()');
select is(public.is_platform_writer(), false, 'QA4: readonly aal2 fails is_platform_writer()');
select is((select count(*)::int from public.organizations), 2, 'QA4: readonly aal2 can SELECT all 2 organizations');
select throws_ok(
  $$ insert into public.organizations (name, slug) values ('QA4 Readonly Insert', 'qa4-readonly-insert') $$,
  '42501', null, 'QA4: readonly aal2 cannot INSERT organizations'
);
select is_empty(
  $$ update public.organizations set name = 'QA4 Readonly Hack' where id = '11111111-1111-4111-8111-111111111101' returning 1 $$,
  'QA4: readonly aal2 cannot UPDATE organization name'
);
select is_empty(
  $$ update public.organizations set status = 'deactivated' where id = '11111111-1111-4111-8111-111111111101' returning 1 $$,
  'QA4: readonly aal2 cannot set status = deactivated'
);
select throws_ok(
  $$ delete from public.organizations where id = '11111111-1111-4111-8111-111111111101' $$,
  '42501', null, 'QA4: readonly aal2 cannot DELETE organizations'
);
select throws_ok(
  $$ select public.log_audit(null, 'qa4.forged', 'organization', '1') $$,
  '42501', null, 'QA4: readonly aal2 cannot call log_audit() directly'
);

-- ---------------------------------------------------------------------------
-- 3. support with aal2: SELECT ok; INSERT/UPDATE/deactivate/DELETE/log_audit denied (Tests 17-24)
-- ---------------------------------------------------------------------------
set local request.jwt.claims = '{"sub":"91000000-0000-4000-8000-000000000004","role":"authenticated","aal":"aal2"}';

select is(public.is_platform_admin(), true, 'QA4: support aal2 passes is_platform_admin()');
select is(public.is_platform_writer(), false, 'QA4: support aal2 fails is_platform_writer()');
select is((select count(*)::int from public.organizations), 2, 'QA4: support aal2 can SELECT all 2 organizations');
select throws_ok(
  $$ insert into public.organizations (name, slug) values ('QA4 Support Insert', 'qa4-support-insert') $$,
  '42501', null, 'QA4: support aal2 cannot INSERT organizations'
);
select is_empty(
  $$ update public.organizations set name = 'QA4 Support Hack' where id = '11111111-1111-4111-8111-111111111102' returning 1 $$,
  'QA4: support aal2 cannot UPDATE organization name'
);
select is_empty(
  $$ update public.organizations set status = 'deactivated' where id = '11111111-1111-4111-8111-111111111102' returning 1 $$,
  'QA4: support aal2 cannot set status = deactivated'
);
select throws_ok(
  $$ delete from public.organizations where id = '11111111-1111-4111-8111-111111111102' $$,
  '42501', null, 'QA4: support aal2 cannot DELETE organizations'
);
select throws_ok(
  $$ select public.log_audit('11111111-1111-4111-8111-111111111102', 'qa4.forged', 'organization', '2') $$,
  '42501', null, 'QA4: support aal2 cannot call log_audit() directly'
);

-- ---------------------------------------------------------------------------
-- 4. finance with aal2: SELECT ok; INSERT/UPDATE/deactivate/DELETE/log_audit denied (Tests 25-32)
-- ---------------------------------------------------------------------------
set local request.jwt.claims = '{"sub":"91000000-0000-4000-8000-000000000005","role":"authenticated","aal":"aal2"}';

select is(public.is_platform_admin(), true, 'QA4: finance aal2 passes is_platform_admin()');
select is(public.is_platform_writer(), false, 'QA4: finance aal2 fails is_platform_writer()');
select is((select count(*)::int from public.organizations), 2, 'QA4: finance aal2 can SELECT all 2 organizations');
select throws_ok(
  $$ insert into public.organizations (name, slug) values ('QA4 Finance Insert', 'qa4-finance-insert') $$,
  '42501', null, 'QA4: finance aal2 cannot INSERT organizations'
);
select is_empty(
  $$ update public.organizations set name = 'QA4 Finance Hack' where id = '11111111-1111-4111-8111-111111111102' returning 1 $$,
  'QA4: finance aal2 cannot UPDATE organization name'
);
select is_empty(
  $$ update public.organizations set status = 'deactivated' where id = '11111111-1111-4111-8111-111111111102' returning 1 $$,
  'QA4: finance aal2 cannot set status = deactivated'
);
select throws_ok(
  $$ delete from public.organizations where id = '11111111-1111-4111-8111-111111111102' $$,
  '42501', null, 'QA4: finance aal2 cannot DELETE organizations'
);
select throws_ok(
  $$ select public.log_audit('11111111-1111-4111-8111-111111111101', 'qa4.forged', 'organization', '1') $$,
  '42501', null, 'QA4: finance aal2 cannot call log_audit() directly'
);

-- ---------------------------------------------------------------------------
-- 5. readonly / support / finance with aal1: cannot SELECT organizations (Tests 33-38)
-- ---------------------------------------------------------------------------
set local request.jwt.claims = '{"sub":"91000000-0000-4000-8000-000000000003","role":"authenticated","aal":"aal1"}';
select is(public.is_platform_writer(), false, 'QA4: readonly aal1 fails is_platform_writer()');
select is_empty($$ select id from public.organizations $$, 'QA4: readonly aal1 cannot SELECT organizations');

set local request.jwt.claims = '{"sub":"91000000-0000-4000-8000-000000000004","role":"authenticated","aal":"aal1"}';
select is(public.is_platform_writer(), false, 'QA4: support aal1 fails is_platform_writer()');
select is_empty($$ select id from public.organizations $$, 'QA4: support aal1 cannot SELECT organizations');

set local request.jwt.claims = '{"sub":"91000000-0000-4000-8000-000000000005","role":"authenticated","aal":"aal1"}';
select is(public.is_platform_writer(), false, 'QA4: finance aal1 fails is_platform_writer()');
select is_empty($$ select id from public.organizations $$, 'QA4: finance aal1 cannot SELECT organizations');

-- ---------------------------------------------------------------------------
-- 6. owner and admin with aal1 (plus owner with missing aal) -> denied (Tests 39-52)
-- ---------------------------------------------------------------------------
set local request.jwt.claims = '{"sub":"91000000-0000-4000-8000-000000000001","role":"authenticated","aal":"aal1"}';
select is(public.is_platform_writer(), false, 'QA4: platform owner aal1 fails is_platform_writer()');
select is_empty($$ select id from public.organizations $$, 'QA4: platform owner aal1 cannot SELECT organizations');
select throws_ok(
  $$ insert into public.organizations (name, slug) values ('QA4 Owner AAL1', 'qa4-owner-aal1') $$,
  '42501', null, 'QA4: platform owner aal1 cannot INSERT organizations'
);
select is_empty(
  $$ update public.organizations set name = 'QA4 Owner AAL1 Hack' where id = '11111111-1111-4111-8111-111111111101' returning 1 $$,
  'QA4: platform owner aal1 cannot UPDATE organization name'
);
select is_empty(
  $$ update public.organizations set status = 'deactivated' where id = '11111111-1111-4111-8111-111111111101' returning 1 $$,
  'QA4: platform owner aal1 cannot set status = deactivated'
);
select throws_ok(
  $$ delete from public.organizations where id = '11111111-1111-4111-8111-111111111101' $$,
  '42501', null, 'QA4: platform owner aal1 cannot DELETE organizations'
);

set local request.jwt.claims = '{"sub":"91000000-0000-4000-8000-000000000002","role":"authenticated","aal":"aal1"}';
select is(public.is_platform_writer(), false, 'QA4: platform admin aal1 fails is_platform_writer()');
select is_empty($$ select id from public.organizations $$, 'QA4: platform admin aal1 cannot SELECT organizations');
select throws_ok(
  $$ insert into public.organizations (name, slug) values ('QA4 Admin AAL1', 'qa4-admin-aal1') $$,
  '42501', null, 'QA4: platform admin aal1 cannot INSERT organizations'
);
select is_empty(
  $$ update public.organizations set name = 'QA4 Admin AAL1 Hack' where id = '11111111-1111-4111-8111-111111111102' returning 1 $$,
  'QA4: platform admin aal1 cannot UPDATE organization name'
);
select is_empty(
  $$ update public.organizations set status = 'deactivated' where id = '11111111-1111-4111-8111-111111111102' returning 1 $$,
  'QA4: platform admin aal1 cannot set status = deactivated'
);
select throws_ok(
  $$ delete from public.organizations where id = '11111111-1111-4111-8111-111111111102' $$,
  '42501', null, 'QA4: platform admin aal1 cannot DELETE organizations'
);

set local request.jwt.claims = '{"sub":"91000000-0000-4000-8000-000000000001","role":"authenticated"}';
select is(public.is_platform_writer(), false, 'QA4: platform owner missing aal claim fails is_platform_writer()');
select throws_ok(
  $$ insert into public.organizations (name, slug) values ('QA4 Owner No AAL', 'qa4-owner-no-aal') $$,
  '42501', null, 'QA4: platform owner missing aal claim cannot INSERT organizations'
);

-- ---------------------------------------------------------------------------
-- 7. Org owner (non-platform) with aal2 cannot update/deactivate/delete OWN org (Tests 53-60)
-- ---------------------------------------------------------------------------
set local request.jwt.claims = '{"sub":"91000000-0000-4000-8000-000000000006","role":"authenticated","aal":"aal2"}';

select is(public.is_platform_admin(), false, 'QA4: non-platform org owner with aal2 fails is_platform_admin()');
select is(public.is_platform_writer(), false, 'QA4: non-platform org owner with aal2 fails is_platform_writer()');
select is((select count(*)::int from public.organizations), 1, 'QA4: org owner sees only own organization (1 row)');
select throws_ok(
  $$ insert into public.organizations (name, slug) values ('QA4 Org Owner Insert', 'qa4-org-owner-insert') $$,
  '42501', null, 'QA4: non-platform org owner cannot INSERT organizations'
);
select is_empty(
  $$ update public.organizations set name = 'Org Owner Renamed' where id = '11111111-1111-4111-8111-111111111101' returning 1 $$,
  'QA4: non-platform org owner cannot UPDATE own organization name'
);
select is_empty(
  $$ update public.organizations set status = 'deactivated' where id = '11111111-1111-4111-8111-111111111101' returning 1 $$,
  'QA4: non-platform org owner cannot set own organization status = deactivated'
);
select throws_ok(
  $$ delete from public.organizations where id = '11111111-1111-4111-8111-111111111101' $$,
  '42501', null, 'QA4: non-platform org owner cannot DELETE own organization'
);

reset role;
select results_eq(
  $$ select name, status from public.organizations where id = '11111111-1111-4111-8111-111111111101' $$,
  $$ values ('Test Realty'::text, 'active'::text) $$,
  'QA4: Test Realty name and status remain completely unchanged after org owner and non-writer attempts'
);

-- ---------------------------------------------------------------------------
-- 8. Platform writers (owner/admin aal2) can INSERT + deactivate, cannot DELETE (Tests 61-66)
-- ---------------------------------------------------------------------------
set local role authenticated;
set local request.jwt.claims = '{"sub":"91000000-0000-4000-8000-000000000001","role":"authenticated","aal":"aal2"}';

select lives_ok(
  $$ insert into public.organizations (name, slug, status) values ('QA4 Owner Org', 'qa4-owner-org', 'active') $$,
  'QA4: platform owner aal2 can INSERT organization'
);
select results_eq(
  $$ update public.organizations set status = 'deactivated' where slug = 'qa4-owner-org' returning status $$,
  $$ values ('deactivated'::text) $$,
  'QA4: platform owner aal2 can set status = deactivated'
);
select throws_ok(
  $$ delete from public.organizations where slug = 'qa4-owner-org' $$,
  '42501', null, 'QA4: platform owner aal2 cannot DELETE organization'
);

set local request.jwt.claims = '{"sub":"91000000-0000-4000-8000-000000000002","role":"authenticated","aal":"aal2"}';

select lives_ok(
  $$ insert into public.organizations (name, slug, status) values ('QA4 Admin Org', 'qa4-admin-org', 'active') $$,
  'QA4: platform admin aal2 can INSERT organization'
);
select results_eq(
  $$ update public.organizations set status = 'deactivated' where slug = 'qa4-admin-org' returning status $$,
  $$ values ('deactivated'::text) $$,
  'QA4: platform admin aal2 can set status = deactivated'
);
select throws_ok(
  $$ delete from public.organizations where slug = 'qa4-admin-org' $$,
  '42501', null, 'QA4: platform admin aal2 cannot DELETE organization'
);

-- ---------------------------------------------------------------------------
-- 9. anon role & non-writer RPC audit trail check (Tests 67-70)
-- ---------------------------------------------------------------------------
reset role;
set local role anon;
set local request.jwt.claims = '{}';

select throws_ok(
  $$ select public.is_platform_writer() $$,
  '42501', null, 'QA4: anon cannot execute is_platform_writer()'
);
select throws_ok(
  $$ select public.log_audit(null, 'anon.forged', 'system', '1') $$,
  '42501', null, 'QA4: anon cannot execute log_audit()'
);

reset role;
set local role authenticated;
set local request.jwt.claims = '{"sub":"91000000-0000-4000-8000-000000000003","role":"authenticated","aal":"aal2"}';

select is(
  (select count(*)::int from public.platform_list_organizations()) >= 2,
  true,
  'QA4: readonly aal2 can still call platform_list_organizations() while direct log_audit() is revoked'
);

reset role;
select is(
  (
    select count(*)::int
    from public.audit_logs
    where action = 'platform.list_organizations'
      and actor_user_id = '91000000-0000-4000-8000-000000000003'
  ),
  1,
  'QA4: platform_list_organizations() writes exactly 1 audit row for readonly aal2 caller'
);

select * from finish();
rollback;

begin;

create extension if not exists pgtap with schema extensions;
set local search_path = public, extensions, auth;

select plan(34);

-- ---------------------------------------------------------------------------
-- Fixtures (all rolled back at the end of this transaction)
-- - Platform admin: 80000000-0000-4000-8000-000000000001 (in platform_users as owner)
-- - Org owner:      80000000-0000-4000-8000-000000000002 (active owner of Test Realty)
-- - Invited user:   80000000-0000-4000-8000-000000000003 (invited in Test Realty)
-- - Deactivated:    80000000-0000-4000-8000-000000000004 (deactivated in Test Realty)
-- - Plain user:     80000000-0000-4000-8000-000000000005 (no memberships, no platform row)
-- - Temp candidate: 80000000-0000-4000-8000-000000000006 (for postgres manual insert/delete test)
-- ---------------------------------------------------------------------------
insert into auth.users (
  instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
  raw_app_meta_data, raw_user_meta_data, created_at, updated_at
)
values
  (
    '00000000-0000-0000-0000-000000000000',
    '80000000-0000-4000-8000-000000000001',
    'authenticated', 'authenticated', 'pa-super-admin@clixhora.test', 'hash', now(),
    '{"provider":"email","providers":["email"]}'::jsonb, '{"full_name":"PA Super Admin"}'::jsonb, now(), now()
  ),
  (
    '00000000-0000-0000-0000-000000000000',
    '80000000-0000-4000-8000-000000000002',
    'authenticated', 'authenticated', 'pa-org-owner@clixhora.test', 'hash', now(),
    '{"provider":"email","providers":["email"]}'::jsonb, '{"full_name":"PA Org Owner"}'::jsonb, now(), now()
  ),
  (
    '00000000-0000-0000-0000-000000000000',
    '80000000-0000-4000-8000-000000000003',
    'authenticated', 'authenticated', 'pa-invited@clixhora.test', 'hash', now(),
    '{"provider":"email","providers":["email"]}'::jsonb, '{"full_name":"PA Invited"}'::jsonb, now(), now()
  ),
  (
    '00000000-0000-0000-0000-000000000000',
    '80000000-0000-4000-8000-000000000004',
    'authenticated', 'authenticated', 'pa-deactivated@clixhora.test', 'hash', now(),
    '{"provider":"email","providers":["email"]}'::jsonb, '{"full_name":"PA Deactivated"}'::jsonb, now(), now()
  ),
  (
    '00000000-0000-0000-0000-000000000000',
    '80000000-0000-4000-8000-000000000005',
    'authenticated', 'authenticated', 'pa-plain-user@clixhora.test', 'hash', now(),
    '{"provider":"email","providers":["email"]}'::jsonb, '{"full_name":"PA Plain User"}'::jsonb, now(), now()
  ),
  (
    '00000000-0000-0000-0000-000000000000',
    '80000000-0000-4000-8000-000000000006',
    'authenticated', 'authenticated', 'pa-manual-candidate@clixhora.test', 'hash', now(),
    '{"provider":"email","providers":["email"]}'::jsonb, '{"full_name":"PA Manual Candidate"}'::jsonb, now(), now()
  );

insert into public.platform_users (user_id, platform_role)
values ('80000000-0000-4000-8000-000000000001', 'owner');

insert into public.organization_memberships (organization_id, user_id, role_id, portal_type, status)
values
  (
    '11111111-1111-4111-8111-111111111101',
    '80000000-0000-4000-8000-000000000002',
    (select id from public.roles where organization_id = '11111111-1111-4111-8111-111111111101' and key = 'owner'),
    'admin', 'active'
  ),
  (
    '11111111-1111-4111-8111-111111111101',
    '80000000-0000-4000-8000-000000000003',
    (select id from public.roles where organization_id = '11111111-1111-4111-8111-111111111101' and key = 'sales_executive'),
    'employee', 'invited'
  ),
  (
    '11111111-1111-4111-8111-111111111101',
    '80000000-0000-4000-8000-000000000004',
    (select id from public.roles where organization_id = '11111111-1111-4111-8111-111111111101' and key = 'sales_executive'),
    'employee', 'deactivated'
  );

-- ---------------------------------------------------------------------------
-- 1. is_platform_admin() requires BOTH platform_users row AND JWT aal = 'aal2'
-- ---------------------------------------------------------------------------
set local role authenticated;
set local request.jwt.claims = '{"sub":"80000000-0000-4000-8000-000000000001","role":"authenticated","aal":"aal2"}';
select is(
  public.is_platform_admin(),
  true,
  'is_platform_admin() is TRUE with platform_users row and JWT aal = aal2'
);

set local request.jwt.claims = '{"sub":"80000000-0000-4000-8000-000000000001","role":"authenticated","aal":"aal1"}';
select is(
  public.is_platform_admin(),
  false,
  'is_platform_admin() is FALSE with platform_users row and JWT aal = aal1'
);

set local request.jwt.claims = '{"sub":"80000000-0000-4000-8000-000000000001","role":"authenticated"}';
select is(
  public.is_platform_admin(),
  false,
  'is_platform_admin() is FALSE with platform_users row and missing JWT aal claim'
);

set local request.jwt.claims = '{"sub":"80000000-0000-4000-8000-000000000002","role":"authenticated","aal":"aal2"}';
select is(
  public.is_platform_admin(),
  false,
  'is_platform_admin() is FALSE for org owner with JWT aal = aal2 and no platform_users row'
);

set local request.jwt.claims = '{"sub":"80000000-0000-4000-8000-000000000005","role":"authenticated","aal":"aal2"}';
select is(
  public.is_platform_admin(),
  false,
  'is_platform_admin() is FALSE for plain user with JWT aal = aal2 and no platform_users row'
);

-- ---------------------------------------------------------------------------
-- 2. platform_users write protection (no grants, no policies; manual postgres only)
-- ---------------------------------------------------------------------------
reset role;

select is(
  has_table_privilege('anon', 'public.platform_users', 'SELECT')
  or has_table_privilege('anon', 'public.platform_users', 'INSERT')
  or has_table_privilege('anon', 'public.platform_users', 'UPDATE')
  or has_table_privilege('anon', 'public.platform_users', 'DELETE'),
  false,
  'anon has no SELECT, INSERT, UPDATE, or DELETE grants on public.platform_users'
);

select is(
  has_table_privilege('authenticated', 'public.platform_users', 'INSERT')
  or has_table_privilege('authenticated', 'public.platform_users', 'UPDATE')
  or has_table_privilege('authenticated', 'public.platform_users', 'DELETE'),
  false,
  'authenticated has no INSERT, UPDATE, or DELETE grants on public.platform_users'
);

select is_empty(
  $$
    select policyname::text
    from pg_catalog.pg_policies
    where schemaname = 'public'
      and tablename = 'platform_users'
      and cmd in ('INSERT', 'UPDATE', 'DELETE', 'ALL')
    order by policyname
  $$,
  'public.platform_users has no INSERT, UPDATE, DELETE, or ALL RLS policies'
);

set local role anon;
set local request.jwt.claims = '{}';

select throws_ok(
  $$ insert into public.platform_users (user_id, platform_role) values ('80000000-0000-4000-8000-000000000006', 'owner') $$,
  '42501', null, 'anon cannot INSERT into platform_users'
);
select throws_ok(
  $$ update public.platform_users set platform_role = 'readonly' where user_id = '80000000-0000-4000-8000-000000000001' $$,
  '42501', null, 'anon cannot UPDATE platform_users'
);
select throws_ok(
  $$ delete from public.platform_users where user_id = '80000000-0000-4000-8000-000000000001' $$,
  '42501', null, 'anon cannot DELETE from platform_users'
);

reset role;
set local role authenticated;
set local request.jwt.claims = '{"sub":"80000000-0000-4000-8000-000000000002","role":"authenticated","aal":"aal2"}';

select throws_ok(
  $$ insert into public.platform_users (user_id, platform_role) values ('80000000-0000-4000-8000-000000000002', 'owner') $$,
  '42501', null, 'org owner with aal2 cannot INSERT self into platform_users'
);

set local request.jwt.claims = '{"sub":"80000000-0000-4000-8000-000000000001","role":"authenticated","aal":"aal2"}';

select throws_ok(
  $$ insert into public.platform_users (user_id, platform_role) values ('80000000-0000-4000-8000-000000000006', 'admin') $$,
  '42501', null, 'platform admin with aal2 cannot INSERT into platform_users'
);
select throws_ok(
  $$ update public.platform_users set platform_role = 'support' where user_id = '80000000-0000-4000-8000-000000000001' $$,
  '42501', null, 'platform admin with aal2 cannot UPDATE platform_users'
);
select throws_ok(
  $$ delete from public.platform_users where user_id = '80000000-0000-4000-8000-000000000001' $$,
  '42501', null, 'platform admin with aal2 cannot DELETE from platform_users'
);

-- Manual SQL as postgres (owner/superuser in SQL Editor) succeeds.
reset role;
select lives_ok(
  $$ insert into public.platform_users (user_id, platform_role) values ('80000000-0000-4000-8000-000000000006', 'admin') $$,
  'manual SQL as postgres can INSERT into platform_users'
);
select lives_ok(
  $$ delete from public.platform_users where user_id = '80000000-0000-4000-8000-000000000006' $$,
  'manual SQL as postgres can DELETE from platform_users'
);

-- ---------------------------------------------------------------------------
-- 3. my_portal_access() never reveals platform-admin status to other users
-- ---------------------------------------------------------------------------
select is(
  (
    select p.pronargs
    from pg_catalog.pg_proc p
    join pg_catalog.pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'public'
      and p.proname = 'my_portal_access'
  ),
  0::smallint,
  'my_portal_access() accepts zero arguments so callers cannot inspect another user'
);

select is(
  has_function_privilege('anon', 'public.my_portal_access()', 'EXECUTE'),
  false,
  'anon cannot execute my_portal_access()'
);

set local role authenticated;
set local request.jwt.claims = '{"sub":"80000000-0000-4000-8000-000000000002","role":"authenticated","aal":"aal2"}';
select is(
  (public.my_portal_access() ->> 'is_platform_user')::boolean,
  false,
  'org owner calling my_portal_access() gets is_platform_user = false despite platform_users row existing for another user'
);

set local request.jwt.claims = '{"sub":"80000000-0000-4000-8000-000000000005","role":"authenticated","aal":"aal2"}';
select is(
  (public.my_portal_access() ->> 'is_platform_user')::boolean,
  false,
  'plain user calling my_portal_access() gets is_platform_user = false despite platform_users row existing for another user'
);

set local request.jwt.claims = '{"sub":"80000000-0000-4000-8000-000000000001","role":"authenticated","aal":"aal1"}';
select is(
  (public.my_portal_access() ->> 'is_platform_user')::boolean,
  true,
  'platform user calling my_portal_access() gets own is_platform_user = true'
);

-- ---------------------------------------------------------------------------
-- 4. public.platform_list_organizations() metadata, grants, auth, rows & audit
-- ---------------------------------------------------------------------------
reset role;

select is(
  (
    select p.prosecdef
       and p.provolatile = 'v'
       and array_to_string(p.proconfig, ',') like '%search_path=""%'
    from pg_catalog.pg_proc p
    join pg_catalog.pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'public'
      and p.proname = 'platform_list_organizations'
  ),
  true,
  'platform_list_organizations is SECURITY DEFINER, VOLATILE, with search_path = '''''
);

select is(
  has_function_privilege('anon', 'public.platform_list_organizations()', 'EXECUTE') = false
  and has_function_privilege('authenticated', 'public.platform_list_organizations()', 'EXECUTE') = true,
  true,
  'anon lacks EXECUTE and authenticated has EXECUTE on platform_list_organizations()'
);

select is(
  pg_catalog.pg_get_function_result('public.platform_list_organizations()'::regprocedure),
  'TABLE(id uuid, name text, status text, trial_ends_at timestamp with time zone, created_at timestamp with time zone, member_count bigint)',
  'platform_list_organizations returns only id, name, status, trial_ends_at, created_at, and member_count (no emails or PII)'
);

-- Denied: anon
set local role anon;
set local request.jwt.claims = '{}';

select throws_ok(
  $$ select * from public.platform_list_organizations() $$,
  '42501', null,
  'anon calling platform_list_organizations() is denied with 42501'
);

-- Denied: org owner (even with aal2)
reset role;
set local role authenticated;
set local request.jwt.claims = '{"sub":"80000000-0000-4000-8000-000000000002","role":"authenticated","aal":"aal2"}';

select throws_ok(
  $$ select * from public.platform_list_organizations() $$,
  '42501', 'Forbidden',
  'org owner calling platform_list_organizations() is denied with 42501 Forbidden'
);

-- Denied: platform admin with aal1
set local request.jwt.claims = '{"sub":"80000000-0000-4000-8000-000000000001","role":"authenticated","aal":"aal1"}';

select throws_ok(
  $$ select * from public.platform_list_organizations() $$,
  '42501', 'Forbidden',
  'platform admin with aal1 calling platform_list_organizations() is denied with 42501 Forbidden'
);

-- Confirm zero audit rows were created by denied calls
reset role;
select is(
  (select count(*)::int from public.audit_logs where action = 'platform.list_organizations'),
  0,
  'denied calls to platform_list_organizations() write 0 audit_logs rows'
);

-- Allowed: platform admin with aal2 (call #1 -> returns 2 org rows)
set local role authenticated;
set local request.jwt.claims = '{"sub":"80000000-0000-4000-8000-000000000001","role":"authenticated","aal":"aal2"}';

select is(
  (select count(*)::int from public.platform_list_organizations()),
  2,
  'platform admin with aal2 calling platform_list_organizations() returns all 2 organizations'
);

-- Audit row check after call #1 (exact match: 1 row, actor = auth.uid(), org = null)
select is(
  (
    select count(*)::int
    from public.audit_logs
    where action = 'platform.list_organizations'
      and actor_user_id = '80000000-0000-4000-8000-000000000001'
      and organization_id is null
  ),
  1,
  'first allowed call to platform_list_organizations() writes exactly 1 audit row with actor = auth.uid()'
);

-- Allowed: call #2 -> verify exact id, name, status, trial_ends_at presence, and active member_count
select results_eq(
  $$
    select id, name, status, (trial_ends_at is not null), member_count
    from public.platform_list_organizations()
    order by name asc
  $$,
  $$
    values
      ('11111111-1111-4111-8111-111111111102'::uuid, 'Test Academy'::text, 'trialing'::text, true, 0::bigint),
      ('11111111-1111-4111-8111-111111111101'::uuid, 'Test Realty'::text,  'active'::text,   false, 1::bigint)
  $$,
  'platform_list_organizations() returns accurate status, trial_ends_at presence, and active member_count'
);

-- Audit row check after call #2 -> proves one audit row per call (total = 2)
select is(
  (
    select count(*)::int
    from public.audit_logs
    where action = 'platform.list_organizations'
      and actor_user_id = '80000000-0000-4000-8000-000000000001'
      and organization_id is null
  ),
  2,
  'second allowed call to platform_list_organizations() writes a second audit row (1 per call)'
);

-- Also confirm anon still cannot execute any function in public schema
reset role;
set local role anon;
set local request.jwt.claims = '{}';

select is_empty(
  $$
    select p.proname::text
    from pg_catalog.pg_proc p
    join pg_catalog.pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'public'
      and has_function_privilege('anon', p.oid, 'EXECUTE')
    order by p.proname
  $$,
  'anon cannot execute any function in public schema including platform_list_organizations'
);

reset role;

select * from finish();
rollback;

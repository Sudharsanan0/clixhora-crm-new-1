begin;

create extension if not exists pgtap with schema extensions;
set local search_path = public, extensions, auth;

select plan(20);

-- ---------------------------------------------------------------------------
-- Fixtures (all rolled back at the end of this transaction)
-- Seeded org IDs from supabase/seed.sql:
-- - Test Realty  = 11111111-1111-4111-8111-111111111101
-- - Test Academy = 11111111-1111-4111-8111-111111111102
--
-- Test Realty members:
--   01: active owner        (dir-owner@clixhora.test)
--   02: active admin        (dir-admin@clixhora.test)
--   03: active employee     (dir-emp@clixhora.test)
--   04: invited employee    (dir-invited@clixhora.test)
--   05: deactivated admin   (dir-deact-admin@clixhora.test)
--   08: invited admin       (dir-inv-admin@clixhora.test)
-- Test Academy members:
--   06: active admin        (dir-academy-admin@clixhora.test)
--   09: active employee     (dir-academy-emp@clixhora.test)
-- No membership:
--   07: plain user          (dir-nomember@clixhora.test)
-- ---------------------------------------------------------------------------
insert into auth.users (
  instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
  raw_app_meta_data, raw_user_meta_data, created_at, updated_at
)
values
  (
    '00000000-0000-0000-0000-000000000000',
    'a1000000-0000-4000-8000-000000000001',
    'authenticated', 'authenticated', 'dir-owner@clixhora.test', 'hash', now(),
    '{"provider":"email","providers":["email"]}'::jsonb, '{"full_name":"Dir Owner"}'::jsonb, now(), now()
  ),
  (
    '00000000-0000-0000-0000-000000000000',
    'a1000000-0000-4000-8000-000000000002',
    'authenticated', 'authenticated', 'dir-admin@clixhora.test', 'hash', now(),
    '{"provider":"email","providers":["email"]}'::jsonb, '{"full_name":"Dir Admin"}'::jsonb, now(), now()
  ),
  (
    '00000000-0000-0000-0000-000000000000',
    'a1000000-0000-4000-8000-000000000003',
    'authenticated', 'authenticated', 'dir-emp@clixhora.test', 'hash', now(),
    '{"provider":"email","providers":["email"]}'::jsonb, '{"full_name":"Dir Employee"}'::jsonb, now(), now()
  ),
  (
    '00000000-0000-0000-0000-000000000000',
    'a1000000-0000-4000-8000-000000000004',
    'authenticated', 'authenticated', 'dir-invited@clixhora.test', 'hash', now(),
    '{"provider":"email","providers":["email"]}'::jsonb, '{"full_name":"Dir Invited"}'::jsonb, now(), now()
  ),
  (
    '00000000-0000-0000-0000-000000000000',
    'a1000000-0000-4000-8000-000000000005',
    'authenticated', 'authenticated', 'dir-deact-admin@clixhora.test', 'hash', now(),
    '{"provider":"email","providers":["email"]}'::jsonb, '{"full_name":"Dir Deactivated Admin"}'::jsonb, now(), now()
  ),
  (
    '00000000-0000-0000-0000-000000000000',
    'a1000000-0000-4000-8000-000000000006',
    'authenticated', 'authenticated', 'dir-academy-admin@clixhora.test', 'hash', now(),
    '{"provider":"email","providers":["email"]}'::jsonb, '{"full_name":"Dir Academy Admin"}'::jsonb, now(), now()
  ),
  (
    '00000000-0000-0000-0000-000000000000',
    'a1000000-0000-4000-8000-000000000007',
    'authenticated', 'authenticated', 'dir-nomember@clixhora.test', 'hash', now(),
    '{"provider":"email","providers":["email"]}'::jsonb, '{"full_name":"Dir No Member"}'::jsonb, now(), now()
  ),
  (
    '00000000-0000-0000-0000-000000000000',
    'a1000000-0000-4000-8000-000000000008',
    'authenticated', 'authenticated', 'dir-inv-admin@clixhora.test', 'hash', now(),
    '{"provider":"email","providers":["email"]}'::jsonb, '{"full_name":"Dir Invited Admin"}'::jsonb, now(), now()
  ),
  (
    '00000000-0000-0000-0000-000000000000',
    'a1000000-0000-4000-8000-000000000009',
    'authenticated', 'authenticated', 'dir-academy-emp@clixhora.test', 'hash', now(),
    '{"provider":"email","providers":["email"]}'::jsonb, '{"full_name":"Dir Academy Employee"}'::jsonb, now(), now()
  );

insert into public.organization_memberships (id, organization_id, user_id, role_id, portal_type, status)
values
  (
    'b1000000-0000-4000-8000-000000000001',
    '11111111-1111-4111-8111-111111111101',
    'a1000000-0000-4000-8000-000000000001',
    (select id from public.roles where organization_id = '11111111-1111-4111-8111-111111111101' and key = 'owner'),
    'admin', 'active'
  ),
  (
    'b1000000-0000-4000-8000-000000000002',
    '11111111-1111-4111-8111-111111111101',
    'a1000000-0000-4000-8000-000000000002',
    (select id from public.roles where organization_id = '11111111-1111-4111-8111-111111111101' and key = 'admin'),
    'admin', 'active'
  ),
  (
    'b1000000-0000-4000-8000-000000000003',
    '11111111-1111-4111-8111-111111111101',
    'a1000000-0000-4000-8000-000000000003',
    (select id from public.roles where organization_id = '11111111-1111-4111-8111-111111111101' and key = 'sales_executive'),
    'employee', 'active'
  ),
  (
    'b1000000-0000-4000-8000-000000000004',
    '11111111-1111-4111-8111-111111111101',
    'a1000000-0000-4000-8000-000000000004',
    (select id from public.roles where organization_id = '11111111-1111-4111-8111-111111111101' and key = 'sales_executive'),
    'employee', 'invited'
  ),
  (
    'b1000000-0000-4000-8000-000000000005',
    '11111111-1111-4111-8111-111111111101',
    'a1000000-0000-4000-8000-000000000005',
    (select id from public.roles where organization_id = '11111111-1111-4111-8111-111111111101' and key = 'admin'),
    'admin', 'deactivated'
  ),
  (
    'b1000000-0000-4000-8000-000000000008',
    '11111111-1111-4111-8111-111111111101',
    'a1000000-0000-4000-8000-000000000008',
    (select id from public.roles where organization_id = '11111111-1111-4111-8111-111111111101' and key = 'admin'),
    'admin', 'invited'
  ),
  (
    'b1000000-0000-4000-8000-000000000006',
    '11111111-1111-4111-8111-111111111102',
    'a1000000-0000-4000-8000-000000000006',
    (select id from public.roles where organization_id = '11111111-1111-4111-8111-111111111102' and key = 'admin'),
    'admin', 'active'
  ),
  (
    'b1000000-0000-4000-8000-000000000009',
    '11111111-1111-4111-8111-111111111102',
    'a1000000-0000-4000-8000-000000000009',
    (select id from public.roles where organization_id = '11111111-1111-4111-8111-111111111102' and key = 'sales_executive'),
    'employee', 'active'
  );

-- ---------------------------------------------------------------------------
-- 1. Metadata & privilege checks (Tests 1-5)
-- ---------------------------------------------------------------------------
select is(
  (
    select p.prosecdef
       and p.provolatile = 's'
       and array_to_string(p.proconfig, ',') like '%search_path=""%'
    from pg_catalog.pg_proc p
    join pg_catalog.pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'public'
      and p.proname = 'org_member_directory'
  ),
  true,
  'org_member_directory(uuid) is SECURITY DEFINER, STABLE, with search_path = '''''
);

select is(
  has_function_privilege('public', 'public.org_member_directory(uuid)', 'EXECUTE'),
  false,
  'public lacks EXECUTE on org_member_directory(uuid)'
);

select is(
  has_function_privilege('anon', 'public.org_member_directory(uuid)', 'EXECUTE'),
  false,
  'anon lacks EXECUTE on org_member_directory(uuid)'
);

select is(
  has_function_privilege('authenticated', 'public.org_member_directory(uuid)', 'EXECUTE'),
  true,
  'authenticated has EXECUTE on org_member_directory(uuid)'
);

select is(
  pg_catalog.pg_get_function_result('public.org_member_directory(uuid)'::regprocedure),
  'TABLE(membership_id uuid, user_id uuid, full_name text, email text, role_key text, role_name text, portal_type text, status text, created_at timestamp with time zone)',
  'org_member_directory returns only the 9 allowed columns (no phone, metadata, or last_sign_in_at)'
);

-- ---------------------------------------------------------------------------
-- 2. Allowed: org admin sees all own-org members (active + invited + deactivated) (Tests 6-9)
-- ---------------------------------------------------------------------------
set local role authenticated;
set local request.jwt.claims = '{"sub":"a1000000-0000-4000-8000-000000000002","role":"authenticated","aal":"aal1"}';

select is(
  (select count(*)::int from public.org_member_directory('11111111-1111-4111-8111-111111111101')),
  6,
  'org admin sees all 6 memberships of Test Realty (active, invited, and deactivated)'
);

select results_eq(
  $$
    select membership_id, user_id, full_name, email, role_key, role_name, portal_type, status
    from public.org_member_directory('11111111-1111-4111-8111-111111111101')
    order by user_id asc
  $$,
  $$
    values
      ('b1000000-0000-4000-8000-000000000001'::uuid, 'a1000000-0000-4000-8000-000000000001'::uuid, 'Dir Owner'::text,             'dir-owner@clixhora.test'::text,       'owner'::text,           'Owner'::text,           'admin'::text,    'active'::text),
      ('b1000000-0000-4000-8000-000000000002'::uuid, 'a1000000-0000-4000-8000-000000000002'::uuid, 'Dir Admin'::text,             'dir-admin@clixhora.test'::text,       'admin'::text,           'Admin'::text,           'admin'::text,    'active'::text),
      ('b1000000-0000-4000-8000-000000000003'::uuid, 'a1000000-0000-4000-8000-000000000003'::uuid, 'Dir Employee'::text,          'dir-emp@clixhora.test'::text,         'sales_executive'::text, 'Sales Executive'::text, 'employee'::text, 'active'::text),
      ('b1000000-0000-4000-8000-000000000004'::uuid, 'a1000000-0000-4000-8000-000000000004'::uuid, 'Dir Invited'::text,           'dir-invited@clixhora.test'::text,     'sales_executive'::text, 'Sales Executive'::text, 'employee'::text, 'invited'::text),
      ('b1000000-0000-4000-8000-000000000005'::uuid, 'a1000000-0000-4000-8000-000000000005'::uuid, 'Dir Deactivated Admin'::text, 'dir-deact-admin@clixhora.test'::text, 'admin'::text,           'Admin'::text,           'admin'::text,    'deactivated'::text),
      ('b1000000-0000-4000-8000-000000000008'::uuid, 'a1000000-0000-4000-8000-000000000008'::uuid, 'Dir Invited Admin'::text,     'dir-inv-admin@clixhora.test'::text,   'admin'::text,           'Admin'::text,           'admin'::text,    'invited'::text)
  $$,
  'org admin receives exact member columns including emails for active, invited, and deactivated members'
);

select is(
  (
    select count(*)::int
    from public.org_member_directory('11111111-1111-4111-8111-111111111101') d
    where d.created_at is null
  ),
  0,
  'every row returned by org_member_directory has a non-null created_at'
);

select is_empty(
  $$
    select d.email
    from public.org_member_directory('11111111-1111-4111-8111-111111111101') d
    where d.user_id in (
      'a1000000-0000-4000-8000-000000000006',
      'a1000000-0000-4000-8000-000000000007',
      'a1000000-0000-4000-8000-000000000009'
    )
  $$,
  'result for Test Realty contains no rows from other orgs or non-members'
);

-- ---------------------------------------------------------------------------
-- 3. Allowed: org owner sees the same rows (Test 10)
-- ---------------------------------------------------------------------------
set local request.jwt.claims = '{"sub":"a1000000-0000-4000-8000-000000000001","role":"authenticated","aal":"aal1"}';

select results_eq(
  $$
    select membership_id, user_id, full_name, email, role_key, role_name, portal_type, status
    from public.org_member_directory('11111111-1111-4111-8111-111111111101')
    order by user_id asc
  $$,
  $$
    values
      ('b1000000-0000-4000-8000-000000000001'::uuid, 'a1000000-0000-4000-8000-000000000001'::uuid, 'Dir Owner'::text,             'dir-owner@clixhora.test'::text,       'owner'::text,           'Owner'::text,           'admin'::text,    'active'::text),
      ('b1000000-0000-4000-8000-000000000002'::uuid, 'a1000000-0000-4000-8000-000000000002'::uuid, 'Dir Admin'::text,             'dir-admin@clixhora.test'::text,       'admin'::text,           'Admin'::text,           'admin'::text,    'active'::text),
      ('b1000000-0000-4000-8000-000000000003'::uuid, 'a1000000-0000-4000-8000-000000000003'::uuid, 'Dir Employee'::text,          'dir-emp@clixhora.test'::text,         'sales_executive'::text, 'Sales Executive'::text, 'employee'::text, 'active'::text),
      ('b1000000-0000-4000-8000-000000000004'::uuid, 'a1000000-0000-4000-8000-000000000004'::uuid, 'Dir Invited'::text,           'dir-invited@clixhora.test'::text,     'sales_executive'::text, 'Sales Executive'::text, 'employee'::text, 'invited'::text),
      ('b1000000-0000-4000-8000-000000000005'::uuid, 'a1000000-0000-4000-8000-000000000005'::uuid, 'Dir Deactivated Admin'::text, 'dir-deact-admin@clixhora.test'::text, 'admin'::text,           'Admin'::text,           'admin'::text,    'deactivated'::text),
      ('b1000000-0000-4000-8000-000000000008'::uuid, 'a1000000-0000-4000-8000-000000000008'::uuid, 'Dir Invited Admin'::text,     'dir-inv-admin@clixhora.test'::text,   'admin'::text,           'Admin'::text,           'admin'::text,    'invited'::text)
  $$,
  'org owner sees the exact same Test Realty member directory with emails'
);

-- ---------------------------------------------------------------------------
-- 4. Test Academy admin sees only Test Academy rows (Tests 11-12)
-- ---------------------------------------------------------------------------
set local request.jwt.claims = '{"sub":"a1000000-0000-4000-8000-000000000006","role":"authenticated","aal":"aal1"}';

select results_eq(
  $$
    select user_id, email, role_key, status
    from public.org_member_directory('11111111-1111-4111-8111-111111111102')
    order by user_id asc
  $$,
  $$
    values
      ('a1000000-0000-4000-8000-000000000006'::uuid, 'dir-academy-admin@clixhora.test'::text, 'admin'::text,           'active'::text),
      ('a1000000-0000-4000-8000-000000000009'::uuid, 'dir-academy-emp@clixhora.test'::text,   'sales_executive'::text, 'active'::text)
  $$,
  'admin of Test Academy sees only Test Academy members and no Test Realty rows'
);

-- Denied: admin of another org (Test Academy admin calling Test Realty)
select throws_ok(
  $$ select * from public.org_member_directory('11111111-1111-4111-8111-111111111101') $$,
  '42501', 'Forbidden',
  'admin of another org is denied with 42501 Forbidden'
);

-- ---------------------------------------------------------------------------
-- 5. Denied callers (Tests 13-18)
-- ---------------------------------------------------------------------------
-- Employee of Test Realty
set local request.jwt.claims = '{"sub":"a1000000-0000-4000-8000-000000000003","role":"authenticated","aal":"aal1"}';
select throws_ok(
  $$ select * from public.org_member_directory('11111111-1111-4111-8111-111111111101') $$,
  '42501', 'Forbidden',
  'employee of that org is denied with 42501 Forbidden'
);

-- User with no membership
set local request.jwt.claims = '{"sub":"a1000000-0000-4000-8000-000000000007","role":"authenticated","aal":"aal1"}';
select throws_ok(
  $$ select * from public.org_member_directory('11111111-1111-4111-8111-111111111101') $$,
  '42501', 'Forbidden',
  'user with no membership is denied with 42501 Forbidden'
);

-- Deactivated admin of Test Realty
set local request.jwt.claims = '{"sub":"a1000000-0000-4000-8000-000000000005","role":"authenticated","aal":"aal1"}';
select throws_ok(
  $$ select * from public.org_member_directory('11111111-1111-4111-8111-111111111101') $$,
  '42501', 'Forbidden',
  'deactivated admin is denied with 42501 Forbidden'
);

-- Invited admin of Test Realty
set local request.jwt.claims = '{"sub":"a1000000-0000-4000-8000-000000000008","role":"authenticated","aal":"aal1"}';
select throws_ok(
  $$ select * from public.org_member_directory('11111111-1111-4111-8111-111111111101') $$,
  '42501', 'Forbidden',
  'invited admin is denied with 42501 Forbidden'
);

-- Null org id (even for an active admin)
set local request.jwt.claims = '{"sub":"a1000000-0000-4000-8000-000000000002","role":"authenticated","aal":"aal1"}';
select throws_ok(
  $$ select * from public.org_member_directory(null) $$,
  '42501', 'Forbidden',
  'null p_org is denied with 42501 Forbidden'
);

-- anon role
reset role;
set local role anon;
set local request.jwt.claims = '{}';
select throws_ok(
  $$ select * from public.org_member_directory('11111111-1111-4111-8111-111111111101') $$,
  '42501', null,
  'anon calling org_member_directory is denied with 42501'
);

-- ---------------------------------------------------------------------------
-- 6. Extra isolation checks (Tests 19-20)
-- ---------------------------------------------------------------------------
select is_empty(
  $$
    select p.proname::text
    from pg_catalog.pg_proc p
    join pg_catalog.pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'public'
      and has_function_privilege('anon', p.oid, 'EXECUTE')
    order by p.proname
  $$,
  'anon cannot execute any function in public schema including org_member_directory'
);

-- No audit_logs rows created by org_member_directory reads
reset role;
select is(
  (select count(*)::int from public.audit_logs where entity_type = 'org_member_directory' or action like '%member_directory%'),
  0,
  'org_member_directory reads write zero audit_logs rows'
);

select * from finish();
rollback;

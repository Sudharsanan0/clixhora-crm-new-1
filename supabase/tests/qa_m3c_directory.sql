begin;

create extension if not exists pgtap with schema extensions;
set local search_path = public, extensions, auth;

select plan(20);

-- ---------------------------------------------------------------------------
-- Fixtures (all rolled back at end of transaction):
--   Realty = 11111111-1111-4111-8111-111111111101
--   Academy = 11111111-1111-4111-8111-111111111102
--   01: Realty-only active admin
--   02: Multi-org active admin (admin in Realty AND owner in Academy)
--   03: Realty active employee
--   04: Realty invited (not yet active) admin
--   05: Realty deactivated admin
--   06: Academy-only active admin
--   07: Platform owner (aal2) with NO org memberships
-- ---------------------------------------------------------------------------
insert into auth.users (
  instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
  raw_app_meta_data, raw_user_meta_data, created_at, updated_at
)
values
  (
    '00000000-0000-0000-0000-000000000000',
    'c1000000-0000-4000-8000-000000000001',
    'authenticated', 'authenticated', 'qa3c-realty-admin@clixhora.test', 'secret-hash-1', now(),
    '{"provider":"email","providers":["email"]}'::jsonb, '{"full_name":"QA3C Realty Admin"}'::jsonb, now(), now()
  ),
  (
    '00000000-0000-0000-0000-000000000000',
    'c1000000-0000-4000-8000-000000000002',
    'authenticated', 'authenticated', 'qa3c-multi-admin@clixhora.test', 'secret-hash-2', now(),
    '{"provider":"email","providers":["email"]}'::jsonb, '{"full_name":"QA3C Multi Admin"}'::jsonb, now(), now()
  ),
  (
    '00000000-0000-0000-0000-000000000000',
    'c1000000-0000-4000-8000-000000000003',
    'authenticated', 'authenticated', 'qa3c-realty-emp@clixhora.test', 'secret-hash-3', now(),
    '{"provider":"email","providers":["email"]}'::jsonb, '{"full_name":"QA3C Realty Emp"}'::jsonb, now(), now()
  ),
  (
    '00000000-0000-0000-0000-000000000000',
    'c1000000-0000-4000-8000-000000000004',
    'authenticated', 'authenticated', 'qa3c-inv-admin@clixhora.test', 'secret-hash-4', now(),
    '{"provider":"email","providers":["email"]}'::jsonb, '{"full_name":"QA3C Invited Admin"}'::jsonb, now(), now()
  ),
  (
    '00000000-0000-0000-0000-000000000000',
    'c1000000-0000-4000-8000-000000000005',
    'authenticated', 'authenticated', 'qa3c-deact-admin@clixhora.test', 'secret-hash-5', now(),
    '{"provider":"email","providers":["email"]}'::jsonb, '{"full_name":"QA3C Deactivated Admin"}'::jsonb, now(), now()
  ),
  (
    '00000000-0000-0000-0000-000000000000',
    'c1000000-0000-4000-8000-000000000006',
    'authenticated', 'authenticated', 'qa3c-acad-admin@clixhora.test', 'secret-hash-6', now(),
    '{"provider":"email","providers":["email"]}'::jsonb, '{"full_name":"QA3C Academy Admin"}'::jsonb, now(), now()
  ),
  (
    '00000000-0000-0000-0000-000000000000',
    'c1000000-0000-4000-8000-000000000007',
    'authenticated', 'authenticated', 'qa3c-platform-admin@clixhora.test', 'secret-hash-7', now(),
    '{"provider":"email","providers":["email"]}'::jsonb, '{"full_name":"QA3C Platform Admin"}'::jsonb, now(), now()
  );

insert into public.platform_users (user_id, platform_role)
values ('c1000000-0000-4000-8000-000000000007', 'owner');

insert into public.organization_memberships (organization_id, user_id, role_id, portal_type, status)
values
  -- Realty memberships (4 rows: 01, 02, 03, 04, 05 -> 5 rows total)
  (
    '11111111-1111-4111-8111-111111111101',
    'c1000000-0000-4000-8000-000000000001',
    (select id from public.roles where organization_id = '11111111-1111-4111-8111-111111111101' and key = 'admin'),
    'admin', 'active'
  ),
  (
    '11111111-1111-4111-8111-111111111101',
    'c1000000-0000-4000-8000-000000000002',
    (select id from public.roles where organization_id = '11111111-1111-4111-8111-111111111101' and key = 'admin'),
    'admin', 'active'
  ),
  (
    '11111111-1111-4111-8111-111111111101',
    'c1000000-0000-4000-8000-000000000003',
    (select id from public.roles where organization_id = '11111111-1111-4111-8111-111111111101' and key = 'sales_executive'),
    'employee', 'active'
  ),
  (
    '11111111-1111-4111-8111-111111111101',
    'c1000000-0000-4000-8000-000000000004',
    (select id from public.roles where organization_id = '11111111-1111-4111-8111-111111111101' and key = 'admin'),
    'admin', 'invited'
  ),
  (
    '11111111-1111-4111-8111-111111111101',
    'c1000000-0000-4000-8000-000000000005',
    (select id from public.roles where organization_id = '11111111-1111-4111-8111-111111111101' and key = 'admin'),
    'admin', 'deactivated'
  ),
  -- Academy memberships (2 rows: 02, 06)
  (
    '11111111-1111-4111-8111-111111111102',
    'c1000000-0000-4000-8000-000000000002',
    (select id from public.roles where organization_id = '11111111-1111-4111-8111-111111111102' and key = 'owner'),
    'admin', 'active'
  ),
  (
    '11111111-1111-4111-8111-111111111102',
    'c1000000-0000-4000-8000-000000000006',
    (select id from public.roles where organization_id = '11111111-1111-4111-8111-111111111102' and key = 'admin'),
    'admin', 'active'
  );

-- ---------------------------------------------------------------------------
-- 1. Security attributes, grants & column surface (Tests 1-3)
-- ---------------------------------------------------------------------------
select is(
  has_function_privilege('public', 'public.org_member_directory(uuid)', 'EXECUTE') = false
  and has_function_privilege('anon', 'public.org_member_directory(uuid)', 'EXECUTE') = false
  and has_function_privilege('authenticated', 'public.org_member_directory(uuid)', 'EXECUTE') = true,
  true,
  'QA 3C: org_member_directory grants EXECUTE only to authenticated (not public or anon)'
);

select is(
  pg_catalog.pg_get_function_result('public.org_member_directory(uuid)'::regprocedure),
  'TABLE(membership_id uuid, user_id uuid, full_name text, email text, role_key text, role_name text, portal_type text, status text, created_at timestamp with time zone)',
  'QA 3C: org_member_directory exposes ONLY email from auth.users (no password hash, phone, metadata, or tokens)'
);

select is(
  (
    select p.prosecdef and p.provolatile = 's' and array_to_string(p.proconfig, ',') like '%search_path=""%'
    from pg_catalog.pg_proc p
    join pg_catalog.pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'public' and p.proname = 'org_member_directory'
  ),
  true,
  'QA 3C: org_member_directory is SECURITY DEFINER, STABLE, and sets search_path = '''''
);

-- ---------------------------------------------------------------------------
-- 2. Admin passes another org's id -> Forbidden (Tests 4-5)
-- ---------------------------------------------------------------------------
set local role authenticated;
set local request.jwt.claims = '{"sub":"c1000000-0000-4000-8000-000000000001","role":"authenticated","aal":"aal1"}';

select throws_ok(
  $$ select * from public.org_member_directory('11111111-1111-4111-8111-111111111102') $$,
  '42501', 'Forbidden',
  'QA 3C: Realty admin passing Academy org id is denied with 42501 Forbidden'
);

set local request.jwt.claims = '{"sub":"c1000000-0000-4000-8000-000000000006","role":"authenticated","aal":"aal1"}';

select throws_ok(
  $$ select * from public.org_member_directory('11111111-1111-4111-8111-111111111101') $$,
  '42501', 'Forbidden',
  'QA 3C: Academy admin passing Realty org id is denied with 42501 Forbidden'
);

-- ---------------------------------------------------------------------------
-- 3. Multi-org admin sees each org ONLY with its matching id (Tests 6-9)
-- ---------------------------------------------------------------------------
set local request.jwt.claims = '{"sub":"c1000000-0000-4000-8000-000000000002","role":"authenticated","aal":"aal1"}';

select is(
  (select count(*)::int from public.org_member_directory('11111111-1111-4111-8111-111111111101')),
  5,
  'QA 3C: Multi-org admin calling with Realty id sees all 5 Realty memberships'
);

select is_empty(
  $$
    select email from public.org_member_directory('11111111-1111-4111-8111-111111111101')
    where email in ('qa3c-acad-admin@clixhora.test', 'qa3c-platform-admin@clixhora.test')
  $$,
  'QA 3C: Multi-org admin calling with Realty id never sees Academy-only or non-member emails'
);

select results_eq(
  $$
    select user_id, email, role_key, status
    from public.org_member_directory('11111111-1111-4111-8111-111111111102')
    order by user_id asc
  $$,
  $$
    values
      ('c1000000-0000-4000-8000-000000000002'::uuid, 'qa3c-multi-admin@clixhora.test'::text, 'owner'::text, 'active'::text),
      ('c1000000-0000-4000-8000-000000000006'::uuid, 'qa3c-acad-admin@clixhora.test'::text,  'admin'::text, 'active'::text)
  $$,
  'QA 3C: Multi-org admin calling with Academy id sees ONLY the 2 Academy memberships'
);

select is_empty(
  $$
    select email from public.org_member_directory('11111111-1111-4111-8111-111111111102')
    where email in ('qa3c-realty-admin@clixhora.test', 'qa3c-realty-emp@clixhora.test', 'qa3c-inv-admin@clixhora.test', 'qa3c-deact-admin@clixhora.test')
  $$,
  'QA 3C: Multi-org admin calling with Academy id never sees Realty-only emails'
);

-- ---------------------------------------------------------------------------
-- 4. Employee / Invited Admin / Deactivated Admin of same org -> Forbidden (Tests 10-12)
-- ---------------------------------------------------------------------------
set local request.jwt.claims = '{"sub":"c1000000-0000-4000-8000-000000000003","role":"authenticated","aal":"aal1"}';
select throws_ok(
  $$ select * from public.org_member_directory('11111111-1111-4111-8111-111111111101') $$,
  '42501', 'Forbidden',
  'QA 3C: Active employee of same org is denied with 42501 Forbidden'
);

set local request.jwt.claims = '{"sub":"c1000000-0000-4000-8000-000000000004","role":"authenticated","aal":"aal1"}';
select throws_ok(
  $$ select * from public.org_member_directory('11111111-1111-4111-8111-111111111101') $$,
  '42501', 'Forbidden',
  'QA 3C: Invited (not yet active) admin of same org is denied with 42501 Forbidden'
);

set local request.jwt.claims = '{"sub":"c1000000-0000-4000-8000-000000000005","role":"authenticated","aal":"aal1"}';
select throws_ok(
  $$ select * from public.org_member_directory('11111111-1111-4111-8111-111111111101') $$,
  '42501', 'Forbidden',
  'QA 3C: Deactivated admin of same org is denied with 42501 Forbidden'
);

-- ---------------------------------------------------------------------------
-- 5. Platform admin with aal2 and NO org membership -> denied (Tests 13-14)
--    Documents that org_member_directory enforces is_org_admin(p_org) ONLY.
-- ---------------------------------------------------------------------------
set local request.jwt.claims = '{"sub":"c1000000-0000-4000-8000-000000000007","role":"authenticated","aal":"aal2"}';
select throws_ok(
  $$ select * from public.org_member_directory('11111111-1111-4111-8111-111111111101') $$,
  '42501', 'Forbidden',
  'QA 3C: Platform admin (aal2) without Realty membership is denied with 42501 Forbidden'
);

select throws_ok(
  $$ select * from public.org_member_directory('11111111-1111-4111-8111-111111111102') $$,
  '42501', 'Forbidden',
  'QA 3C: Platform admin (aal2) without Academy membership is denied with 42501 Forbidden'
);

-- ---------------------------------------------------------------------------
-- 6. SQL-injection-like & degenerate p_org inputs (Tests 15-18)
-- ---------------------------------------------------------------------------
set local request.jwt.claims = '{"sub":"c1000000-0000-4000-8000-000000000001","role":"authenticated","aal":"aal1"}';

select throws_ok(
  $$ select * from public.org_member_directory(null) $$,
  '42501', 'Forbidden',
  'QA 3C: null p_org fails closed with 42501 Forbidden'
);

select throws_ok(
  $$ select * from public.org_member_directory('deadbeef-dead-4ead-bead-deadbeef0000') $$,
  '42501', 'Forbidden',
  'QA 3C: Random non-existent UUID p_org is denied with 42501 Forbidden'
);

select throws_ok(
  $$ select * from public.org_member_directory('11111111-1111-4111-8111-111111111101'' OR ''1''=''1') $$,
  '22P02', null,
  'QA 3C: SQLi boolean-tautology payload rejected cleanly as invalid uuid (22P02)'
);

select throws_ok(
  $$ select * from public.org_member_directory('11111111-1111-4111-8111-111111111101'' UNION SELECT null,null,null,email,null,null,null,null,null FROM auth.users--') $$,
  '22P02', null,
  'QA 3C: SQLi UNION payload rejected cleanly as invalid uuid (22P02)'
);

-- ---------------------------------------------------------------------------
-- 7. anon and unauthenticated service_role blocked (Tests 19-20)
-- ---------------------------------------------------------------------------
reset role;
set local role anon;
set local request.jwt.claims = '{}';
select throws_ok(
  $$ select * from public.org_member_directory('11111111-1111-4111-8111-111111111101') $$,
  '42501', null,
  'QA 3C: anon calling org_member_directory is denied (42501)'
);

reset role;
set local role service_role;
set local request.jwt.claims = '{}';
select throws_ok(
  $$ select * from public.org_member_directory('11111111-1111-4111-8111-111111111101') $$,
  '42501', null,
  'QA 3C: service_role without an org-admin user JWT cannot bypass org_member_directory guard'
);

select * from finish();
rollback;

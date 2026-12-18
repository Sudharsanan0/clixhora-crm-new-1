begin;

create extension if not exists pgtap with schema extensions;
set local search_path = public, extensions, auth;

select plan(27);

-- ---------------------------------------------------------------------------
-- Fixtures (all rolled back at end of transaction)
-- ---------------------------------------------------------------------------
insert into auth.users (
  instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
  raw_app_meta_data, raw_user_meta_data, created_at, updated_at
)
values
  (
    '00000000-0000-0000-0000-000000000000',
    '20000000-0000-4000-8000-000000000001',
    'authenticated', 'authenticated', 'qa-m32-user-a@clixhora.test', 'hash', now(),
    '{"provider":"email","providers":["email"]}'::jsonb, '{"full_name":"QA User A"}'::jsonb, now(), now()
  ),
  (
    '00000000-0000-0000-0000-000000000000',
    '20000000-0000-4000-8000-000000000002',
    'authenticated', 'authenticated', 'qa-m32-user-b@clixhora.test', 'hash', now(),
    '{"provider":"email","providers":["email"]}'::jsonb, '{"full_name":"QA User B"}'::jsonb, now(), now()
  ),
  (
    '00000000-0000-4000-8000-000000000000',
    '20000000-0000-4000-8000-000000000003',
    'authenticated', 'authenticated', 'qa-m32-deact@clixhora.test', 'hash', now(),
    '{"provider":"email","providers":["email"]}'::jsonb, '{"full_name":"QA Deactivated"}'::jsonb, now(), now()
  ),
  (
    '00000000-0000-0000-0000-000000000000',
    '20000000-0000-4000-8000-000000000004',
    'authenticated', 'authenticated', 'qa-m32-user-d@clixhora.test', 'hash', now(),
    '{"provider":"email","providers":["email"]}'::jsonb, '{"full_name":"QA User D"}'::jsonb, now(), now()
  ),
  (
    '00000000-0000-0000-0000-000000000000',
    '20000000-0000-4000-8000-000000000005',
    'authenticated', 'authenticated', 'qa-m32-mixed@clixhora.test', 'hash', now(),
    '{"provider":"email","providers":["email"]}'::jsonb, '{"full_name":"QA Mixed Active Deact"}'::jsonb, now(), now()
  ),
  (
    '00000000-0000-0000-0000-000000000000',
    '20000000-0000-4000-8000-000000000006',
    'authenticated', 'authenticated', 'qa-m32-inv-act@clixhora.test', 'hash', now(),
    '{"provider":"email","providers":["email"]}'::jsonb, '{"full_name":"QA Invited+Active"}'::jsonb, now(), now()
  );

insert into public.organization_memberships (organization_id, user_id, role_id, portal_type, status)
values
  -- User B: pending invite in Test Realty
  (
    '11111111-1111-4111-8111-111111111101',
    '20000000-0000-4000-8000-000000000002',
    (select id from public.roles where organization_id = '11111111-1111-4111-8111-111111111101' and key = 'sales_executive'),
    'employee', 'invited'
  ),
  -- Deactivated user in Test Realty
  (
    '11111111-1111-4111-8111-111111111101',
    '20000000-0000-4000-8000-000000000003',
    (select id from public.roles where organization_id = '11111111-1111-4111-8111-111111111101' and key = 'sales_executive'),
    'employee', 'deactivated'
  ),
  -- Mixed user: active in Test Realty + deactivated in Test Academy
  (
    '11111111-1111-4111-8111-111111111101',
    '20000000-0000-4000-8000-000000000005',
    (select id from public.roles where organization_id = '11111111-1111-4111-8111-111111111101' and key = 'sales_executive'),
    'employee', 'active'
  ),
  (
    '11111111-1111-4111-8111-111111111102',
    '20000000-0000-4000-8000-000000000005',
    (select id from public.roles where organization_id = '11111111-1111-4111-8111-111111111102' and key = 'admin'),
    'admin', 'deactivated'
  ),
  -- Invited+Active user: invited in Test Realty + active in Test Academy
  (
    '11111111-1111-4111-8111-111111111101',
    '20000000-0000-4000-8000-000000000006',
    (select id from public.roles where organization_id = '11111111-1111-4111-8111-111111111101' and key = 'sales_executive'),
    'employee', 'invited'
  ),
  (
    '11111111-1111-4111-8111-111111111102',
    '20000000-0000-4000-8000-000000000006',
    (select id from public.roles where organization_id = '11111111-1111-4111-8111-111111111102' and key = 'sales_executive'),
    'employee', 'active'
  );

-- ---------------------------------------------------------------------------
-- 1. Anon and missing-sub authenticated callers are refused
-- ---------------------------------------------------------------------------
set local role anon;
set local request.jwt.claims = '{}';

select throws_ok(
  $$ select public.create_organization_with_owner('Anon Org') $$,
  '42501', null, 'QA: anon cannot call create_organization_with_owner'
);
select throws_ok(
  $$ select public.my_portal_access() $$,
  '42501', null, 'QA: anon cannot call my_portal_access'
);
select throws_ok(
  $$ select public.activate_my_invitation() $$,
  '42501', null, 'QA: anon cannot call activate_my_invitation'
);

reset role;
set local role authenticated;
set local request.jwt.claims = '{"role":"authenticated"}';

select throws_ok(
  $$ select public.create_organization_with_owner('No Sub Org') $$,
  'P0001', null, 'QA: authenticated without auth.uid() cannot call create_organization_with_owner'
);
select throws_ok(
  $$ select public.activate_my_invitation() $$,
  'P0001', null, 'QA: authenticated without auth.uid() cannot call activate_my_invitation'
);

-- ---------------------------------------------------------------------------
-- 2. Input validation, duplicate call prevention, full role_permissions copy,
--    slug collision handling, and Super Admin self-creation block
-- ---------------------------------------------------------------------------
set local request.jwt.claims = '{"sub":"20000000-0000-4000-8000-000000000001","role":"authenticated","aal":"aal2"}';

select throws_ok(
  $$ select public.create_organization_with_owner('') $$,
  'P0001', null, 'QA: empty organization name rejected'
);
select throws_ok(
  $$ select public.create_organization_with_owner('A') $$,
  'P0001', null, 'QA: 1-char organization name rejected'
);
select throws_ok(
  $$ select public.create_organization_with_owner(repeat('A', 121)) $$,
  'P0001', null, 'QA: >120-char organization name rejected'
);

select lives_ok(
  $$ select public.create_organization_with_owner('Duplicate Name Org') $$,
  'QA: User A creates first organization'
);
select throws_ok(
  $$ select public.create_organization_with_owner('Second Org') $$,
  'P0001', null, 'QA: User A calling create_organization_with_owner twice creates only 1 org and refuses second'
);

select is(
  (select count(*)::int from public.organizations where name = 'Duplicate Name Org'),
  1,
  'QA: Exactly one Duplicate Name Org created for User A'
);
select is(
  (
    select count(*)::int
    from public.roles r
    join public.organizations o on o.id = r.organization_id
    where o.name = 'Duplicate Name Org' and r.is_system = true
  ),
  5,
  'QA: All 5 system roles created for new org'
);
select is(
  (
    select count(*)::int
    from public.role_permissions rp
    join public.roles r on r.id = rp.role_id
    join public.organizations o on o.id = r.organization_id
    where o.name = 'Duplicate Name Org'
  ),
  40,
  'QA: All 40 role_permissions (owner 11 + admin 11 + manager 9 + sales_executive 6 + viewer 3) copied'
);

-- Super Admin self-creation still impossible even with aal2 claim
select throws_ok(
  $$ insert into public.platform_users (user_id, platform_role) values ('20000000-0000-4000-8000-000000000001', 'owner') $$,
  '42501', null, 'QA: Org owner cannot insert into platform_users'
);
select is(
  (public.my_portal_access() ->> 'is_platform_user')::boolean,
  false,
  'QA: my_portal_access is_platform_user remains false after signup'
);
select is(
  public.is_platform_admin(),
  false,
  'QA: is_platform_admin() remains false for org owner even with aal2 JWT claim'
);

-- User D signs up with identical name -> unique slug suffix generated cleanly
set local request.jwt.claims = '{"sub":"20000000-0000-4000-8000-000000000004","role":"authenticated","aal":"aal1"}';
select lives_ok(
  $$ select public.create_organization_with_owner('Duplicate Name Org') $$,
  'QA: Different user creating org with same name gets unique slug without collision'
);

reset role;
select is(
  (select count(distinct slug)::int from public.organizations where name = 'Duplicate Name Org'),
  2,
  'QA: Both Duplicate Name Org rows have distinct unique slugs'
);

-- ---------------------------------------------------------------------------
-- 3. Cross-user invite isolation: User A calling activate_my_invitation does
--    NOT activate User B's pending invitation
-- ---------------------------------------------------------------------------
set local role authenticated;
set local request.jwt.claims = '{"sub":"20000000-0000-4000-8000-000000000001","role":"authenticated","aal":"aal1"}';

select is(
  (public.activate_my_invitation() ->> 'activated_count')::int,
  0,
  'QA: User A calling activate_my_invitation activates 0 rows'
);

reset role;
select is(
  (
    select status
    from public.organization_memberships
    where user_id = '20000000-0000-4000-8000-000000000002'
      and organization_id = '11111111-1111-4111-8111-111111111101'
  ),
  'invited',
  'QA: User B pending invitation remains invited when User A calls activate_my_invitation'
);

set local role authenticated;
set local request.jwt.claims = '{"sub":"20000000-0000-4000-8000-000000000002","role":"authenticated","aal":"aal1"}';
select is(
  jsonb_array_length(public.my_portal_access() -> 'organizations'),
  0,
  'QA: User B with pending invite sees 0 active orgs in my_portal_access'
);

-- ---------------------------------------------------------------------------
-- 4. Deactivated membership cannot be re-activated
-- ---------------------------------------------------------------------------
set local request.jwt.claims = '{"sub":"20000000-0000-4000-8000-000000000003","role":"authenticated","aal":"aal1"}';

select is(
  (public.activate_my_invitation() ->> 'activated_count')::int,
  0,
  'QA: Deactivated user activate_my_invitation returns activated_count = 0'
);

reset role;
select is(
  (
    select status
    from public.organization_memberships
    where user_id = '20000000-0000-4000-8000-000000000003'
      and organization_id = '11111111-1111-4111-8111-111111111101'
  ),
  'deactivated',
  'QA: Deactivated membership status stays deactivated'
);

-- ---------------------------------------------------------------------------
-- 5. my_portal_access with mixed memberships (active + deactivated, invited + active)
-- ---------------------------------------------------------------------------
set local role authenticated;
set local request.jwt.claims = '{"sub":"20000000-0000-4000-8000-000000000005","role":"authenticated","aal":"aal1"}';

select is(
  jsonb_array_length(public.my_portal_access() -> 'organizations'),
  1,
  'QA: User with 1 active + 1 deactivated membership sees only 1 org in my_portal_access'
);
select is(
  public.my_portal_access() -> 'organizations' -> 0 ->> 'id',
  '11111111-1111-4111-8111-111111111101',
  'QA: my_portal_access returns only the active Realty membership and excludes deactivated Academy'
);

set local request.jwt.claims = '{"sub":"20000000-0000-4000-8000-000000000006","role":"authenticated","aal":"aal1"}';

select is(
  jsonb_array_length(public.my_portal_access() -> 'organizations'),
  1,
  'QA: User with 1 invited + 1 active membership sees only 1 org in my_portal_access'
);
select is(
  public.my_portal_access() -> 'organizations' -> 0 ->> 'id',
  '11111111-1111-4111-8111-111111111102',
  'QA: my_portal_access returns only the active Academy membership and excludes invited Realty'
);

reset role;

select * from finish();
rollback;
